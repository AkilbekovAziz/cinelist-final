import { tokens } from "./tokens";

const BASE = "/api"; // nginx (Docker) or Vite (dev) forwards /api to Django

// An error that carries the HTTP status and the field errors from DRF,
// e.g. { username: ["This username is already taken."] }
export class ApiError extends Error {
  constructor(status, data) {
    super(messageFrom(status, data));
    this.status = status;
    this.data = data;
    this.fieldErrors = data && typeof data === "object" && !Array.isArray(data) ? data : {};
  }
}

function messageFrom(status, data) {
  if (status === 0) return "Cannot reach the server. Is the backend running?";
  if (data?.detail) return data.detail;
  if (data && typeof data === "object") {
    const first = Object.values(data).flat()[0];
    if (typeof first === "string") return first;
  }
  if (status === 401) return "Please log in to continue.";
  if (status === 403) return "You are not allowed to do this.";
  if (status === 404) return "Not found.";
  if (status >= 500) return "Server error. Please try again later.";
  return `Request failed (${status}).`;
}

// Called when the session cannot be saved (refresh token expired) -> AuthContext logs out.
let onSessionExpired = () => {};
export function setSessionExpiredHandler(fn) {
  onSessionExpired = fn;
}

// Only one refresh request at a time: with token rotation the old refresh token
// stops working after its first use, so parallel refreshes would fail.
let refreshPromise = null;
async function refreshAccessToken() {
  const refresh = tokens.getRefresh();
  if (!refresh) return false;
  if (!refreshPromise) {
    refreshPromise = fetch(`${BASE}/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    })
      .then(async (res) => {
        if (!res.ok) return false;
        tokens.set(await res.json()); // new access (+ new refresh because of rotation)
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function send(path, { method, body, auth }) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const access = tokens.getAccess();
  if (auth && access) headers.Authorization = `Bearer ${access}`;
  return fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

/**
 * request("/movies/")                          -> GET, token attached if we have one
 * request("/movies/", { method: "POST", body }) -> POST with JSON body
 * request("/auth/login/", { ..., auth: false }) -> never send a token
 */
export async function request(path, { method = "GET", body, auth = true } = {}) {
  let res;
  try {
    res = await send(path, { method, body, auth });
    // Access token expired? Get a new one with the refresh token and repeat the request once.
    if (res.status === 401 && auth && tokens.getRefresh()) {
      if (await refreshAccessToken()) {
        res = await send(path, { method, body, auth });
      } else {
        tokens.clear();
        onSessionExpired();
      }
    }
  } catch {
    throw new ApiError(0, null); // network error, backend down
  }

  if (res.status === 204 || res.status === 205) return null;
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { detail: text.slice(0, 200) };
  }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body, opts) => request(path, { method: "POST", body, ...opts }),
  put: (path, body) => request(path, { method: "PUT", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  delete: (path) => request(path, { method: "DELETE" }),
};

// { search: "dune", page: 2, genre: "" } -> "?search=dune&page=2" (empty values are skipped)
export function toQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") qs.set(key, value);
  });
  const s = qs.toString();
  return s ? `?${s}` : "";
}
