import { clearSession, getAuthHeaders, saveSession } from '../utils/authSession.js';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function requestAuthJson(path, { method = 'GET', body, headers = {} } = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data?.message || data?.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return data;
}

/**
 * Register a new user account. Backend hashes password and returns { token, user }.
 */
export async function registerUser({ name, email, password }) {
  const data = await requestAuthJson('/api/auth/register', {
    method: 'POST',
    body: { name, email, password },
  });
  saveSession(data.token, data.user);
  return data;
}

/**
 * Sign in an existing user with email + password. Backend verifies hash and returns { token, user }.
 */
export async function loginUser({ email, password }) {
  const data = await requestAuthJson('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  saveSession(data.token, data.user);
  return data;
}

/**
 * Verify current Bearer session token against backend.
 */
export async function fetchCurrentUser() {
  const data = await requestAuthJson('/api/auth/me', {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return data.user || data;
}

/**
 * Invalidate server session (if supported) and clear local session state.
 */
export async function logoutUser() {
  try {
    await requestAuthJson('/api/auth/logout', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
  } catch {
    // Always clear client session even if server is unreachable or stateless JWT is used.
  } finally {
    clearSession();
  }
}
