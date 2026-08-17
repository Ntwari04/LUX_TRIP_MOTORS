'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RequireAdmin } from '@/components/RequireAdmin';
import { apiFetch } from '@/lib/api';
import { Booking, BookingStatus } from '@/lib/types';

const STATUSES: BookingStatus[] = ['PENDING_PAYMENT', 'CONFIRMED', 'ACTIVE', 'COMPLETED', 'CANCELLED'];

const STATUS_STYLES: Record<string, string> = {
  PENDING_PAYMENT: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-green-100 text-green-800',
  ACTIVE: 'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-gray-100 text-gray-700',
  CANCELLED: 'bg-red-100 text-red-700',
};

export default function AdminBookingsPage() {
  return (
    <RequireAdmin>
      <BookingsContent />
    </RequireAdmin>
  );
}

function BookingsContent() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [status, setStatus] = useState<BookingStatus | ''>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);

    setLoading(true);
    apiFetch<Booking[]>(`/admin/bookings?${params.toString()}`)
      .then(setBookings)
      .finally(() => setLoading(false));
  }, [status]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Bookings</h1>
        <Link
          href="/bookings/manual"
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          New manual booking
        </Link>
      </div>

      <div className="mt-4">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as BookingStatus | '')}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="mt-8 text-gray-500">Loading…</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link href={`/bookings/${b.id}`} className="font-medium text-brand-700 hover:underline">
                      {b.bookingRef}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{b.customer?.fullName}</td>
                  <td className="px-4 py-3">
                    {b.vehicle?.make} {b.vehicle?.model}
                  </td>
                  <td className="px-4 py-3">
                    {new Date(b.startAt).toLocaleDateString()} → {new Date(b.endAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${STATUS_STYLES[b.status]}`}>
                      {b.status.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
