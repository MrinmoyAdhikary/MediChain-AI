const RAW_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '') || '/api';

/**
 * Perform a JSON request against the backend API.
 */
export async function apiRequest(path, options = {}) {
  const { auth = true, headers, ...fetchOptions } = options;

  let token = null;
  if (auth) {
    try {
      token = JSON.parse(localStorage.getItem('medichain.patient.session'))?.token || null;
    } catch {
      token = null;
    }
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...fetchOptions,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const error = new Error(errorBody.message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return response.json();
}
