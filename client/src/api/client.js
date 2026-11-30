// client/src/api/client.js
// Centralised API base URL + fetch wrapper.
// The backend is not yet wired to the UI — all existing features remain
// driven by localStorage and mock data.  This module is ready for Build 7.

// Use VITE_API_URL when set; otherwise use a relative path so Vite's proxy
// forwards requests — this makes LAN / phone testing work without .env changes.
const API_BASE = import.meta.env.VITE_API_URL || "/api";

/**
 * Thin fetch wrapper that:
 *  - Prefixes every path with API_BASE
 *  - Sends JSON by default
 *  - Attaches the JWT stored in localStorage (if present)
 *  - Returns parsed JSON or throws a structured error
 */
const request = async (path, options = {}) => {
  const token = localStorage.getItem("murmur-token");

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(data.message || `HTTP ${response.status}`);
    err.status       = response.status;
    err.data         = data;
    err.expired      = data.expired      || false;
    err.locked       = data.locked       || false;
    err.attemptsLeft = data.attemptsLeft ?? null;
    err.waitSeconds  = data.waitSeconds  ?? null;
    throw err;
  }

  return data;
};

// ── Convenience helpers ───────────────────────────────────────────────────────
export const api = {
  get:    (path, opts = {}) => request(path, { method: "GET",    ...opts }),
  post:   (path, body, opts = {}) => request(path, { method: "POST",   body: JSON.stringify(body), ...opts }),
  put:    (path, body, opts = {}) => request(path, { method: "PUT",    body: JSON.stringify(body), ...opts }),
  patch:  (path, body, opts = {}) => request(path, { method: "PATCH",  body: JSON.stringify(body), ...opts }),
  delete: (path, body, opts = {}) => request(path, { method: "DELETE", body: body ? JSON.stringify(body) : undefined, ...opts })
};

export default api;
