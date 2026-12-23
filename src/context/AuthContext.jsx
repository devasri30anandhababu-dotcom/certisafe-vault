import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    authService.getCurrentUser().then((u) => {
      setUser(u);
      setReady(true);
    });
  }, []);

  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener('certisafe:unauthorized', onUnauthorized);
    return () => window.removeEventListener('certisafe:unauthorized', onUnauthorized);
  }, []);

  const login = useCallback(async (creds) => setUser(await authService.login(creds)), []);
  const register = useCallback(async (data) => setUser(await authService.register(data)), []);
  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);
  const updateProfile = useCallback(async (patch) => {
    const merged = {
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      location: user.location || '',
      about: user.about || '',
      ...patch,
    };
    const next = await authService.updateProfile(user.id, merged);
    setUser(next);
    return next;
  }, [user]);
  const deleteAccount = useCallback(async () => {
    await authService.deleteAccount(user.id);
    setUser(null);
  }, [user]);

  const value = useMemo(
    () => ({ user, ready, login, register, logout, updateProfile, deleteAccount }),
    [user, ready, login, register, logout, updateProfile, deleteAccount],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
