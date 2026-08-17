'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Vehicle, VehicleCategory } from '@/lib/types';
import { FleetGrid } from '@/components/FleetGrid';
import { StickyCtaPanel } from '@/components/StickyCtaPanel';
import { ScrollZoomHero } from '@/components/ScrollZoomHero';
import { heroImage } from '@/lib/placeholder-images';

export default function HomePage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [categories, setCategories] = useState<VehicleCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<VehicleCategory[]>('/vehicle-categories').then(setCategories).catch(() => {});
    apiFetch<{ items: Vehicle[] }>('/vehicles')
      .then((res) => setVehicles(res.items))
      .catch(() => setVehicles([]))
      .finally(() => setLoading(false));
  }, []);

  const suvCategory = categories.find((c) => c.name === 'SUV');
  const economyCategory = categories.find((c) => c.name === 'Economy');

  return (
    <div>
      {/* Cancels the layout's top padding (reserved for the fixed nav on ordinary pages) so the
          hero photo fills the viewport from y=0, with the nav floating transparently on top. */}
      <div className="-mt-20 sm:-mt-24">
        <ScrollZoomHero
          trackHeightClassName="h-[130vh] sm:h-[150vh]"
          staticHeightClassName="h-screen min-h-[640px]"
          scaleAmount={0.15}
          className="flex items-center justify-center"
          background={() => (
            <Image src={heroImage.src} alt={heroImage.alt} fill priority sizes="100vw" className="object-cover" />
          )}
          overlay={(progress) => {
            const contentOpacity = Math.max(0, 1 - progress * 1.4);
            return (
              <>
                <div className="absolute inset-0 bg-gradient-to-b from-ink-900/60 via-ink-900/30 to-ink-900/80" />

                <span
                  className="absolute left-5 top-24 text-xs font-semibold uppercase tracking-[0.2em] text-white/80 sm:left-8 sm:top-28"
                  style={{ opacity: contentOpacity }}
                >
                  Locally booked
                </span>
                <span
                  className="absolute right-5 top-24 text-xs font-semibold uppercase tracking-[0.2em] text-white/80 sm:right-8 sm:top-28"
                  style={{ opacity: contentOpacity }}
                >
                  Est. 2026
                </span>

                <div
                  className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 text-center"
                  style={{ opacity: contentOpacity }}
                >
                  <h1 className="text-display-1 font-bold text-white">Rent a car in Rwanda, on your terms</h1>
                  <p className="mt-4 max-w-xl text-balance text-white/80">
                    Browse our fleet, pick your dates, and pay instantly with MTN Mobile Money or your card.
                  </p>
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                    <Link
                      href={suvCategory ? `/cars?categoryId=${suvCategory.id}` : '/cars'}
                      className="rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
                    >
                      Browse SUVs
                    </Link>
                    <Link
                      href={economyCategory ? `/cars?categoryId=${economyCategory.id}` : '/cars'}
                      className="rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
                    >
                      Browse sedans
                    </Link>
                  </div>
                </div>

                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-scroll-cue text-white/70">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 4v14m0 0l-6-6m6 6l6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </>
            );
          }}
        />
      </div>

      <StickyCtaPanel label="Ready when you are." action="Search availability" href="/cars" position="right" />

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-bold text-gray-900">Our fleet</h2>
        <p className="mt-1 text-gray-500">Real-time availability across Kigali — book by the hour or the day.</p>

        {loading ? (
          <p className="mt-10 text-gray-500">Loading fleet…</p>
        ) : vehicles.length === 0 ? (
          <p className="mt-10 text-gray-500">No cars available right now — check back soon.</p>
        ) : (
          <div className="mt-8">
            <FleetGrid vehicles={vehicles} />
          </div>
        )}
      </section>

      <section className="bg-ink-900 py-20">
        <div className="mx-auto max-w-6xl px-4">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-coral-400">Why Lux Trip Motors</p>
          <div className="mt-8 grid grid-cols-1 gap-10 sm:grid-cols-3">
            <Feature
              index="01"
              title="Instant booking"
              body="Real-time availability — no double-booked cars, ever."
            />
            <Feature
              index="02"
              title="MoMo & card payments"
              body="Pay securely by MTN Mobile Money or Visa/Mastercard."
            />
            <Feature
              index="03"
              title="Hourly or daily"
              body="Rent by the hour for a quick trip, or by the day for longer stays."
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function Feature({ index, title, body }: { index: string; title: string; body: string }) {
  return (
    <div>
      <span className="text-3xl font-black text-coral-500">{index}</span>
      <h3 className="mt-3 text-lg font-bold text-white">{title}</h3>
      <p className="mt-2 text-sm text-white/60">{body}</p>
    </div>
  );
}
