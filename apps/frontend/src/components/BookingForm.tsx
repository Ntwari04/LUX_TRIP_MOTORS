'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch, ApiError } from '@/lib/api';
import { Booking, Vehicle } from '@/lib/types';

export function BookingForm({ vehicle }: { vehicle: Vehicle }) {
  const router = useRouter();
  const { customer, loading, setToken } = useAuth();

  const [rentalType, setRentalType] = useState<'DAILY' | 'HOURLY'>('DAILY');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pre-fill from the account for a returning customer, but only if they haven't already typed
  // something — still editable, since this is the only identity the booking records.
  useEffect(() => {
    if (!customer) return;
    setFullName((prev) => prev || customer.fullName);
    setPhone((prev) => prev || customer.phone);
    setEmail((prev) => prev || customer.email || '');
  }, [customer]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!startAt || !endAt) {
      setError('Please choose a pickup and return date/time.');
      return;
    }
    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      setError('Please enter your full name, phone number, and email.');
      return;
    }

    setSubmitting(true);
    try {
      const { booking, accessToken } = await apiFetch<{ booking: Booking; accessToken: string }>('/bookings/guest', {
        method: 'POST',
        body: JSON.stringify({
          vehicleId: vehicle.id,
          rentalType,
          startAt: new Date(startAt).toISOString(),
          endAt: new Date(endAt).toISOString(),
          pickupLocation: vehicle.location,
          returnLocation: vehicle.location,
          driverFullName: fullName,
          driverPhone: phone,
          customerFullName: fullName,
          customerPhone: phone,
          customerEmail: email,
        }),
      });
      await setToken(accessToken);
      router.push(`/bookings/${booking.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong, please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-gray-200 bg-white p-6">
      <h3 className="font-semibold text-gray-900">Book this car</h3>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setRentalType('DAILY')}
          className={`flex-1 rounded-md border px-3 py-2 text-sm ${rentalType === 'DAILY' ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-gray-300 text-gray-600'}`}
        >
          Daily
        </button>
        <button
          type="button"
          disabled={!vehicle.hourlyRate}
          onClick={() => setRentalType('HOURLY')}
          className={`flex-1 rounded-md border px-3 py-2 text-sm disabled:opacity-40 ${rentalType === 'HOURLY' ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-gray-300 text-gray-600'}`}
        >
          Hourly
        </button>
      </div>

      <label className="block text-sm">
        <span className="mb-1 block text-gray-600">Pickup date/time</span>
        <input
          type="datetime-local"
          required
          value={startAt}
          onChange={(e) => setStartAt(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </label>

      <label className="block text-sm">
        <span className="mb-1 block text-gray-600">Return date/time</span>
        <input
          type="datetime-local"
          required
          value={endAt}
          onChange={(e) => setEndAt(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </label>

      <label className="block text-sm">
        <span className="mb-1 block text-gray-600">Full name</span>
        <input
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Full name"
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </label>

      <label className="block text-sm">
        <span className="mb-1 block text-gray-600">Phone number</span>
        <input
          required
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+2507xxxxxxxx"
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </label>

      <label className="block text-sm">
        <span className="mb-1 block text-gray-600">Email</span>
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting || loading}
        className="w-full rounded-md bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {submitting ? 'Booking…' : 'Reserve now'}
      </button>

      <p className="text-xs text-gray-500">
        A percentage of the rental fee is due now to confirm your reservation — the rest, plus the refundable
        security deposit, is paid at pickup.
      </p>
    </form>
  );
}
