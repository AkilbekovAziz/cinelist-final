// Where the JWT tokens live in the browser.
// access  - short-lived (15 min), sent with every protected request
// refresh - long-lived (7 days), only used to get a new access token
const ACCESS = "cinelist.access";
const REFRESH = "cinelist.refresh";

export const tokens = {
  getAccess: () => localStorage.getItem(ACCESS),
  getRefresh: () => localStorage.getItem(REFRESH),
  set({ access, refresh }) {
    if (access) localStorage.setItem(ACCESS, access);
    if (refresh) localStorage.setItem(REFRESH, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS);
    localStorage.removeItem(REFRESH);
  },
};

// A JWT is three base64url parts: header.payload.signature.
// The payload is only encoded, not encrypted, so the browser can read it (e.g. "exp").
export function decodeJwt(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}
