import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { setSessionExpiredHandler } from "../api/client";
import { authService } from "../api/authService";
import { tokens } from "../api/tokens";

// useContext lets any component read the current user without passing props down.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true while we check a token saved from a previous visit (prevents a flash of the login page)
  const [loading, setLoading] = useState(true);

  const logoutLocal = useCallback(() => {
    tokens.clear();
    setUser(null);
  }, []);

  const loadUser = useCallback(async () => {
    const me = await authService.me();
    setUser(me);
    return me;
  }, []);

  // On page load: if we have a token, ask the backend who we are.
  useEffect(() => {
    setSessionExpiredHandler(logoutLocal);
    if (!tokens.getAccess() && !tokens.getRefresh()) {
      setLoading(false);
      return;
    }
    loadUser()
      .catch(logoutLocal)
      .finally(() => setLoading(false));
  }, [loadUser, logoutLocal]);

  const login = useCallback(
    async (username, password) => {
      const data = await authService.login(username, password);
      tokens.set(data); // { access, refresh }
      return loadUser();
    },
    [loadUser]
  );

  const register = useCallback(
    async (form) => {
      const data = await authService.register(form);
      tokens.set(data);
      return loadUser();
    },
    [loadUser]
  );

  const logout = useCallback(async () => {
    const refresh = tokens.getRefresh();
    try {
      if (refresh) await authService.logout(refresh); // blacklist the refresh token
    } catch {
      /* even if the server call fails, forget the tokens locally */
    }
    logoutLocal();
  }, [logoutLocal]);

  const updateProfile = useCallback(async (changes) => {
    const me = await authService.updateMe(changes);
    setUser(me);
    return me;
  }, []);

  const changePassword = useCallback(async (form) => {
    const data = await authService.changePassword(form);
    tokens.set(data); // the server returns a fresh token pair
    return data;
  }, []);

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: !!user, login, register, logout, updateProfile, changePassword, reloadUser: loadUser }),
    [user, loading, login, register, logout, updateProfile, changePassword, loadUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
