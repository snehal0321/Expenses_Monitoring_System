// One place for the API address and the login token.
// Local dev: Vite proxies /api to http://localhost:8080 (see vite.config.js).
// Production: set VITE_API_URL, or the default below is used.
const BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "/api" : "https://expenses-monitoring-system-1.onrender.com/api");

export const TOKEN_KEY = "jwt_token";

export async function api(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event("auth:expired"));
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
