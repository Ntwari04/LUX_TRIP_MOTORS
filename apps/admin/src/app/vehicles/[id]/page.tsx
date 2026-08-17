'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { RequireAdmin } from '@/components/RequireAdmin';
import { apiFetch, ApiError } from '@/lib/api';
import { MaintenanceLog, Vehicle, VehicleCategory } from '@/lib/types';

export default function VehicleDetailPage() {
  return (
    <RequireAdmin>
      <VehicleDetailContent />
    </RequireAdmin>
  );
}

function VehicleDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(() => {
    apiFetch<Vehicle>(`/vehicles/${params.id}`).then(setVehicle).catch((err) => setError(err.message));
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !vehicle) return;

    setUploading(true);
    setError(null);
    try {
      const { uploadUrl, publicUrl } = await apiFetch<{ uploadUrl: string; publicUrl: string }>(
        `/vehicles/${vehicle.id}/photos/upload-url`,
        { method: 'POST', body: JSON.stringify({ contentType: file.type }) },
      );

      await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });

      await apiFetch(`/vehicles/${vehicle.id}/photos`, {
        method: 'POST',
        body: JSON.stringify({ url: publicUrl }),
      });

      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function removePhoto(photoId: string) {
    if (!vehicle) return;
    await apiFetch(`/vehicles/${vehicle.id}/photos/${photoId}`, { method: 'DELETE' });
    load();
  }

  async function retireVehicle() {
    if (!vehicle || !confirm('Retire this vehicle from the fleet? It will no longer be bookable.')) return;
    await apiFetch(`/vehicles/${vehicle.id}`, { method: 'DELETE' });
    router.push('/vehicles');
  }

  async function setStatus(status: Vehicle['status']) {
    if (!vehicle) return;
    await apiFetch(`/vehicles/${vehicle.id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    load();
  }

  const [categories, setCategories] = useState<VehicleCategory[]>([]);
  useEffect(() => {
    apiFetch<VehicleCategory[]>('/vehicle-categories').then(setCategories);
  }, []);

  const [detailsForm, setDetailsForm] = useState({
    make: '',
    model: '',
    year: '',
    plateNumber: '',
    categoryId: '',
    location: '',
    dailyRate: '',
    hourlyRate: '',
    depositAmount: '',
    currency: '',
    description: '',
  });
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsSaved, setDetailsSaved] = useState(false);

  useEffect(() => {
    if (!vehicle) return;
    setDetailsForm({
      make: vehicle.make,
      model: vehicle.model,
      year: String(vehicle.year),
      plateNumber: vehicle.plateNumber,
      categoryId: vehicle.categoryId,
      location: vehicle.location,
      dailyRate: vehicle.dailyRate,
      hourlyRate: vehicle.hourlyRate ?? '',
      depositAmount: vehicle.depositAmount,
      currency: vehicle.currency,
      description: vehicle.description ?? '',
    });
  }, [vehicle]);

  function updateDetail<K extends keyof typeof detailsForm>(key: K, value: (typeof detailsForm)[K]) {
    setDetailsForm((f) => ({ ...f, [key]: value }));
    setDetailsSaved(false);
  }

  async function saveDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!vehicle) return;
    setError(null);
    setSavingDetails(true);
    try {
      await apiFetch(`/vehicles/${vehicle.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          make: detailsForm.make,
          model: detailsForm.model,
          year: Number(detailsForm.year),
          plateNumber: detailsForm.plateNumber,
          categoryId: detailsForm.categoryId,
          location: detailsForm.location,
          dailyRate: Number(detailsForm.dailyRate),
          hourlyRate: detailsForm.hourlyRate ? Number(detailsForm.hourlyRate) : undefined,
          depositAmount: detailsForm.depositAmount ? Number(detailsForm.depositAmount) : undefined,
          currency: detailsForm.currency || undefined,
          description: detailsForm.description || undefined,
        }),
      });
      setDetailsSaved(true);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setSavingDetails(false);
    }
  }

  const [maintenanceIntervalDays, setMaintenanceIntervalDays] = useState('');
  useEffect(() => {
    setMaintenanceIntervalDays(vehicle?.maintenanceIntervalDays ? String(vehicle.maintenanceIntervalDays) : '');
  }, [vehicle?.maintenanceIntervalDays]);

  async function saveMaintenanceInterval(e: React.FormEvent) {
    e.preventDefault();
    if (!vehicle) return;
    setError(null);
    try {
      await apiFetch(`/vehicles/${vehicle.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          maintenanceIntervalDays: maintenanceIntervalDays ? Number(maintenanceIntervalDays) : undefined,
        }),
      });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    }
  }

  if (error) return <p className="text-red-600">{error}</p>;
  if (!vehicle) return <p className="text-gray-500">Loading…</p>;

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">
          {vehicle.make} {vehicle.model} ({vehicle.year})
        </h1>
        <div className="flex gap-2 text-sm">
          {vehicle.status !== 'MAINTENANCE' && (
            <button onClick={() => setStatus('MAINTENANCE')} className="rounded-md border px-3 py-1.5 hover:bg-gray-50">
              Mark in maintenance
            </button>
          )}
          {vehicle.status !== 'ACTIVE' && vehicle.status !== 'RETIRED' && (
            <button onClick={() => setStatus('ACTIVE')} className="rounded-md border px-3 py-1.5 hover:bg-gray-50">
              Mark active
            </button>
          )}
          {vehicle.status !== 'RETIRED' && (
            <button onClick={retireVehicle} className="rounded-md border border-red-300 px-3 py-1.5 text-red-700 hover:bg-red-50">
              Retire
            </button>
          )}
        </div>
      </div>

      <p className="mt-2 text-sm">
        Status: <span className="font-medium">{vehicle.status}</span>
      </p>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900">Vehicle details</h2>
        <form onSubmit={saveDetails} className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Make">
            <input required value={detailsForm.make} onChange={(e) => updateDetail('make', e.target.value)} className="input" />
          </Field>
          <Field label="Model">
            <input required value={detailsForm.model} onChange={(e) => updateDetail('model', e.target.value)} className="input" />
          </Field>
          <Field label="Year">
            <input
              required
              type="number"
              value={detailsForm.year}
              onChange={(e) => updateDetail('year', e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Plate number">
            <input
              required
              value={detailsForm.plateNumber}
              onChange={(e) => updateDetail('plateNumber', e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Category">
            <select
              required
              value={detailsForm.categoryId}
              onChange={(e) => updateDetail('categoryId', e.target.value)}
              className="input"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Location">
            <input
              required
              value={detailsForm.location}
              onChange={(e) => updateDetail('location', e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Daily rate">
            <input
              required
              type="number"
              value={detailsForm.dailyRate}
              onChange={(e) => updateDetail('dailyRate', e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Hourly rate (optional)">
            <input
              type="number"
              value={detailsForm.hourlyRate}
              onChange={(e) => updateDetail('hourlyRate', e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Deposit amount">
            <input
              type="number"
              value={detailsForm.depositAmount}
              onChange={(e) => updateDetail('depositAmount', e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Currency">
            <input
              required
              value={detailsForm.currency}
              onChange={(e) => updateDetail('currency', e.target.value)}
              className="input"
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description (optional)">
              <textarea
                value={detailsForm.description}
                onChange={(e) => updateDetail('description', e.target.value)}
                className="input"
                rows={3}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingDetails}
              className="rounded-md bg-brand-600 px-6 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {savingDetails ? 'Saving…' : detailsSaved ? 'Saved!' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900">Maintenance schedule</h2>
        <dl className="mt-3 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-gray-500">Last service</dt>
            <dd className="font-medium">{vehicle.lastServiceAt ? new Date(vehicle.lastServiceAt).toLocaleDateString() : '—'}</dd>
          </div>
        </dl>
        <form onSubmit={saveMaintenanceInterval} className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="mb-1 block text-gray-600">Maintenance interval (days)</span>
            <input
              type="number"
              min={1}
              value={maintenanceIntervalDays}
              onChange={(e) => setMaintenanceIntervalDays(e.target.value)}
              className="w-32 rounded-md border border-gray-300 px-3 py-2"
            />
          </label>
          <button type="submit" className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            Save interval
          </button>
        </form>
      </div>

      <MaintenanceHistorySection vehicleId={vehicle.id} />

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900">Photos</h2>
        <div className="mt-3 flex flex-wrap gap-4">
          {vehicle.photos.map((photo) => (
            <div key={photo.id} className="relative h-28 w-40 overflow-hidden rounded-md border border-gray-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt="" className="h-full w-full object-cover" />
              <button
                onClick={() => removePhoto(photo.id)}
                className="absolute right-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-xs text-white"
              >
                Remove
              </button>
            </div>
          ))}
          <label className="flex h-28 w-40 cursor-pointer items-center justify-center rounded-md border border-dashed border-gray-300 text-sm text-gray-500 hover:bg-gray-50">
            {uploading ? 'Uploading…' : '+ Add photo'}
            <input type="file" accept="image/*" onChange={handlePhotoSelected} className="hidden" disabled={uploading} />
          </label>
        </div>
      </div>

      <style jsx global>{`
        .input {
          width: 100%;
          border-radius: 0.375rem;
          border: 1px solid #d1d5db;
          padding: 0.5rem 0.75rem;
        }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-gray-600">{label}</span>
      {children}
    </label>
  );
}

function MaintenanceHistorySection({ vehicleId }: { vehicleId: string }) {
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [form, setForm] = useState({ performedAt: '', notes: '', cost: '' });
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    apiFetch<MaintenanceLog[]>(`/admin/vehicles/${vehicleId}/maintenance-logs`).then(setLogs);
  }, [vehicleId]);

  useEffect(() => {
    load();
  }, [load]);

  async function logService(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(`/admin/vehicles/${vehicleId}/maintenance-logs`, {
        method: 'POST',
        body: JSON.stringify({
          performedAt: new Date(form.performedAt).toISOString(),
          notes: form.notes || undefined,
          cost: form.cost ? Number(form.cost) : undefined,
        }),
      });
      setForm({ performedAt: '', notes: '', cost: '' });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    }
  }

  return (
    <div className="mt-8">
      <h2 className="text-lg font-semibold text-gray-900">Maintenance history</h2>
      <div className="mt-3 overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-2">Performed at</th>
              <th className="px-4 py-2">Notes</th>
              <th className="px-4 py-2">Cost</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-t border-gray-100">
                <td className="px-4 py-2">{new Date(log.performedAt).toLocaleDateString()}</td>
                <td className="px-4 py-2">{log.notes ?? '—'}</td>
                <td className="px-4 py-2">{log.cost ? Number(log.cost).toLocaleString() : '—'}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-4 text-center text-gray-500">No service logged yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <form onSubmit={logService} className="mt-4 flex flex-wrap items-end gap-3">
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
          Log a service
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
