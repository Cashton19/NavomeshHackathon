const TOKEN_STORAGE_KEY = 'tpt_session_token';
const USER_STORAGE_KEY = 'tpt_session_user';

/**
 * Retrieve the active Bearer session token from localStorage.
 */
export function getSessionToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

/**
 * Retrieve the cached authenticated user summary ({ id, email, name }).
 */
export function getSessionUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function isAuthenticated() {
  return Boolean(getSessionToken());
}

/**
 * Persist session token and user metadata (never store passwords).
 */
export function saveSession(token, user) {
  if (!token) {
    throw new Error('Missing session token from server response');
  }
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  if (user) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  }
}

export function clearSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

/**
 * Build Authorization headers for protected user-scoped API calls.
 */
export function getAuthHeaders(extraHeaders = {}) {
  const token = getSessionToken();
  return token
    ? { ...extraHeaders, Authorization: `Bearer ${token}` }
    : { ...extraHeaders };
}

/**
 * Redirect the browser to login.html, preserving the intended section ID.
 */
export function redirectToLogin(targetTabId) {
  const baseUrl = import.meta.env.BASE_URL || '/';
  const loginUrl = new URL(`${baseUrl}login.html`, window.location.origin);
  if (targetTabId) {
    loginUrl.searchParams.set('redirect', targetTabId);
  }
  window.location.assign(loginUrl.toString());
}
