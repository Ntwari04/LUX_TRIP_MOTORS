'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Vehicle, VehicleCategory } from '@/lib/types';
import { FleetGrid } from '@/components/FleetGrid';

export default function CarsPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [categories, setCategories] = useState<VehicleCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState('');
  const [location, setLocation] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');

  useEffect(() => {
    apiFetch<VehicleCategory[]>('/vehicle-categories').then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (categoryId) params.set('categoryId', categoryId);
    if (location) params.set('location', location);
    if (startAt) params.set('startAt', new Date(startAt).toISOString());
    if (endAt) params.set('endAt', new Date(endAt).toISOString());

    setLoading(true);
    setError(null);
    apiFetch<{ items: Vehicle[] }>(`/vehicles?${params.toString()}`)
      .then((res) => setVehicles(res.items))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [categoryId, location, startAt, endAt]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900">Browse our fleet</h1>

      <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-4">
        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Category</span>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Location</span>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Kigali"
            className="w-full rounded-md border border-gray-300 px-3 py-2"
          />
        </label>

        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Pickup</span>
          <input
            type="datetime-local"
            value={startAt}
            onChange={(e) => setStartAt(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2"
          />
        </label>

        <label className="text-sm">
          <span className="mb-1 block text-gray-600">Return</span>
          <input
            type="datetime-local"
            value={endAt}
            onChange={(e) => setEndAt(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2"
          />
        </label>
      </div>

      {error && <p className="mt-6 text-sm text-red-600">{error}</p>}
      {loading ? (
        <p className="mt-10 text-gray-500">Loading cars…</p>
      ) : vehicles.length === 0 ? (
        <p className="mt-10 text-gray-500">No cars match your search.</p>
      ) : (
        <div className="mt-8">
          <FleetGrid vehicles={vehicles} />
        </div>
      )}
    </div>
  );
}
