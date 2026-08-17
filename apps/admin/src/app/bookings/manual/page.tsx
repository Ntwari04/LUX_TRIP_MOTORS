'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { RequireAdmin } from '@/components/RequireAdmin';
import { apiFetch, ApiError } from '@/lib/api';
import { Booking, Vehicle } from '@/lib/types';

export default function ManualBookingPage() {
  return (
    <RequireAdmin>
      <ManualBookingForm />
    </RequireAdmin>
  );
}

function ManualBookingForm() {
  const router = useRouter();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    vehicleId: '',
    rentalType: 'DAILY' as 'DAILY' | 'HOURLY',
    startAt: '',
    endAt: '',
    pickupLocation: '',
    returnLocation: '',
    customerFullName: '',
    customerPhone: '',
    customerEmail: '',
    driverFullName: '',
    driverPhone: '',
    sameAsCustomer: true,
    markAsPaid: false,
  });

  useEffect(() => {
    apiFetch<Vehicle[]>('/vehicles/admin/all').then((all) => setVehicles(all.filter((v) => v.status === 'ACTIVE')));
  }, []);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const booking = await apiFetch<Booking>('/admin/bookings/manual', {
        method: 'POST',
        body: JSON.stringify({
          vehicleId: form.vehicleId,
          rentalType: form.rentalType,
          startAt: new Date(form.startAt).toISOString(),
          endAt: new Date(form.endAt).toISOString(),
          pickupLocation: form.pickupLocation,
          returnLocation: form.returnLocation,
          customerFullName: form.customerFullName,
          customerPhone: form.customerPhone,
          customerEmail: form.customerEmail || undefined,
          driverFullName: form.sameAsCustomer ? form.customerFullName : form.driverFullName,
          driverPhone: form.sameAsCustomer ? form.customerPhone : form.driverPhone,
          markAsPaid: form.markAsPaid,
        }),
      });
      router.push(`/bookings/${booking.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  }

  const selectedVehicle = vehicles.find((v) => v.id === form.vehicleId);

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">New manual booking</h1>
      <p className="mt-1 text-sm text-gray-500">For phone or walk-in customers.</p>

      <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Vehicle">
            <select
              required
              value={form.vehicleId}
              onChange={(e) => update('vehicleId', e.target.value)}
              className="input"
            >
              <option value="">Select a vehicle</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.make} {v.model} ({v.plateNumber}) — {Number(v.dailyRate).toLocaleString()} {v.currency}/day
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Rental type">
          <select
            value={form.rentalType}
            onChange={(e) => update('rentalType', e.target.value as 'DAILY' | 'HOURLY')}
            className="input"
          >
            <option value="DAILY">Daily</option>
            <option value="HOURLY" disabled={!selectedVehicle?.hourlyRate}>
              Hourly
            </option>
          </select>
        </Field>
        <div />

        <Field label="Pickup date/time">
          <input
            required
            type="datetime-local"
            value={form.startAt}
            onChange={(e) => update('startAt', e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Return date/time">
          <input
            required
            type="datetime-local"
            value={form.endAt}
            onChange={(e) => update('endAt', e.target.value)}
            className="input"
          />
        </Field>

        <Field label="Pickup location">
          <input
            required
            value={form.pickupLocation}
            onChange={(e) => update('pickupLocation', e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Return location">
          <input
            required
            value={form.returnLocation}
            onChange={(e) => update('returnLocation', e.target.value)}
            className="input"
          />
        </Field>

        <Field label="Customer full name">
          <input
            required
            value={form.customerFullName}
            onChange={(e) => update('customerFullName', e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Customer phone">
          <input
            required
            value={form.customerPhone}
            onChange={(e) => update('customerPhone', e.target.value)}
            placeholder="+2507xxxxxxxx"
            className="input"
          />
        </Field>
        <Field label="Customer email (optional)">
          <input
            type="email"
            value={form.customerEmail}
            onChange={(e) => update('customerEmail', e.target.value)}
            className="input"
          />
        </Field>

        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            checked={form.sameAsCustomer}
            onChange={(e) => update('sameAsCustomer', e.target.checked)}
          />
          <span>The customer above is also the one driving</span>
        </label>

        {!form.sameAsCustomer && (
          <>
            <Field label="Driver's full name">
              <input
                required
                value={form.driverFullName}
                onChange={(e) => update('driverFullName', e.target.value)}
                className="input"
              />
            </Field>
            <Field label="Driver's phone">
              <input
                required
                value={form.driverPhone}
                onChange={(e) => update('driverPhone', e.target.value)}
                placeholder="+2507xxxxxxxx"
                className="input"
              />
            </Field>
          </>
        )}

        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            checked={form.markAsPaid}
            onChange={(e) => update('markAsPaid', e.target.checked)}
          />
          <span>Payment already collected in person (cash / in-person MoMo) — confirm booking immediately</span>
        </label>

        {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-brand-600 px-6 py-2 font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {submitting ? 'Creating…' : 'Create booking'}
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
