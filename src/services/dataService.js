import { readJSON, writeJSON, wait } from './storage';
import { uid } from '../utils/id';
import { defaultSettings } from './seedData';
import { API_BASE_URL, USE_MOCK } from './config';
import { api, tokenStore } from './apiClient';

/*
 * Data service. Uses the Spring Boot REST API when USE_MOCK is false,
 * and preserves localStorage mock mode when USE_MOCK is true.
 */
const dataKey = (u) => `certisafe.data.${u}`;
const filesKey = (u) => `certisafe.files.${u}`;
const sessionFiles = new Map();

const normId = (item) => (item ? { ...item, id: String(item.id) } : item);
const normCert = (c) => (c ? { ...c, id: String(c.id), expiryDate: c.expiryDate || '' } : c);

function certPayload(v) {
  return {
    name: v.name.trim(),
    holder: (v.holder ?? '').trim(),
    issuer: v.issuer.trim(),
    category: v.category,
    issueDate: v.issueDate,
    expiryDate: v.expiryDate || null,
    certificateId: v.certificateId.trim(),
    description: (v.description || '').trim(),
    noExpiry: !v.expiryDate && !!v.noExpiry,
  };
}

async function uploadCertFile(certId, file) {
  const formData = new FormData();
  formData.append('file', file);
  return api.upload(`/certificates/${certId}/file`, formData);
}

function bucket(userId) {
  const b = readJSON(dataKey(userId), {});
  return {
    certificates: b.certificates || [],
    checklist: b.checklist || [],
    settings: { ...defaultSettings(), ...(b.settings || {}) },
    activity: b.activity || [],
  };
}
const save = (userId, b) => writeJSON(dataKey(userId), b);

function log(b, type, message) {
  b.activity = [{ id: uid('act'), type, message, at: new Date().toISOString() }, ...b.activity].slice(0, 40);
}

export async function loadAll(userId) {
  if (!USE_MOCK) {
    const [certificates, checklist, settings, activity] = await Promise.all([
      api.get('/certificates'),
      api.get('/checklist'),
      api.get('/settings'),
      api.get('/activity'),
    ]);
    return {
      certificates: (certificates || []).map(normCert),
      checklist: (checklist || []).map(normId),
      settings: { ...defaultSettings(), ...(settings || {}) },
      activity: (activity || []).map(normId),
    };
  }
  await wait(250);
  return bucket(userId);
}

/* ---------- files ---------- */
async function storeFile(userId, certId, file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('Could not read this file.'));
    r.readAsDataURL(file);
  });
  sessionFiles.set(certId, dataUrl);
  const all = readJSON(filesKey(userId), {});
  all[certId] = dataUrl;
  const persisted = writeJSON(filesKey(userId), all);
  if (!persisted) {
    delete all[certId];
    writeJSON(filesKey(userId), all);
  }
  return { name: file.name, type: file.type, size: file.size, persisted };
}

export async function getFileUrl(userId, certId) {
  if (!USE_MOCK) {
    const token = tokenStore.get();
    const res = await fetch(`${API_BASE_URL}/certificates/${certId}/file`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.status === 401) {
      tokenStore.clear();
      window.dispatchEvent(new Event('certisafe:unauthorized'));
      return null;
    }
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('Could not load this file.');
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }
  if (sessionFiles.has(certId)) return sessionFiles.get(certId);
  return readJSON(filesKey(userId), {})[certId] || null;
}

function dropFile(userId, certId) {
  sessionFiles.delete(certId);
  const all = readJSON(filesKey(userId), {});
  delete all[certId];
  writeJSON(filesKey(userId), all);
}

/* ---------- certificates ---------- */
const clean = (v) => ({
  name: v.name.trim(),
  ...(v.holder !== undefined && { holder: v.holder.trim() }),
  issuer: v.issuer.trim(),
  category: v.category,
  issueDate: v.issueDate,
  expiryDate: v.expiryDate || '',
  certificateId: v.certificateId.trim(),
  description: (v.description || '').trim(),
  noExpiry: !v.expiryDate && !!v.noExpiry,
});

export async function createCertificate(userId, values, file, onProgress) {
  if (!USE_MOCK) {
    onProgress?.(20);
    let cert = await api.post('/certificates', certPayload(values));
    if (file) {
      onProgress?.(60);
      cert = await uploadCertFile(cert.id, file);
    }
    onProgress?.(100);
    return normCert(cert);
  }
  const b = bucket(userId);
  const duplicate = b.certificates.find(
    (c) => values.certificateId.trim() && c.certificateId.toLowerCase() === values.certificateId.trim().toLowerCase() && c.issuer.toLowerCase() === values.issuer.trim().toLowerCase(),
  );
  if (duplicate) throw new Error(`You already saved a certificate with this ID from ${duplicate.issuer}.`);

  const id = uid('cert');
  const now = new Date().toISOString();
  let fileMeta = null;
  if (file) {
    onProgress?.(40);
    fileMeta = await storeFile(userId, id, file);
  }
  onProgress?.(90);
  await wait(250);
  const cert = {
    id,
    ...clean(values),
    file: fileMeta,
    createdAt: now,
    updatedAt: now,
  };
  b.certificates = [cert, ...b.certificates];
  log(b, 'upload', `Saved ${cert.name}`);
  save(userId, b);
  onProgress?.(100);
  return cert;
}

export async function updateCertificate(userId, id, values, file, onProgress) {
  if (!USE_MOCK) {
    onProgress?.(20);
    let cert = await api.put(`/certificates/${id}`, certPayload(values));
    if (file) {
      onProgress?.(60);
      cert = await uploadCertFile(cert.id, file);
    }
    onProgress?.(100);
    return normCert(cert);
  }
  const b = bucket(userId);
  const idx = b.certificates.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('This certificate no longer exists.');
  let fileMeta = b.certificates[idx].file;
  if (file) {
    onProgress?.(50);
    fileMeta = await storeFile(userId, id, file);
  }
  await wait(250);
  const updated = { ...b.certificates[idx], ...clean(values), file: fileMeta, updatedAt: new Date().toISOString() };
  b.certificates[idx] = updated;
  log(b, 'edit', `Updated ${updated.name}`);
  save(userId, b);
  onProgress?.(100);
  return updated;
}

export async function deleteCertificate(userId, id) {
  if (!USE_MOCK) {
    await api.delete(`/certificates/${id}`);
    return;
  }
  const b = bucket(userId);
  const target = b.certificates.find((c) => c.id === id);
  if (!target) return;
  b.certificates = b.certificates.filter((c) => c.id !== id);
  log(b, 'delete', `Deleted ${target.name}`);
  save(userId, b);
  dropFile(userId, id);
}

/* ---------- checklist ---------- */
export async function saveChecklist(userId, checklist, activityMessage) {
  const b = bucket(userId);
  b.checklist = checklist;
  if (activityMessage) log(b, 'checklist', activityMessage);
  save(userId, b);
}

export async function addChecklistItem(userId, label) {
  if (!USE_MOCK) {
    return normId(await api.post('/checklist', { label: label.trim(), available: false }));
  }
  return null;
}

export async function updateChecklistItem(userId, item) {
  if (!USE_MOCK) {
    return normId(await api.put(`/checklist/${item.id}`, { label: item.label, available: item.available }));
  }
  return item;
}

export async function removeChecklistItem(userId, id) {
  if (!USE_MOCK) {
    await api.delete(`/checklist/${id}`);
  }
}

/* ---------- settings ---------- */
export async function saveSettings(userId, settings) {
  if (!USE_MOCK) {
    return api.put('/settings', settings);
  }
  const b = bucket(userId);
  b.settings = settings;
  save(userId, b);
}

export async function loadSample(userId, certificates, checklist, activity) {
  if (!USE_MOCK) return;
  const b = bucket(userId);
  b.certificates = certificates;
  b.checklist = checklist;
  b.activity = activity;
  save(userId, b);
}

export async function listActivity(userId) {
  if (!USE_MOCK) {
    const list = await api.get('/activity');
    return (list || []).map(normId);
  }
  return bucket(userId).activity;
}
