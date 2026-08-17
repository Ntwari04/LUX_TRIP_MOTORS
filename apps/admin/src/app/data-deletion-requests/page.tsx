'use client';

import { useEffect, useState } from 'react';
import { RequireAdmin } from '@/components/RequireAdmin';
import { apiFetch, ApiError } from '@/lib/api';
import { DataDeletionRequest, DataDeletionRequestStatus } from '@/lib/types';

export default function DataDeletionRequestsPage() {
  return (
    <RequireAdmin>
      <DataDeletionRequestsContent />
    </RequireAdmin>
  );
}

function DataDeletionRequestsContent() {
  const [status, setStatus] = useState<DataDeletionRequestStatus | ''>('PENDING');
  const [requests, setRequests] = useState<DataDeletionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setLoading(true);
    const params = status ? `?status=${status}` : '';
    apiFetch<DataDeletionRequest[]>(`/admin/data-deletion-requests${params}`)
      .then(setRequests)
      .finally(() => setLoading(false));
  }

  useEffect(load, [status]);

  async function decide(id: string, decision: 'APPROVED' | 'REJECTED') {
    setError(null);
    try {
      let adminNote: string | undefined;
      if (decision === 'REJECTED') {
        adminNote = window.prompt('Rejection note (optional):') ?? undefined;
      } else {
        const confirmed = window.confirm(
          'Approving this request permanently anonymizes the customer\'s personal data. This cannot be undone. Continue?',
        );
        if (!confirmed) return;
      }
      await apiFetch(`/admin/data-deletion-requests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: decision, adminNote }),
      });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Data deletion requests</h1>
      <p className="mt-1 text-sm text-gray-500">
        Right-to-erasure requests. Approving anonymizes the customer&apos;s personal data — it is never a hard delete
        and cannot be reversed.
      </p>

      <div className="mt-4">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as DataDeletionRequestStatus | '')}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="">All</option>
        </select>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {loading ? (
        <p className="mt-8 text-gray-500">Loading…</p>
      ) : requests.length === 0 ? (
        <p className="mt-8 text-gray-500">No requests in this category.</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-4 py-2">Customer</th>
                <th className="px-4 py-2">Requested</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Resolved</th>
                <th className="px-4 py-2">Note</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-t border-gray-100">
                  <td className="px-4 py-2">
                    {r.customer.fullName}
                    <div className="text-xs text-gray-500">{r.customer.phone}</div>
                  </td>
                  <td className="px-4 py-2">{new Date(r.requestedAt).toLocaleString()}</td>
                  <td className="px-4 py-2">{r.status}</td>
                  <td className="px-4 py-2">{r.resolvedAt ? new Date(r.resolvedAt).toLocaleString() : '—'}</td>
                  <td className="px-4 py-2">{r.adminNote ?? '—'}</td>
                  <td className="px-4 py-2">
                    {r.status === 'PENDING' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => decide(r.id, 'APPROVED')}
                          className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => decide(r.id, 'REJECTED')}
                          className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50"
                        >
                          Reject
                        </button>
                      </div>
                    )}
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
