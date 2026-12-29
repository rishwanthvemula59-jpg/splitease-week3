const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const TOKEN_KEY = 'splitease_token';

let onUnauthorizedHandler = null;

export function setOnUnauthorized(handler) {
  onUnauthorizedHandler = handler;
}

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (response.status === 401 && !options.skipAuthLogout) {
    if (onUnauthorizedHandler) {
      onUnauthorizedHandler(data?.error || 'Your session expired. Please log in again.');
    }
    const err = new Error(data?.error || 'Unauthorized');
    err.status = 401;
    throw err;
  }

  if (!response.ok) {
    const err = new Error(data?.error || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }

  return data;
}
