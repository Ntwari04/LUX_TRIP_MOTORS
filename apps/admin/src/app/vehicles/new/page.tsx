'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { RequireAdmin } from '@/components/RequireAdmin';
import { apiFetch, ApiError } from '@/lib/api';
import { Vehicle, VehicleCategory } from '@/lib/types';

export default function NewVehiclePage() {
  return (
    <RequireAdmin>
      <NewVehicleForm />
    </RequireAdmin>
  );
}

function NewVehicleForm() {
  const router = useRouter();
  const [categories, setCategories] = useState<VehicleCategory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    make: '',
    model: '',
    year: new Date().getFullYear(),
    plateNumber: '',
    categoryId: '',
    dailyRate: '',
    hourlyRate: '',
    depositAmount: '',
    location: '',
    description: '',
    maintenanceIntervalDays: '',
  });

  useEffect(() => {
    apiFetch<VehicleCategory[]>('/vehicle-categories').then(setCategories);
  }, []);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const vehicle = await apiFetch<Vehicle>('/vehicles', {
        method: 'POST',
        body: JSON.stringify({
          make: form.make,
          model: form.model,
          year: Number(form.year),
          plateNumber: form.plateNumber,
          categoryId: form.categoryId,
          dailyRate: Number(form.dailyRate),
          hourlyRate: form.hourlyRate ? Number(form.hourlyRate) : undefined,
          depositAmount: form.depositAmount ? Number(form.depositAmount) : undefined,
          location: form.location,
          description: form.description || undefined,
          maintenanceIntervalDays: form.maintenanceIntervalDays ? Number(form.maintenanceIntervalDays) : undefined,
        }),
      });
      router.push(`/vehicles/${vehicle.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Add vehicle</h1>

      <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Make">
          <input required value={form.make} onChange={(e) => update('make', e.target.value)} className="input" />
        </Field>
        <Field label="Model">
          <input required value={form.model} onChange={(e) => update('model', e.target.value)} className="input" />
        </Field>
        <Field label="Year">
          <input
            required
            type="number"
            value={form.year}
            onChange={(e) => update('year', Number(e.target.value))}
            className="input"
          />
        </Field>
        <Field label="Plate number">
          <input
            required
            value={form.plateNumber}
            onChange={(e) => update('plateNumber', e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Category">
          <select
            required
            value={form.categoryId}
            onChange={(e) => update('categoryId', e.target.value)}
            className="input"
          >
            <option value="">Select a category</option>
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
            value={form.location}
            onChange={(e) => update('location', e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Daily rate (RWF)">
          <input
            required
            type="number"
            value={form.dailyRate}
            onChange={(e) => update('dailyRate', e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Hourly rate (RWF, optional)">
          <input
            type="number"
            value={form.hourlyRate}
            onChange={(e) => update('hourlyRate', e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Deposit amount (RWF)">
          <input
            type="number"
            value={form.depositAmount}
            onChange={(e) => update('depositAmount', e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Maintenance interval (days, optional)">
          <input
            type="number"
            min={1}
            value={form.maintenanceIntervalDays}
            onChange={(e) => update('maintenanceIntervalDays', e.target.value)}
            className="input"
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description (optional)">
            <textarea
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              className="input"
              rows={3}
            />
          </Field>
        </div>

        {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-brand-600 px-6 py-2 font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {submitting ? 'Saving…' : 'Save vehicle'}
          </button>
        </div>
      </form>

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
