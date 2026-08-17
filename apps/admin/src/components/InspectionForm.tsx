'use client';

import { useEffect, useState } from 'react';
import { apiFetch, ApiError } from '@/lib/api';
import { InspectionChecklistItem } from '@/lib/types';

type ItemStatus = 'OK' | 'DAMAGED' | 'NOT_APPLICABLE';

export function InspectionForm({
  bookingId,
  type,
  onDone,
}: {
  bookingId: string;
  type: 'CHECK_IN' | 'CHECK_OUT';
  onDone: () => void;
}) {
  const [templateItems, setTemplateItems] = useState<InspectionChecklistItem[]>([]);
  const [results, setResults] = useState<Record<string, { status: ItemStatus; note: string }>>({});
  const [odometerReading, setOdometerReading] = useState('');
  const [fuelLevelPercent, setFuelLevelPercent] = useState('');
  const [notes, setNotes] = useState('');
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<InspectionChecklistItem[]>('/admin/inspection-checklist-items').then((items) => {
      setTemplateItems(items);
      setResults(Object.fromEntries(items.map((i) => [i.label, { status: 'OK' as ItemStatus, note: '' }])));
    });
  }, []);

  async function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { uploadUrl, publicUrl } = await apiFetch<{ uploadUrl: string; publicUrl: string }>(
        `/admin/bookings/${bookingId}/inspections/photos/upload-url`,
        { method: 'POST', body: JSON.stringify({ contentType: file.type }) },
      );
      await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
      setPhotoUrls((prev) => [...prev, publicUrl]);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch(`/admin/bookings/${bookingId}/inspections`, {
        method: 'POST',
        body: JSON.stringify({
          type,
          odometerReading: odometerReading ? Number(odometerReading) : undefined,
          fuelLevelPercent: fuelLevelPercent ? Number(fuelLevelPercent) : undefined,
          notes: notes || undefined,
          items: templateItems.map((i) => ({ label: i.label, ...results[i.label] })),
          photoUrls,
        }),
      });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save inspection.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-4 rounded-xl border border-gray-200 bg-white p-4">
      <h3 className="font-semibold text-gray-900">{type === 'CHECK_IN' ? 'Pickup inspection' : 'Return inspection'}</h3>

      <div className="grid grid-cols-2 gap-4">
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Odometer reading (km)</span>
          <input type="number" min={0} value={odometerReading} onChange={(e) => setOdometerReading(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-2" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Fuel level (%)</span>
          <input type="number" min={0} max={100} value={fuelLevelPercent} onChange={(e) => setFuelLevelPercent(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-2" />
        </label>
      </div>

      <div className="space-y-2">
        {templateItems.map((item) => (
          <div key={item.id} className="flex items-center gap-3 text-sm">
            <span className="w-40 shrink-0">{item.label}</span>
            <select
              value={results[item.label]?.status ?? 'OK'}
              onChange={(e) => setResults((r) => ({ ...r, [item.label]: { ...r[item.label], status: e.target.value as ItemStatus } }))}
              className="rounded-md border border-gray-300 px-2 py-1"
            >
              <option value="OK">OK</option>
              <option value="DAMAGED">Damaged</option>
              <option value="NOT_APPLICABLE">N/A</option>
            </select>
            <input
              placeholder="Note (optional)"
              value={results[item.label]?.note ?? ''}
              onChange={(e) => setResults((r) => ({ ...r, [item.label]: { ...r[item.label], note: e.target.value } }))}
              className="flex-1 rounded-md border border-gray-300 px-2 py-1"
            />
          </div>
        ))}
      </div>

      <label className="block text-sm">
        <span className="mb-1 block text-gray-600">General notes (optional)</span>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full rounded-md border border-gray-300 px-3 py-2" />
      </label>

      <div>
        <span className="mb-1 block text-sm text-gray-600">Photos</span>
        <div className="flex flex-wrap gap-3">
          {photoUrls.map((url) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={url} src={url} alt="" className="h-20 w-28 rounded-md border border-gray-200 object-cover" />
          ))}
          <label className="flex h-20 w-28 cursor-pointer items-center justify-center rounded-md border border-dashed border-gray-300 text-xs text-gray-500 hover:bg-gray-50">
            {uploading ? 'Uploading…' : '+ Add photo'}
            <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} disabled={uploading} />
          </label>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button type="submit" disabled={submitting} className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
        {submitting ? 'Saving…' : 'Save inspection'}
      </button>
    </form>
  );
}
