'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch } from './api';
import { CurrencyRate } from './types';

interface CurrencyContextValue {
  currency: string;
  setCurrency: (code: string) => void;
  currencies: CurrencyRate[];
  loading: boolean;
  convertFromRwf: (rwfAmount: number) => number | null;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

const CURRENCY_KEY = 'ltm_display_currency';

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState('RWF');
  const [currencies, setCurrencies] = useState<CurrencyRate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem(CURRENCY_KEY) : null;
    if (stored) setCurrencyState(stored);
  }, []);

  useEffect(() => {
    apiFetch<CurrencyRate[]>('/currencies')
      .then((rates) => setCurrencies(rates.filter((rate) => rate.isActive)))
      .catch(() => setCurrencies([]))
      .finally(() => setLoading(false));
  }, []);

  const setCurrency = useCallback((code: string) => {
    setCurrencyState(code);
    window.localStorage.setItem(CURRENCY_KEY, code);
  }, []);

  const convertFromRwf = useCallback(
    (rwfAmount: number) => {
      if (currency === 'RWF') return rwfAmount;
      const rate = currencies.find((c) => c.currencyCode === currency);
      if (!rate) return null;
      return rwfAmount / Number(rate.rwfPerUnit);
    },
    [currency, currencies],
  );

  const value = useMemo(
    () => ({ currency, setCurrency, currencies, loading, convertFromRwf }),
    [currency, setCurrency, currencies, loading, convertFromRwf],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}
