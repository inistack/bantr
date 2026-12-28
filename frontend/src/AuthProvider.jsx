import { useCallback, useEffect, useMemo, useState } from "react";

import { ApiError, api, setUnauthorizedHandler } from "./api.js";
import { AuthContext } from "./auth-context.js";

const EXPIRED = "Your session expired. Please sign in again.";

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: "loading", user: null, notice: null });

  // The session ended while the app was in use: back to sign-in, with an explanation.
  const expireSession = useCallback(() => {
    setState((prev) =>
      prev.status === "authenticated" ? { status: "anonymous", user: null, notice: EXPIRED } : prev,
    );
  }, []);

  useEffect(() => {
    let cancelled = false;
    api("/auth/me")
      .then((user) => {
        if (!cancelled) setState({ status: "authenticated", user, notice: null });
      })
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          setState({ status: "anonymous", user: null, notice: null });
        } else {
          setState({ status: "error", user: null, notice: null, error: error.message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Any 401 from the rest of the API ends the session too.
  useEffect(() => {
    setUnauthorizedHandler(expireSession);
    return () => setUnauthorizedHandler(null);
  }, [expireSession]);

  const devLogin = useCallback(async (email) => {
    const user = await api("/auth/dev-login", { method: "POST", body: { email } });
    setState({ status: "authenticated", user, notice: null });
  }, []);

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" });
    setState({ status: "anonymous", user: null, notice: null });
  }, []);

  const value = useMemo(
    () => ({ ...state, devLogin, logout, expireSession }),
    [state, devLogin, logout, expireSession],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}