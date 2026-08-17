'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from './api';
import { Customer } from './types';

interface AuthContextValue {
  customer: Customer | null;
  loading: boolean;
  setToken: (token: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = 'ltm_customer_token';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const token = typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null;
    if (!token) {
      setCustomer(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch<Customer>('/customers/me');
      setCustomer(me);
    } catch {
      window.localStorage.removeItem(TOKEN_KEY);
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const setToken = useCallback(
    async (token: string) => {
      window.localStorage.setItem(TOKEN_KEY, token);
      await refresh();
    },
    [refresh],
  );

  const logout = useCallback(() => {
    window.localStorage.removeItem(TOKEN_KEY);
    setCustomer(null);
  }, []);

  return (
    <AuthContext.Provider value={{ customer, loading, setToken, logout, refresh }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
