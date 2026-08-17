'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { InspectionForm } from '@/components/InspectionForm';
import { RequireAdmin } from '@/components/RequireAdmin';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Booking, BookingStatus, InspectionRecord } from '@/lib/types';

const NEXT_STATUSES: Record<BookingStatus, BookingStatus[]> = {
  PENDING_PAYMENT: ['CANCELLED'],
  CONFIRMED: ['ACTIVE', 'CANCELLED'],
  ACTIVE: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export default function AdminBookingDetailPage() {
  return (
    <RequireAdmin>
      <BookingDetailContent />
    </RequireAdmin>
  );
}

function BookingDetailContent() {
  const params = useParams<{ id: string }>();
  const { admin } = useAuth();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [inspections, setInspections] = useState<InspectionRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [openInspectionForm, setOpenInspectionForm] = useState<'CHECK_IN' | 'CHECK_OUT' | null>(null);
  const [refundingPaymentId, setRefundingPaymentId] = useState<string | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [collectingBalance, setCollectingBalance] = useState(false);

  const load = useCallback(() => {
    apiFetch<Booking>(`/admin/bookings/${params.id}`).then(setBooking).catch((err) => setError(err.message));
    apiFetch<InspectionRecord[]>(`/admin/bookings/${params.id}/inspections`).then(setInspections);
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function transitionTo(status: BookingStatus) {
    if (!booking) return;
    let note: string | undefined;
    if (status === 'CANCELLED') {
      note = window.prompt('Cancellation reason (optional):') ?? undefined;
    }
    setUpdating(true);
    setError(null);
    try {
      await apiFetch(`/admin/bookings/${booking.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note }),
      });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update booking status.');
    } finally {
      setUpdating(false);
    }
  }

  async function viewAgreement() {
    if (!booking) return;
    const token = window.localStorage.getItem('ltm_admin_token');
    const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';
    const res = await fetch(`${base}/admin/bookings/${booking.id}/agreement`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const html = await res.text();
    const blob = new Blob([html], { type: 'text/html' });
    window.open(URL.createObjectURL(blob), '_blank');
  }

  async function markContractSigned() {
    if (!booking) return;
    await apiFetch(`/admin/bookings/${booking.id}/contract-signed`, { method: 'PATCH' });
    load();
  }

  async function collectRemainingBalance() {
    if (!booking) return;
    if (!window.confirm(`Confirm you've collected ${Number(booking.remainingBalanceAmount).toLocaleString()} ${booking.currency} in cash/in-person MoMo?`)) {
      return;
    }
    setCollectingBalance(true);
    setError(null);
    try {
      await apiFetch(`/admin/bookings/${booking.id}/collect-remaining-balance`, { method: 'PATCH' });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not record the remaining balance.');
    } finally {
      setCollectingBalance(false);
    }
  }

  async function submitRefund(e: React.FormEvent) {
    e.preventDefault();
    if (!refundingPaymentId) return;
    setError(null);
    try {
      await apiFetch(`/admin/payments/${refundingPaymentId}/refund`, {
        method: 'POST',
        body: JSON.stringify({ amount: Number(refundAmount), reason: refundReason }),
      });
      setRefundingPaymentId(null);
      setRefundAmount('');
      setRefundReason('');
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Refund failed.');
    }
  }

  if (error && !booking) return <p className="text-red-600">{error}</p>;
  if (!booking) return <p className="text-gray-500">Loading…</p>;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Booking {booking.bookingRef}</h1>
      <p className="text-sm text-gray-500">
        {booking.source === 'ADMIN_MANUAL' ? 'Created manually by admin' : 'Booked online by customer'}
      </p>

      <div className="mt-6 space-y-3 rounded-xl border border-gray-200 bg-white p-6 text-sm">
        <Row label="Status" value={booking.status.replace('_', ' ')} />
        <Row label="Customer" value={`${booking.customer?.fullName} · ${booking.customer?.phone}`} />
        <Row label="Renter" value={`${booking.driverFullName} · ${booking.driverPhone}`} />
        <Row label="Vehicle" value={`${booking.vehicle?.make} ${booking.vehicle?.model} (${booking.vehicle?.plateNumber})`} />
        <Row label="Pickup" value={`${new Date(booking.startAt).toLocaleString()} — ${booking.pickupLocation}`} />
        <Row label="Return" value={`${new Date(booking.endAt).toLocaleString()} — ${booking.returnLocation}`} />
        <Row label="Rental amount" value={`${Number(booking.rentalAmount).toLocaleString()} ${booking.currency}`} />
        <Row label="Discount" value={`${(Number(booking.couponDiscountAmount) + Number(booking.longRentalDiscountAmount)).toLocaleString()} ${booking.currency}`} />
        <Row label="Deposit" value={`${Number(booking.depositAmount).toLocaleString()} ${booking.currency} (${booking.depositStatus})`} />
        <Row label="Total" value={`${Number(booking.totalAmount).toLocaleString()} ${booking.currency}`} bold />
        <Row label="Advance (online)" value={`${Number(booking.advanceAmount).toLocaleString()} ${booking.currency}`} />
        <Row
          label="Remaining balance (at pickup)"
          value={`${Number(booking.remainingBalanceAmount).toLocaleString()} ${booking.currency}${
            booking.remainingBalanceCollectedAt
              ? ` — collected ${new Date(booking.remainingBalanceCollectedAt).toLocaleDateString()}`
              : ' — not yet collected'
          }`}
        />
      </div>

      {!booking.remainingBalanceCollectedAt &&
        (booking.status === 'CONFIRMED' || booking.status === 'ACTIVE' || booking.status === 'COMPLETED') && (
          <div className="mt-4">
            <button
              onClick={collectRemainingBalance}
              disabled={collectingBalance}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {collectingBalance
                ? 'Recording…'
                : `Collect remaining balance (${Number(booking.remainingBalanceAmount).toLocaleString()} ${booking.currency})`}
            </button>
          </div>
        )}

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {NEXT_STATUSES[booking.status].length > 0 && (
        <div className="mt-6 flex gap-3">
          {NEXT_STATUSES[booking.status].map((status) => (
            <button
              key={status}
              disabled={updating}
              onClick={() => transitionTo(status)}
              className={`rounded-md px-4 py-2 text-sm font-semibold disabled:opacity-50 ${
                status === 'CANCELLED'
                  ? 'border border-red-300 text-red-700 hover:bg-red-50'
                  : 'bg-brand-600 text-white hover:bg-brand-700'
              }`}
            >
              Mark {status.replace('_', ' ').toLowerCase()}
            </button>
          ))}
        </div>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-gray-900">Rental agreement</h2>
        <div className="mt-3 flex items-center gap-4">
          <button onClick={viewAgreement} className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
            View / print agreement
          </button>
          {booking.contractSigned ? (
            <span className="text-sm text-green-700">Signed{booking.contractSignedAt ? ` on ${new Date(booking.contractSignedAt).toLocaleDateString()}` : ''}</span>
          ) : (
            <button onClick={markContractSigned} className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
              Mark physical copy signed
            </button>
          )}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-gray-900">Payments</h2>
        <div className="mt-3 space-y-2">
          {booking.payments?.map((p) => (
            <div key={p.id} className="rounded-md border border-gray-200 bg-white p-3 text-sm">
              <div className="flex items-center justify-between">
                <span>{p.purpose.replace('_', ' ')} — {Number(p.amount).toLocaleString()} {p.currency}</span>
                <span className={p.status === 'SUCCESSFUL' ? 'text-green-700' : p.status === 'FAILED' ? 'text-red-700' : 'text-gray-500'}>
                  {p.status}
                </span>
              </div>
              {admin?.role === 'SUPER_ADMIN' && (p.status === 'SUCCESSFUL' || p.status === 'REFUNDED') && (
                <div className="mt-2">
                  {refundingPaymentId === p.id ? (
                    <form onSubmit={submitRefund} className="flex flex-wrap items-end gap-2">
                      <input required type="number" min={1} placeholder="Amount" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} className="w-28 rounded-md border border-gray-300 px-2 py-1" />
                      <input required placeholder="Reason" value={refundReason} onChange={(e) => setRefundReason(e.target.value)} className="flex-1 rounded-md border border-gray-300 px-2 py-1" />
                      <button type="submit" className="rounded-md bg-brand-600 px-3 py-1.5 text-white">Submit</button>
                      <button type="button" onClick={() => setRefundingPaymentId(null)} className="text-gray-500">Cancel</button>
                    </form>
                  ) : (
                    <button onClick={() => setRefundingPaymentId(p.id)} className="text-sm text-brand-700 hover:underline">
                      Issue refund
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-gray-900">Vehicle handover inspections</h2>
        <div className="mt-3 space-y-3">
          {inspections.map((rec) => (
            <div key={rec.id} className="rounded-md border border-gray-200 bg-white p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium">{rec.type === 'CHECK_IN' ? 'Check-in' : 'Check-out'}</span>
                <span className="text-gray-500">{new Date(rec.createdAt).toLocaleString()}</span>
              </div>
              <p className="mt-1 text-gray-600">
                Odometer: {rec.odometerReading ?? '—'} km · Fuel: {rec.fuelLevelPercent ?? '—'}%
              </p>
              {rec.items.some((i) => i.status === 'DAMAGED') && (
                <p className="mt-1 text-red-700">
                  Issues: {rec.items.filter((i) => i.status === 'DAMAGED').map((i) => i.label).join(', ')}
                </p>
              )}
              {rec.photos.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {rec.photos.map((photo) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={photo.id} src={photo.url} alt="" className="h-16 w-24 rounded-md object-cover" />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-4 flex gap-3">
          {!inspections.some((r) => r.type === 'CHECK_IN') && (
            <button onClick={() => setOpenInspectionForm('CHECK_IN')} className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
              Add check-in inspection
            </button>
          )}
          {inspections.some((r) => r.type === 'CHECK_IN') && !inspections.some((r) => r.type === 'CHECK_OUT') && (
            <button onClick={() => setOpenInspectionForm('CHECK_OUT')} className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
              Add check-out inspection
            </button>
          )}
        </div>

        {openInspectionForm && (
          <InspectionForm
            bookingId={booking.id}
            type={openInspectionForm}
            onDone={() => {
              setOpenInspectionForm(null);
              load();
            }}
          />
        )}
      </section>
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
