import { api } from "./client";

// Every call to /api/auth/... lives here. Components never build auth URLs themselves.
export const authService = {
  register: (form) => api.post("/auth/register/", form, { auth: false }), // -> user + access + refresh
  login: (username, password) => api.post("/auth/login/", { username, password }, { auth: false }),
  logout: (refresh) => api.post("/auth/logout/", { refresh }), // blacklists the refresh token
  me: () => api.get("/auth/me/"),
  updateMe: (changes) => api.patch("/auth/me/", changes),
  changePassword: (form) => api.post("/auth/change-password/", form),
};
