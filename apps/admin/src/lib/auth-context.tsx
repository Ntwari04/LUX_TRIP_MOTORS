'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AdminRole } from './types';

interface AdminIdentity {
  id: string;
  role: AdminRole;
}

interface AuthContextValue {
  admin: AdminIdentity | null;
  loading: boolean;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = 'ltm_admin_token';

/**
 * Decodes (does not verify) the JWT payload purely to drive UI gating
 * (e.g. hiding the Staff Accounts nav item from non-super-admins). The
 * backend independently enforces the real authorization on every request.
 */
function decodeIdentity(token: string): AdminIdentity | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (payload.type !== 'admin') return null;
    return { id: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminIdentity | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = window.localStorage.getItem(TOKEN_KEY);
    if (token) setAdmin(decodeIdentity(token));
    setLoading(false);
  }, []);

  const login = useCallback((token: string) => {
    window.localStorage.setItem(TOKEN_KEY, token);
    setAdmin(decodeIdentity(token));
  }, []);

  const logout = useCallback(() => {
    window.localStorage.removeItem(TOKEN_KEY);
    setAdmin(null);
  }, []);

  return <AuthContext.Provider value={{ admin, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
