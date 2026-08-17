'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Booking } from '@/lib/types';
import { useAuth } from '@/lib/auth-context';

const STATUS_STYLES: Record<string, string> = {
  PENDING_PAYMENT: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-green-100 text-green-800',
  ACTIVE: 'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-gray-100 text-gray-700',
  CANCELLED: 'bg-red-100 text-red-700',
};

export default function BookingsPage() {
  const { customer, loading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!customer) {
      setLoading(false);
      return;
    }
    apiFetch<Booking[]>('/bookings/mine')
      .then(setBookings)
      .finally(() => setLoading(false));
  }, [customer, authLoading]);

  if (!authLoading && !customer) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-gray-600">
          You don&apos;t have any bookings on this device yet.{' '}
          <Link href="/cars" className="text-brand-700 underline">
            Browse cars
          </Link>{' '}
          to reserve one — your booking history will show up here right after.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900">My bookings</h1>

      {loading ? (
        <p className="mt-8 text-gray-500">Loading…</p>
      ) : bookings.length === 0 ? (
        <p className="mt-8 text-gray-500">
          You have no bookings yet.{' '}
          <Link href="/cars" className="text-brand-700 underline">
            Browse cars
          </Link>
          .
        </p>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((booking) => (
            <Link
              key={booking.id}
              href={`/bookings/${booking.id}`}
              className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 hover:shadow-sm"
            >
              <div>
                <p className="font-semibold text-gray-900">{booking.bookingRef}</p>
                <p className="text-sm text-gray-500">
                  {new Date(booking.startAt).toLocaleString()} → {new Date(booking.endAt).toLocaleString()}
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[booking.status]}`}>
                {booking.status.replace('_', ' ')}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
