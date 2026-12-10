const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

/**
 * Perform a JSON request against the backend API.
 */
export async function apiRequest(path, options = {}) {
  let token;
  try { token = JSON.parse(localStorage.getItem('medichain.patient.session'))?.token; } catch { token = null; }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || `Request failed (${response.status})`);
  }

  return response.json();
}
