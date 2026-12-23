import { API_BASE_URL } from './config';

const TOKEN_KEY = 'certisafe.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/**
 * Thin fetch wrapper for the future REST API (Spring Boot + Spring Security + JWT).
 * Sends `Authorization: Bearer <jwt>` and throws an Error with the server's message.
 */
export async function apiRequest(method, path, { body, formData } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: formData || (body ? JSON.stringify(body) : undefined),
  });

  if (res.status === 401) {
    tokenStore.clear();
    window.dispatchEvent(new Event('certisafe:unauthorized'));
  }
  if (!res.ok) {
    let message = 'Something went wrong. Try again.';
    try {
      message = (await res.json()).message || message;
    } catch (_) { /* no body */ }
    throw new Error(message);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  get: (p) => apiRequest('GET', p),
  post: (p, body) => apiRequest('POST', p, { body }),
  put: (p, body) => apiRequest('PUT', p, { body }),
  delete: (p) => apiRequest('DELETE', p),
  upload: (p, formData) => apiRequest('POST', p, { formData }),
};
