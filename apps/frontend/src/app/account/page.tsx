'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch, ApiError } from '@/lib/api';
import { DataDeletionRequest, DataExportBundle, LoyaltyLedgerEntry } from '@/lib/types';

const STATUS_LABEL: Record<string, string> = {
  UNVERIFIED: 'Pending review',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected — please re-upload',
};

const LEDGER_REASON_LABEL: Record<string, string> = {
  BOOKING_EARNED: 'Earned from booking',
  BOOKING_REDEEMED: 'Redeemed on booking',
  REFERRAL_BONUS_REFERRER: 'Referral bonus (you referred a friend)',
  REFERRAL_BONUS_REFEREE: 'Referral bonus (welcome bonus)',
};

export default function AccountPage() {
  const { customer, loading, refresh } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ledger, setLedger] = useState<LoyaltyLedgerEntry[]>([]);
  const [copied, setCopied] = useState(false);
  const [deletionRequest, setDeletionRequest] = useState<DataDeletionRequest | null>(null);
  const [deletionLoading, setDeletionLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [requestingDeletion, setRequestingDeletion] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    if (!customer) return;
    apiFetch<LoyaltyLedgerEntry[]>('/customers/me/loyalty-ledger')
      .then(setLedger)
      .catch(() => setLedger([]));
  }, [customer]);

  useEffect(() => {
    if (!customer) return;
    apiFetch<DataDeletionRequest | null>('/customers/me/data-deletion-request')
      .then(setDeletionRequest)
      .catch(() => setDeletionRequest(null))
      .finally(() => setDeletionLoading(false));
  }, [customer]);

  async function handleExport() {
    setExporting(true);
    setDataError(null);
    try {
      const bundle = await apiFetch<DataExportBundle>('/customers/me/data-export');
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lux-trip-motors-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setDataError(err instanceof ApiError ? err.message : 'Export failed, please try again.');
    } finally {
      setExporting(false);
    }
  }

  async function handleDeletionRequest() {
    const confirmed = window.confirm(
      'Requesting account deletion will be reviewed by an admin and will anonymize your data. Continue?',
    );
    if (!confirmed) return;

    setRequestingDeletion(true);
    setDataError(null);
    try {
      const request = await apiFetch<DataDeletionRequest>('/customers/me/data-deletion-request', { method: 'POST' });
      setDeletionRequest(request);
    } catch (err) {
      setDataError(err instanceof ApiError ? err.message : 'Could not submit deletion request, please try again.');
    } finally {
      setRequestingDeletion(false);
    }
  }

  async function copyReferralCode() {
    if (!customer) return;
    try {
      await navigator.clipboard.writeText(customer.referralCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can fail (e.g. insecure context); silently ignore — the code is still visible to copy manually.
    }
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const { uploadUrl, publicUrl } = await apiFetch<{ uploadUrl: string; publicUrl: string }>(
        '/customers/me/id-document/upload-url',
        { method: 'POST', body: JSON.stringify({ contentType: file.type }) },
      );
      await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
      await apiFetch('/customers/me/id-document', { method: 'POST', body: JSON.stringify({ url: publicUrl }) });
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed, please try again.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  if (!loading && !customer) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-gray-600">
          You don&apos;t have an account on this device yet.{' '}
          <Link href="/cars" className="text-brand-700 underline">
            Browse cars
          </Link>{' '}
          — reserving one automatically sets up your account.
        </p>
      </div>
    );
  }

  if (!customer) return <p className="mx-auto max-w-2xl px-4 py-16 text-gray-500">Loading…</p>;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900">My account</h1>

      <div className="mt-6 space-y-2 rounded-xl border border-gray-200 bg-white p-6 text-sm">
        <p><span className="text-gray-500">Name:</span> {customer.fullName}</p>
        <p><span className="text-gray-500">Phone:</span> {customer.phone}</p>
        <p><span className="text-gray-500">Email:</span> {customer.email ?? '—'}</p>
      </div>

      <div className="mt-8 rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="font-semibold text-gray-900">Driver&apos;s license / ID</h2>
        <p className="mt-1 text-sm text-gray-500">
          Upload a photo of your driver&apos;s license or national ID. Our team verifies this before vehicle pickup —
          it doesn&apos;t affect your ability to book or pay.
        </p>

        {customer.idDocumentUrl && (
          <p className="mt-3 text-sm">
            Status: <span className="font-medium">{STATUS_LABEL[customer.idVerificationStatus ?? 'UNVERIFIED']}</span>
            {customer.idRejectionReason && <span className="text-red-600"> — {customer.idRejectionReason}</span>}
          </p>
        )}

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <label className="mt-4 inline-block cursor-pointer rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          {uploading ? 'Uploading…' : customer.idDocumentUrl ? 'Re-upload document' : 'Upload document'}
          <input type="file" accept="image/*,.pdf" className="hidden" onChange={handleFile} disabled={uploading} />
        </label>
      </div>

      <div className="mt-8 rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="font-semibold text-gray-900">Loyalty & referrals</h2>

        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="text-gray-500">Points balance</span>
          <span className="font-semibold text-gray-900">{customer.loyaltyPointsBalance} pts</span>
        </div>

        <div className="mt-4 rounded-md bg-gray-50 p-3 text-sm">
          <p className="text-gray-500">Your referral code</p>
          <p className="mt-1 font-mono font-semibold text-gray-900">{customer.referralCode}</p>
          <button
            type="button"
            onClick={copyReferralCode}
            className="mt-3 rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
          >
            {copied ? 'Copied!' : 'Copy referral code'}
          </button>
        </div>

        {ledger.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-sm text-gray-500">Recent activity</p>
            <div className="space-y-2 text-sm">
              {ledger.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between">
                  <span className="text-gray-600">
                    {LEDGER_REASON_LABEL[entry.reason] ?? entry.reason}
                    <span className="ml-2 text-xs text-gray-400">{new Date(entry.createdAt).toLocaleDateString()}</span>
                  </span>
                  <span className={`font-semibold ${entry.points >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                    {entry.points >= 0 ? '+' : ''}
                    {entry.points} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="font-semibold text-gray-900">Your data</h2>
        <p className="mt-1 text-sm text-gray-500">
          Export everything we hold about you, or request that your account be deleted.
        </p>

        {dataError && <p className="mt-3 text-sm text-red-600">{dataError}</p>}

        <div className="mt-4">
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            {exporting ? 'Preparing export…' : 'Export my data'}
          </button>
        </div>

        <div className="mt-6 border-t border-gray-100 pt-4">
          <h3 className="text-sm font-semibold text-gray-900">Delete my account</h3>
          {deletionLoading ? (
            <p className="mt-2 text-sm text-gray-500">Loading…</p>
          ) : !deletionRequest || deletionRequest.status === 'REJECTED' ? (
            <>
              {deletionRequest?.status === 'REJECTED' && (
                <p className="mt-2 text-sm text-gray-500">
                  Your previous request was rejected
                  {deletionRequest.adminNote ? `: ${deletionRequest.adminNote}` : '.'}
                </p>
              )}
              <button
                type="button"
                onClick={handleDeletionRequest}
                disabled={requestingDeletion}
                className="mt-2 rounded-md border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                {requestingDeletion ? 'Submitting…' : 'Request account deletion'}
              </button>
            </>
          ) : deletionRequest.status === 'PENDING' ? (
            <p className="mt-2 text-sm text-gray-500">Your deletion request is pending admin review.</p>
          ) : (
            <p className="mt-2 text-sm text-gray-500">This account has been deleted.</p>
          )}
        </div>
      </div>
    </div>
  );
}
