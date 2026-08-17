'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { VehicleCategory } from '@/lib/types';

export default function ServicesPage() {
  const [categories, setCategories] = useState<VehicleCategory[]>([]);

  useEffect(() => {
    apiFetch<VehicleCategory[]>('/vehicle-categories').then(setCategories).catch(() => {});
  }, []);

  return (
    <div>
      <section className="mx-auto max-w-3xl px-4 py-16 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-700">Services</p>
        <h1 className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">What we offer</h1>
        <p className="mt-6 text-gray-600">
          A straightforward self-drive rental service — pick a car, choose your dates, and reserve online.
        </p>
      </section>

      {categories.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-16">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-gray-500">Fleet categories</h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/cars?categoryId=${c.id}`}
                className="rounded-xl border border-gray-200 p-5 hover:border-brand-600 hover:bg-brand-50"
              >
                <span className="font-semibold text-gray-900">{c.name}</span>
                {c.description && <p className="mt-1 text-sm text-gray-500">{c.description}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="bg-gray-50 py-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 sm:grid-cols-3">
          <Service
            title="Daily or hourly rentals"
            body="Rent by the day for a trip, or by the hour for a quick errand — whichever fits."
          />
          <Service
            title="Reserve online, pay in stages"
            body="A small advance payment confirms your booking. The rest of the rental fee and your refundable
              security deposit are settled in person at pickup."
          />
          <Service
            title="Real-time availability"
            body="Every listed car is genuinely free for the dates shown — book with confidence, no phone call
              needed."
          />
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Ready to book?</h2>
        <p className="mt-2 text-gray-600">Browse the fleet and reserve a car in minutes.</p>
        <Link
          href="/cars"
          className="mt-6 inline-block rounded-md bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Browse cars
        </Link>
      </section>
    </div>
  );
}

function Service({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h3 className="font-semibold text-gray-900">{title}</h3>
      <p className="mt-2 text-sm text-gray-600">{body}</p>
    </div>
  );
}
