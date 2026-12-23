import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import * as data from '../services/dataService';
import { USE_MOCK } from '../services/config';
import { buildSampleCertificates, buildDefaultChecklist, buildSampleActivity } from '../services/seedData';
import { uid } from '../utils/id';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const userId = user.id;
  const [state, setState] = useState({ certificates: [], checklist: [], settings: null, activity: [], loading: true });

  useEffect(() => {
    let active = true;
    data.loadAll(userId).then((b) => active && setState({ ...b, loading: false }));
    return () => { active = false; };
  }, [userId]);

  const syncActivity = useCallback(async () => {
    const activity = await data.listActivity(userId);
    setState((s) => ({ ...s, activity }));
  }, [userId]);

  const addCertificate = useCallback(async (values, file, onProgress) => {
    const cert = await data.createCertificate(userId, values, file, onProgress);
    setState((s) => ({ ...s, certificates: [cert, ...s.certificates] }));
    await syncActivity();
    return cert;
  }, [userId, syncActivity]);

  const editCertificate = useCallback(async (id, values, file, onProgress) => {
    const cert = await data.updateCertificate(userId, id, values, file, onProgress);
    setState((s) => ({ ...s, certificates: s.certificates.map((c) => (c.id === id ? cert : c)) }));
    await syncActivity();
    return cert;
  }, [userId, syncActivity]);

  const removeCertificate = useCallback(async (id) => {
    await data.deleteCertificate(userId, id);
    setState((s) => ({ ...s, certificates: s.certificates.filter((c) => c.id !== id) }));
    await syncActivity();
  }, [userId, syncActivity]);

  const updateChecklist = useCallback(async (checklist, message) => {
    setState((s) => ({ ...s, checklist }));
    await data.saveChecklist(userId, checklist, message);
    if (message) await syncActivity();
  }, [userId, syncActivity]);

  const toggleChecklistItem = useCallback(async (id) => {
    const target = state.checklist.find((i) => i.id === id);
    if (!target) return undefined;
    const updatedItem = { ...target, available: !target.available };
    if (!USE_MOCK) {
      const saved = await data.updateChecklistItem(userId, updatedItem);
      setState((s) => ({ ...s, checklist: s.checklist.map((i) => (i.id === id ? saved : i)) }));
      return saved;
    }
    const next = state.checklist.map((i) => (i.id === id ? updatedItem : i));
    return updateChecklist(next, `Marked ${updatedItem.label} as ${updatedItem.available ? 'available' : 'missing'}`);
  }, [state.checklist, updateChecklist, userId]);

  const addChecklistItem = useCallback(async (label) => {
    if (!USE_MOCK) {
      const created = await data.addChecklistItem(userId, label);
      setState((s) => ({ ...s, checklist: [...s.checklist, created] }));
      return created;
    }
    const next = [...state.checklist, { id: uid('chk'), label: label.trim(), custom: true, available: false }];
    return updateChecklist(next, `Added ${label.trim()} to your checklist`);
  }, [state.checklist, updateChecklist, userId]);

  const removeChecklistItem = useCallback(async (id) => {
    if (!USE_MOCK) {
      await data.removeChecklistItem(userId, id);
      setState((s) => ({ ...s, checklist: s.checklist.filter((i) => i.id !== id) }));
      return undefined;
    }
    return updateChecklist(state.checklist.filter((i) => i.id !== id));
  }, [state.checklist, updateChecklist, userId]);

  const updateSettings = useCallback(async (patch) => {
    const next = { ...state.settings, ...patch };
    setState((s) => ({ ...s, settings: next }));
    await data.saveSettings(userId, next);
  }, [state.settings, userId]);

  const loadSampleData = useCallback(async () => {
    const certificates = buildSampleCertificates();
    const checklist = buildDefaultChecklist(true);
    const activity = buildSampleActivity();
    await data.loadSample(userId, certificates, checklist, activity);
    setState((s) => ({ ...s, certificates, checklist, activity }));
  }, [userId]);

  const value = useMemo(() => ({
    ...state, addCertificate, editCertificate, removeCertificate,
    toggleChecklistItem, addChecklistItem, removeChecklistItem, updateSettings, loadSampleData,
  }), [state, addCertificate, editCertificate, removeCertificate, toggleChecklistItem, addChecklistItem, removeChecklistItem, updateSettings, loadSampleData]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);
