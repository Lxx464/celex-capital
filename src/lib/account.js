// src/lib/account.js
async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error((body && body.error) || `Request failed (${res.status})`);
  }
  return body;
}

export function signup(email, password) {
  return request('/api/auth/signup', { method: 'POST', body: JSON.stringify({ email, password }) });
}

export function login(email, password) {
  return request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
}

export function logout() {
  return request('/api/auth/logout', { method: 'POST' });
}

export async function getSession() {
  try {
    return await request('/api/auth/session');
  } catch {
    return null;
  }
}

export function getRemotePortfolio() {
  return request('/api/portfolio');
}

export function pushPortfolio(holdings, currency) {
  return request('/api/portfolio', { method: 'PUT', body: JSON.stringify({ holdings, currency }) });
}
