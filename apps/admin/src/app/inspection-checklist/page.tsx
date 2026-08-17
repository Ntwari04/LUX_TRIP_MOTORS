'use client';

import { useEffect, useState } from 'react';
import { RequireAdmin } from '@/components/RequireAdmin';
import { apiFetch } from '@/lib/api';
import { InspectionChecklistItem } from '@/lib/types';

export default function InspectionChecklistPage() {
  return (
    <RequireAdmin>
      <ChecklistContent />
    </RequireAdmin>
  );
}

function ChecklistContent() {
  const [items, setItems] = useState<InspectionChecklistItem[]>([]);
  const [label, setLabel] = useState('');

  function load() {
    apiFetch<InspectionChecklistItem[]>('/admin/inspection-checklist-items').then(setItems);
  }
  useEffect(load, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/admin/inspection-checklist-items', {
      method: 'POST',
      body: JSON.stringify({ label, sortOrder: items.length }),
    });
    setLabel('');
    load();
  }

  async function remove(id: string) {
    await apiFetch(`/admin/inspection-checklist-items/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-gray-900">Pickup / return inspection checklist</h1>
      <p className="mt-1 text-sm text-gray-500">
        These items appear on every check-in and check-out inspection. Odometer reading and fuel level are always
        captured separately.
      </p>

      <div className="mt-6 space-y-2">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between rounded-md border border-gray-200 bg-white px-4 py-2 text-sm">
            <span>{item.label}</span>
            <button onClick={() => remove(item.id)} className="text-red-600 hover:underline">Remove</button>
          </div>
        ))}
      </div>

      <form onSubmit={create} className="mt-4 flex gap-3">
        <input
          required
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g. Windshield condition"
          className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          Add item
        </button>
      </form>
    </div>
  );
}
