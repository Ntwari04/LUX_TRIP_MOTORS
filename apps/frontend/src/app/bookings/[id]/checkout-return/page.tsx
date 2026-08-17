'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { Booking } from '@/lib/types';

const POLL_INTERVAL_MS = 3000;
const MAX_POLLS = 20;

export default function CheckoutReturnPage() {
  const params = useParams<{ id: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const pollsRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      try {
        const result = await apiFetch<Booking>(`/bookings/${params.id}`);
        if (cancelled) return;
        setBooking(result);

        pollsRef.current += 1;
        if (result.status === 'PENDING_PAYMENT' && pollsRef.current < MAX_POLLS) {
          timer = setTimeout(poll, POLL_INTERVAL_MS);
        }
      } catch {
        if (!cancelled && pollsRef.current < MAX_POLLS) {
          pollsRef.current += 1;
          timer = setTimeout(poll, POLL_INTERVAL_MS);
        }
      }
    }

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [params.id]);

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      {!booking || booking.status === 'PENDING_PAYMENT' ? (
        <>
          <h1 className="text-xl font-semibold text-gray-900">Confirming your payment…</h1>
          <p className="mt-3 text-sm text-gray-600">
            We&apos;re verifying your payment with the provider. This booking will confirm automatically as soon as
            that&apos;s done — usually within a few seconds. You can also check back later from{' '}
            <Link href="/bookings" className="text-brand-700 underline">
              My bookings
            </Link>
            .
          </p>
        </>
      ) : booking.status === 'CONFIRMED' ? (
        <>
          <h1 className="text-xl font-semibold text-green-700">Booking confirmed!</h1>
          <p className="mt-3 text-sm text-gray-600">
            Booking {booking.bookingRef} is confirmed. We&apos;ve sent you a confirmation by SMS/email.
          </p>
          <Link
            href={`/bookings/${booking.id}`}
            className="mt-6 inline-block rounded-md bg-brand-600 px-6 py-3 font-semibold text-white hover:bg-brand-700"
          >
            View booking
          </Link>
        </>
      ) : (
        <>
          <h1 className="text-xl font-semibold text-red-700">Payment not completed</h1>
          <p className="mt-3 text-sm text-gray-600">
            This booking is currently {booking.status.replace('_', ' ').toLowerCase()}. If you believe this is a
            mistake, please contact support.
          </p>
          <Link href="/bookings" className="mt-6 inline-block text-brand-700 underline">
            Back to my bookings
          </Link>
        </>
      )}
    </div>
  );
}
