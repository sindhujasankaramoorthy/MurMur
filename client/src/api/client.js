// client/src/api/client.js
// Centralised API base URL + fetch wrapper.

// Use VITE_API_URL when set; otherwise use a relative path so Vite's proxy
// forwards requests — this makes LAN / phone testing work without .env changes.
const API_BASE = import.meta.env.VITE_API_URL || "/api";

const DEFAULT_TIMEOUT_MS = 30000;

/**
 * Thin fetch wrapper that:
 *  - Prefixes every path with API_BASE
 *  - Sends JSON by default
 *  - Attaches the JWT stored in localStorage (if present)
 *  - Supports timeout + optional cold-start retry for transient 502/503/504
 *  - Returns parsed JSON or throws a structured error
 */
const request = async (path, options = {}) => {
  const {
    timeout = DEFAULT_TIMEOUT_MS,
    retries = options.method === "GET" ? 1 : 0,
    ...fetchOptions
  } = options;

  const token = localStorage.getItem("murmur-token");
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(fetchOptions.headers || {})
  };

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(`${API_BASE}${path}`, {
        ...fetchOptions,
        headers,
        signal: fetchOptions.signal || controller.signal
      });
      clearTimeout(timer);

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const isTransient = response.status >= 502 && response.status <= 504;
        if (isTransient && attempt < retries) {
          await new Promise((r) => setTimeout(r, 1200));
          continue;
        }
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
    } catch (err) {
      clearTimeout(timer);
      if (err.name === "AbortError") {
        lastError = new Error("Server is waking up or unreachable. Please try again.");
        lastError.isTimeout = true;
      } else {
        lastError = err;
      }
      const canRetry = !err.status && attempt < retries;
      if (canRetry) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      throw lastError;
    }
  }
  throw lastError;
};

// Fire-and-forget ping to wake up cold-started backend (e.g. Render free tier)
let lastWarmupAt = 0;
export const warmUpBackend = () => {
  const now = Date.now();
  if (now - lastWarmupAt < 30000) return;
  lastWarmupAt = now;
  fetch(`${API_BASE}/health`, { method: "GET", keepalive: true }).catch(() => {});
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
