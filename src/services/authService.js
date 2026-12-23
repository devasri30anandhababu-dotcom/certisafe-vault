import { clearDrafts } from '../utils/drafts';
import { readJSON, writeJSON, remove, wait } from './storage';
import { MOCK_DELAY, USE_MOCK } from './config';
import { api, tokenStore } from './apiClient';
import { uid } from '../utils/id';
import { DEMO_ACCOUNT } from '../utils/constants';
import { buildSampleCertificates, buildDefaultChecklist, buildSampleActivity, defaultSettings } from './seedData';

/*
 * Auth service. Uses the Spring Boot JWT API when USE_MOCK is false,
 * and preserves localStorage mock mode when USE_MOCK is true.
 */
const USERS_KEY = 'certisafe.users';
const SESSION_KEY = 'certisafe.session';

function parseRole(token) {
  try {
    const part = token?.split('.')[1];
    if (!part) return 'user';
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json).role || 'user';
  } catch {
    return 'user';
  }
}

function normalizeUser(user, token) {
  if (!user) return null;
  const role = user.role || parseRole(token);
  return { ...user, id: String(user.id), role };
}

async function hash(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`certisafe:${text}`));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return btoa(text);
  }
}

const users = () => readJSON(USERS_KEY, []);
const saveUsers = (list) => writeJSON(USERS_KEY, list);
const publicUser = ({ passwordHash, ...rest }) => rest;

function startSession(user) {
  writeJSON(SESSION_KEY, { userId: user.id, token: `mock.${uid('jwt')}` });
  return publicUser(user);
}

export async function seedDemoUser() {
  if (!USE_MOCK) return null;
  const list = users();
  let demo = list.find((u) => u.email === DEMO_ACCOUNT.email);
  if (!demo) {
    demo = {
      id: 'user_demo',
      name: 'Devasri',
      email: DEMO_ACCOUNT.email,
      passwordHash: await hash(DEMO_ACCOUNT.password),
      phone: '+91 98765 43210',
      location: 'Tamil Nadu, India',
      about: 'Information Technology student building a verified record of coursework and certifications.',
      createdAt: new Date().toISOString(),
    };
    saveUsers([...list, demo]);
    writeJSON(`certisafe.data.${demo.id}`, {
      certificates: buildSampleCertificates(),
      checklist: buildDefaultChecklist(true),
      settings: defaultSettings(),
      activity: buildSampleActivity(),
    });
  }
  return demo;
}

export async function getCurrentUser() {
  if (!USE_MOCK) {
    const token = tokenStore.get();
    if (!token) return null;
    try {
      const user = await api.get('/users/me');
      return normalizeUser(user, token);
    } catch {
      tokenStore.clear();
      return null;
    }
  }
  await seedDemoUser();
  const session = readJSON(SESSION_KEY, null);
  if (!session) return null;
  const user = users().find((u) => u.id === session.userId);
  return user ? publicUser(user) : null;
}

export async function login({ email, password }) {
  if (!USE_MOCK) {
    const res = await api.post('/auth/login', { email, password });
    tokenStore.set(res.token);
    return normalizeUser(res.user, res.token);
  }
  await wait(MOCK_DELAY);
  await seedDemoUser();
  const user = users().find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user || user.passwordHash !== (await hash(password))) {
    throw new Error('Email or password is incorrect. Check both and try again.');
  }
  return startSession(user);
}

export async function register({ name, email, password }) {
  if (!USE_MOCK) {
    const res = await api.post('/auth/register', { name, email, password });
    tokenStore.set(res.token);
    return normalizeUser(res.user, res.token);
  }
  await wait(MOCK_DELAY);
  const list = users();
  if (list.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
    throw new Error('An account with this email already exists. Log in instead.');
  }
  const user = {
    id: uid('user'),
    name: name.trim(),
    email: email.trim(),
    passwordHash: await hash(password),
    phone: '',
    location: '',
    about: '',
    createdAt: new Date().toISOString(),
  };
  saveUsers([...list, user]);
  writeJSON(`certisafe.data.${user.id}`, {
    certificates: [],
    checklist: buildDefaultChecklist(false),
    settings: defaultSettings(),
    activity: [],
  });
  return startSession(user);
}

export async function logout() {
  if (!USE_MOCK) {
    tokenStore.clear();
    return;
  }
  remove(SESSION_KEY);
}

export async function requestPasswordReset(email) {
  await wait(MOCK_DELAY);
  // Always resolve so the UI never reveals which emails have accounts.
  return { email };
}

export async function changePassword(userId, current, next) {
  if (!USE_MOCK) {
    await api.put('/users/me/password', { current, next });
    return;
  }
  await wait(MOCK_DELAY);
  const list = users();
  const user = list.find((u) => u.id === userId);
  if (!user || user.passwordHash !== (await hash(current))) throw new Error('Current password is incorrect.');
  user.passwordHash = await hash(next);
  saveUsers(list);
}

export async function updateProfile(userId, patch) {
  if (!USE_MOCK) {
    const body = {
      name: patch.name,
      email: patch.email,
      phone: patch.phone ?? '',
      location: patch.location ?? '',
      about: patch.about ?? '',
    };
    const updated = await api.put('/users/me', body);
    return normalizeUser(updated, tokenStore.get());
  }
  await wait(200);
  const list = users();
  const idx = list.findIndex((u) => u.id === userId);
  if (idx < 0) throw new Error('Account not found.');
  if (patch.email && list.some((u) => u.id !== userId && u.email.toLowerCase() === patch.email.toLowerCase())) {
    throw new Error('Another account already uses this email.');
  }
  list[idx] = { ...list[idx], ...patch };
  saveUsers(list);
  return publicUser(list[idx]);
}

export async function deleteAccount(userId) {
  if (!USE_MOCK) {
    await api.delete('/users/me');
    await clearDrafts(userId);
    remove(`certisafe.exams.${userId}`);
    tokenStore.clear();
    return;
  }
  await wait(MOCK_DELAY);
  saveUsers(users().filter((u) => u.id !== userId));
  remove(`certisafe.data.${userId}`);
  remove(`certisafe.files.${userId}`);
  await clearDrafts(userId);
  remove(`certisafe.exams.${userId}`);
  remove(SESSION_KEY);
}

export function listUserIds() {
  return users().map((u) => u.id);
}
