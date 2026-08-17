'use client';

import { useEffect, useState } from 'react';
import { RequireAdmin } from '@/components/RequireAdmin';
import { apiFetch } from '@/lib/api';
import { ReportSummary, Vehicle, VehicleCategory } from '@/lib/types';

export default function ReportsPage() {
  return (
    <RequireAdmin>
      <ReportsContent />
    </RequireAdmin>
  );
}

function ReportsContent() {
  const [categories, setCategories] = useState<VehicleCategory[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [location, setLocation] = useState('');

  useEffect(() => {
    apiFetch<VehicleCategory[]>('/vehicle-categories').then(setCategories);
    apiFetch<Vehicle[]>('/vehicles/admin/all').then(setVehicles);
  }, []);

  function buildParams() {
    const params = new URLSearchParams();
    if (from) params.set('from', new Date(from).toISOString());
    if (to) params.set('to', new Date(to).toISOString());
    if (categoryId) params.set('categoryId', categoryId);
    if (vehicleId) params.set('vehicleId', vehicleId);
    if (location) params.set('location', location);
    return params;
  }

  useEffect(() => {
    setLoading(true);
    apiFetch<ReportSummary>(`/admin/reports/bookings?${buildParams().toString()}`)
      .then(setSummary)
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, categoryId, vehicleId, location]);

  function downloadCsv() {
    const token = window.localStorage.getItem('ltm_admin_token');
    const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';
    const url = `${base}/admin/reports/bookings/export?${buildParams().toString()}`;
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.blob())
      .then((blob) => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'bookings-report.csv';
        link.click();
      });
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <button
          onClick={downloadCsv}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Export CSV
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-5">
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">From</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-2" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">To</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-2" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Category</span>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-2">
            <option value="">All</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Vehicle</span>
          <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-2">
            <option value="">All</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>{v.make} {v.model}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Location</span>
          <input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-2" />
        </label>
      </div>

      {summary && (
        <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <p className="text-sm text-gray-500">Bookings</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">{summary.totals.bookingsCount}</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <p className="text-sm text-gray-500">Net revenue</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">{summary.totals.revenue.toLocaleString()} RWF</p>
          </div>
        </div>
      )}

      <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <p className="p-4 text-gray-500">Loading…</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Pickup</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Net paid</th>
              </tr>
            </thead>
            <tbody>
              {summary?.rows.map((row) => (
                <tr key={row.bookingRef} className="border-t border-gray-100">
                  <td className="px-4 py-3">{row.bookingRef}</td>
                  <td className="px-4 py-3">{row.vehicle}</td>
                  <td className="px-4 py-3">{row.customerName}</td>
                  <td className="px-4 py-3">{new Date(row.startAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">{row.status.replace('_', ' ')}</td>
                  <td className="px-4 py-3">{row.netPaid.toLocaleString()} {row.currency}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
