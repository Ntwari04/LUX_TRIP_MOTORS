'use client';

import { useEffect, useState } from 'react';
import { RequireAdmin } from '@/components/RequireAdmin';
import { apiFetch, ApiError } from '@/lib/api';
import { CurrencyExchangeRate } from '@/lib/types';

export default function CurrenciesPage() {
  return (
    <RequireAdmin>
      <CurrenciesContent />
    </RequireAdmin>
  );
}

function CurrenciesContent() {
  const [rates, setRates] = useState<CurrencyExchangeRate[]>([]);
  const [form, setForm] = useState({ currencyCode: '', rwfPerUnit: '' });
  const [error, setError] = useState<string | null>(null);

  function load() {
    apiFetch<CurrencyExchangeRate[]>('/admin/currencies').then(setRates);
  }
  useEffect(load, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/admin/currencies', {
        method: 'POST',
        body: JSON.stringify({
          currencyCode: form.currencyCode.toUpperCase(),
          rwfPerUnit: Number(form.rwfPerUnit),
        }),
      });
      setForm({ currencyCode: '', rwfPerUnit: '' });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    }
  }

  async function toggleActive(rate: CurrencyExchangeRate) {
    await apiFetch('/admin/currencies', {
      method: 'POST',
      body: JSON.stringify({
        currencyCode: rate.currencyCode,
        rwfPerUnit: Number(rate.rwfPerUnit),
        isActive: !rate.isActive,
      }),
    });
    load();
  }

  async function remove(id: string) {
    await apiFetch(`/admin/currencies/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Currencies</h1>
      <p className="mt-1 text-sm text-gray-500">
        Display-only estimated prices for browsing — checkout always charges in RWF.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-2">Code</th>
              <th className="px-4 py-2">RWF per unit</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Updated</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {rates.map((r) => (
              <tr key={r.id} className="border-t border-gray-100">
                <td className="px-4 py-2 font-mono">{r.currencyCode}</td>
                <td className="px-4 py-2">{Number(r.rwfPerUnit).toLocaleString()}</td>
                <td className="px-4 py-2">{r.isActive ? 'Active' : 'Inactive'}</td>
                <td className="px-4 py-2">{new Date(r.updatedAt).toLocaleDateString()}</td>
                <td className="px-4 py-2 space-x-3">
                  <button onClick={() => toggleActive(r)} className="text-brand-700 hover:underline">
                    {r.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button onClick={() => remove(r.id)} className="text-red-600 hover:underline">Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={create} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Currency code</span>
          <input
            required
            maxLength={3}
            value={form.currencyCode}
            onChange={(e) => setForm({ ...form, currencyCode: e.target.value.toUpperCase() })}
            className="w-24 rounded-md border border-gray-300 px-3 py-2 uppercase"
            placeholder="USD"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">RWF per unit</span>
          <input
            required
            type="number"
            min={0}
            step="0.01"
            value={form.rwfPerUnit}
            onChange={(e) => setForm({ ...form, rwfPerUnit: e.target.value })}
            className="w-32 rounded-md border border-gray-300 px-3 py-2"
            placeholder="1300"
          />
        </label>
        <button type="submit" className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          Save currency
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
