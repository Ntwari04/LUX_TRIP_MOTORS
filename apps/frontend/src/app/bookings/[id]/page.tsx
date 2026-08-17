'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import { Booking } from '@/lib/types';

const CANCELLABLE_STATUSES = ['PENDING_PAYMENT', 'CONFIRMED'];

export default function BookingDetailPage() {
  const params = useParams<{ id: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(() => {
    apiFetch<Booking>(`/bookings/${params.id}`)
      .then(setBooking)
      .catch((err) => setError(err.message));
  }, [params.id]);

  useEffect(load, [load]);

  async function payNow() {
    setPaying(true);
    setError(null);
    try {
      const { paymentLink } = await apiFetch<{ paymentLink: string }>(`/bookings/${params.id}/checkout`, {
        method: 'POST',
      });
      window.location.href = paymentLink;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not start checkout, please try again.');
      setPaying(false);
    }
  }

  async function cancelBooking() {
    if (!window.confirm('Cancel this booking? Refund eligibility depends on how close you are to the pickup time.')) {
      return;
    }
    setCancelling(true);
    setError(null);
    try {
      await apiFetch(`/bookings/${params.id}/cancel`, { method: 'POST' });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not cancel this booking.');
    } finally {
      setCancelling(false);
    }
  }

  async function viewAgreement() {
    const token = window.localStorage.getItem('ltm_customer_token');
    const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';
    const res = await fetch(`${base}/bookings/${params.id}/agreement`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const html = await res.text();
    const blob = new Blob([html], { type: 'text/html' });
    window.open(URL.createObjectURL(blob), '_blank');
  }

  if (error && !booking) return <p className="mx-auto max-w-2xl px-4 py-10 text-red-600">{error}</p>;
  if (!booking) return <p className="mx-auto max-w-2xl px-4 py-10 text-gray-500">Loading…</p>;

  const totalDiscount = Number(booking.couponDiscountAmount) + Number(booking.longRentalDiscountAmount);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900">Booking {booking.bookingRef}</h1>

      <div className="mt-6 space-y-3 rounded-xl border border-gray-200 bg-white p-6 text-sm">
        <Row label="Status" value={booking.status.replace('_', ' ')} />
        <Row label="Renter" value={`${booking.driverFullName} · ${booking.driverPhone}`} />
        <Row label="Pickup" value={`${new Date(booking.startAt).toLocaleString()} — ${booking.pickupLocation}`} />
        <Row label="Return" value={`${new Date(booking.endAt).toLocaleString()} — ${booking.returnLocation}`} />
        <Row label="Rental amount" value={`${Number(booking.rentalAmount).toLocaleString()} ${booking.currency}`} />
        {Number(booking.addOnsAmount) > 0 && (
          <Row label="Add-ons" value={`${Number(booking.addOnsAmount).toLocaleString()} ${booking.currency}`} />
        )}
        {totalDiscount > 0 && <Row label="Discount" value={`-${totalDiscount.toLocaleString()} ${booking.currency}`} />}
        {booking.pointsRedeemed > 0 && (
          <Row
            label="Points redeemed"
            value={`${booking.pointsRedeemed} pts (-${Number(booking.pointsRedemptionDiscountAmount).toLocaleString()} ${booking.currency})`}
          />
        )}
        <Row label="Security deposit (due at pickup)" value={`${Number(booking.depositAmount).toLocaleString()} ${booking.currency}`} />
        <Row label="Total" value={`${Number(booking.totalAmount).toLocaleString()} ${booking.currency}`} />
        <div className="my-1 border-t border-dashed border-gray-200" />
        <Row
          label={booking.status === 'PENDING_PAYMENT' ? 'Advance due now' : 'Advance paid'}
          value={`${Number(booking.advanceAmount).toLocaleString()} ${booking.currency}`}
          bold
        />
        <Row
          label="Due at pickup"
          value={`${Number(booking.remainingBalanceAmount).toLocaleString()} ${booking.currency}`}
          bold
        />
      </div>

      {booking.remainingBalanceCollectedAt && (
        <p className="mt-2 text-xs text-gray-500">
          Remaining balance collected at pickup on {new Date(booking.remainingBalanceCollectedAt).toLocaleDateString()}.
        </p>
      )}

      {booking.pointsEarned > 0 && (
        <p className="mt-3 text-sm text-gray-600">
          You earned <span className="font-semibold text-gray-900">{booking.pointsEarned} loyalty points</span> from
          this booking.
        </p>
      )}

      {booking.status === 'PENDING_PAYMENT' && (
        <div className="mt-6">
          <p className="text-sm text-gray-600">
            Pay the advance via MTN Mobile Money or card to confirm this booking. The rest of the rental fee and
            the refundable security deposit are paid at pickup. Your booking is only confirmed once the advance is
            verified — this can take a few seconds after you pay.
          </p>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          <button
            onClick={payNow}
            disabled={paying}
            className="mt-4 w-full rounded-md bg-brand-600 px-4 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {paying
              ? 'Redirecting to payment…'
              : `Pay advance now (${Number(booking.advanceAmount).toLocaleString()} ${booking.currency})`}
          </button>
        </div>
      )}

      {(booking.status === 'CONFIRMED' || booking.status === 'ACTIVE') && (
        <div className="mt-6">
          <button onClick={viewAgreement} className="w-full rounded-md border border-gray-300 px-4 py-3 text-sm hover:bg-gray-50">
            View rental agreement
          </button>
        </div>
      )}

      {CANCELLABLE_STATUSES.includes(booking.status) && (
        <div className="mt-4">
          {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
          <button
            onClick={cancelBooking}
            disabled={cancelling}
            className="w-full rounded-md border border-red-300 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            {cancelling ? 'Cancelling…' : 'Cancel booking'}
          </button>
          <p className="mt-2 text-xs text-gray-500">
            Full refund of the advance payment if cancelled more than 24 hours before pickup. Cancelling within 24
            hours forfeits the advance.
          </p>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-gray-500">{label}</span>
      <span className={bold ? 'font-semibold text-gray-900' : 'text-gray-900'}>{value}</span>
    </div>
  );
}
