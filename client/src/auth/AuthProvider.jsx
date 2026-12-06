import { useCallback, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/auth.js';
import { setUnauthorizedHandler, tokenStore } from '../api/client.js';
import { AuthContext } from './auth-context.js';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // We only need to wait if there is a stored token to check
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()));

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // A 401 from any request means the token is no longer good
  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  // On first load, ask the server who the stored token belongs to
  useEffect(() => {
    if (!tokenStore.get()) return;

    let cancelled = false;
    authApi
      .getMe()
      .then(({ user: me }) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {}) // a 401 already logged us out; other errors leave us signed out for now
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const { token, user: me } = await authApi.login(credentials);
    tokenStore.set(token);
    setUser(me);
  }, []);

  const register = useCallback(async (details) => {
    const { token, user: me } = await authApi.register(details);
    tokenStore.set(token);
    setUser(me);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}