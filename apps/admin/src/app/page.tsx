'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RequireAdmin } from '@/components/RequireAdmin';
import { apiFetch } from '@/lib/api';
import { DashboardSummary } from '@/lib/types';

export default function DashboardPage() {
  return (
    <RequireAdmin>
      <DashboardContent />
    </RequireAdmin>
  );
}

function DashboardContent() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  useEffect(() => {
    apiFetch<DashboardSummary>('/admin/dashboard').then(setSummary);
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
        <StatCard label="Bookings today" value={summary ? summary.bookingsToday : '—'} />
        <StatCard label="Upcoming pickups (48h)" value={summary ? summary.upcomingPickups.length : '—'} />
        <StatCard
          label="Revenue this month"
          value={summary ? `${summary.revenueThisMonth.toLocaleString()} RWF` : '—'}
        />
      </div>

      <div className="mt-10">
        <h2 className="text-lg font-semibold text-gray-900">Upcoming pickups</h2>
        {!summary ? (
          <p className="mt-4 text-gray-500">Loading…</p>
        ) : summary.upcomingPickups.length === 0 ? (
          <p className="mt-4 text-gray-500">No pickups scheduled in the next 48 hours.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {summary.upcomingPickups.map((booking) => (
              <Link
                key={booking.id}
                href={`/bookings/${booking.id}`}
                className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 hover:shadow-sm"
              >
                <div>
                  <p className="font-semibold text-gray-900">{booking.bookingRef}</p>
                  <p className="text-sm text-gray-500">
                    {booking.customer?.fullName} · {booking.vehicle?.make} {booking.vehicle?.model}
                  </p>
                </div>
                <span className="text-sm text-gray-600">{new Date(booking.startAt).toLocaleString()}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-gray-900">{value}</p>
    </div>
  );
}
