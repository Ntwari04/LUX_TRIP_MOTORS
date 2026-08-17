'use client';

import { useEffect, useState } from 'react';
import { RequireAdmin } from '@/components/RequireAdmin';
import { apiFetch, ApiError } from '@/lib/api';
import {
  FleetUtilizationReport,
  MaintenanceAlert,
  VehicleProfitabilityReport,
} from '@/lib/types';

export default function AnalyticsPage() {
  return (
    <RequireAdmin>
      <AnalyticsContent />
    </RequireAdmin>
  );
}

function AnalyticsContent() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [utilization, setUtilization] = useState<FleetUtilizationReport | null>(null);
  const [profitability, setProfitability] = useState<VehicleProfitabilityReport | null>(null);
  const [loading, setLoading] = useState(true);

  function buildParams() {
    const params = new URLSearchParams();
    if (from) params.set('from', new Date(from).toISOString());
    if (to) params.set('to', new Date(to).toISOString());
    return params.toString();
  }

  useEffect(() => {
    setLoading(true);
    const qs = buildParams();
    Promise.all([
      apiFetch<FleetUtilizationReport>(`/admin/analytics/fleet-utilization?${qs}`),
      apiFetch<VehicleProfitabilityReport>(`/admin/analytics/vehicle-profitability?${qs}`),
    ])
      .then(([u, p]) => {
        setUtilization(u);
        setProfitability(p);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Fleet analytics</h1>
        <p className="mt-1 text-sm text-gray-500">Utilization and profitability over a date range. Leave both dates empty for the trailing 30 days.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-4">
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">From</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-2" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">To</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-2" />
        </label>
      </div>

      <section>
        <h2 className="text-lg font-semibold text-gray-900">Fleet utilization</h2>
        {utilization && (
          <p className="mt-1 text-sm text-gray-500">
            {new Date(utilization.from).toLocaleDateString()} – {new Date(utilization.to).toLocaleDateString()}
          </p>
        )}
        <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200 bg-white">
          {loading ? (
            <p className="p-4 text-gray-500">Loading…</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-4 py-2">Vehicle</th>
                  <th className="px-4 py-2">Category</th>
                  <th className="px-4 py-2">Total days</th>
                  <th className="px-4 py-2">Booked days</th>
                  <th className="px-4 py-2">Idle days</th>
                  <th className="px-4 py-2">Utilization</th>
                </tr>
              </thead>
              <tbody>
                {utilization?.rows.map((row) => (
                  <tr key={row.vehicleId} className="border-t border-gray-100">
                    <td className="px-4 py-2">{row.vehicle}</td>
                    <td className="px-4 py-2">{row.category}</td>
                    <td className="px-4 py-2">{row.totalDays}</td>
                    <td className="px-4 py-2">{row.bookedDays}</td>
                    <td className="px-4 py-2">{row.idleDays}</td>
                    <td className="px-4 py-2">{row.utilizationPercent.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-gray-900">Vehicle profitability</h2>
        {profitability && (
          <p className="mt-1 text-sm text-gray-500">
            {new Date(profitability.from).toLocaleDateString()} – {new Date(profitability.to).toLocaleDateString()}
          </p>
        )}
        <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200 bg-white">
          {loading ? (
            <p className="p-4 text-gray-500">Loading…</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-4 py-2">Vehicle</th>
                  <th className="px-4 py-2">Category</th>
                  <th className="px-4 py-2">Revenue</th>
                  <th className="px-4 py-2">Maintenance cost</th>
                  <th className="px-4 py-2">Net profit</th>
                </tr>
              </thead>
              <tbody>
                {profitability?.rows.map((row) => (
                  <tr key={row.vehicleId} className="border-t border-gray-100">
                    <td className="px-4 py-2">{row.vehicle}</td>
                    <td className="px-4 py-2">{row.category}</td>
                    <td className="px-4 py-2">{row.revenue.toLocaleString()} RWF</td>
                    <td className="px-4 py-2">{row.maintenanceCost.toLocaleString()} RWF</td>
                    <td className="px-4 py-2">{row.netProfit.toLocaleString()} RWF</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <MaintenanceAlertsSection />
    </div>
  );
}

function MaintenanceAlertsSection() {
  const [alerts, setAlerts] = useState<MaintenanceAlert[]>([]);
  const [form, setForm] = useState({ vehicleId: '', performedAt: '', notes: '', cost: '' });
  const [error, setError] = useState<string | null>(null);

  function load() {
    apiFetch<MaintenanceAlert[]>('/admin/analytics/maintenance-alerts').then(setAlerts);
  }
  useEffect(load, []);

  async function logService(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(`/admin/vehicles/${form.vehicleId}/maintenance-logs`, {
        method: 'POST',
        body: JSON.stringify({
          performedAt: new Date(form.performedAt).toISOString(),
          notes: form.notes || undefined,
          cost: form.cost ? Number(form.cost) : undefined,
        }),
      });
      setForm({ vehicleId: '', performedAt: '', notes: '', cost: '' });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    }
  }

  return (
    <section>
      <h2 className="text-lg font-semibold text-gray-900">Maintenance alerts</h2>
      <p className="mt-1 text-sm text-gray-500">Vehicles that are overdue for service, or missing a service baseline.</p>
      <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-2">Vehicle</th>
              <th className="px-4 py-2">Category</th>
              <th className="px-4 py-2">Interval (days)</th>
              <th className="px-4 py-2">Last service</th>
              <th className="px-4 py-2">Next due</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((a) => (
              <tr key={a.vehicleId} className="border-t border-gray-100">
                <td className="px-4 py-2">{a.vehicle}</td>
                <td className="px-4 py-2">{a.category}</td>
                <td className="px-4 py-2">{a.maintenanceIntervalDays}</td>
                <td className="px-4 py-2">{a.lastServiceAt ? new Date(a.lastServiceAt).toLocaleDateString() : '—'}</td>
                <td className="px-4 py-2">{a.nextDueAt ? new Date(a.nextDueAt).toLocaleDateString() : '—'}</td>
                <td className="px-4 py-2">
                  <span className={a.status === 'OVERDUE' ? 'text-red-600' : 'text-yellow-700'}>
                    {a.status === 'OVERDUE' ? 'Overdue' : 'No baseline'}
                  </span>
                </td>
              </tr>
            ))}
            {alerts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-4 text-center text-gray-500">No vehicles are due for maintenance.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <form onSubmit={logService} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Vehicle</span>
          <select required value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })} className="rounded-md border border-gray-300 px-3 py-2">
            <option value="">Select…</option>
            {alerts.map((a) => (
              <option key={a.vehicleId} value={a.vehicleId}>{a.vehicle}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Performed at</span>
          <input required type="date" value={form.performedAt} onChange={(e) => setForm({ ...form, performedAt: e.target.value })} className="rounded-md border border-gray-300 px-3 py-2" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Notes (optional)</span>
          <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="rounded-md border border-gray-300 px-3 py-2" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Cost (optional)</span>
          <input type="number" min={0} value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} className="w-32 rounded-md border border-gray-300 px-3 py-2" />
        </label>
        <button type="submit" className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          Log service
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </section>
  );
}
