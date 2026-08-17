'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { Vehicle } from '@/lib/types';
import { BookingForm } from '@/components/BookingForm';
import { useCurrency } from '@/lib/currency-context';
import { useReducedMotion } from '@/lib/use-reduced-motion';
import { useBefore, useBetween } from '@/lib/use-between';
import { getVehicleSpec } from '@/lib/vehicle-specs';
import { featureBlocks } from '@/lib/placeholder-images';
import { TitleScreen } from '@/components/detail/TitleScreen';
import { PinnedZoomHero } from '@/components/detail/PinnedZoomHero';
import { KineticWordStack } from '@/components/detail/KineticWordStack';
import { FeatureBlock } from '@/components/detail/FeatureBlock';
import { InfoBar } from '@/components/detail/InfoBar';
import { StickyCtaPanel } from '@/components/StickyCtaPanel';

export default function CarDetailPage() {
  const params = useParams<{ id: string }>();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { currency, convertFromRwf } = useCurrency();
  const reducedMotion = useReducedMotion();

  const { endRef: wordStackStartRef, active: infoBarVisible } = useBefore<HTMLDivElement>(reducedMotion);
  const { startRef: ctaStartRef, endRef: ctaEndRef, active: stickyCtaVisible } = useBetween<HTMLDivElement, HTMLDivElement>(
    reducedMotion,
  );

  useEffect(() => {
    apiFetch<Vehicle>(`/vehicles/${params.id}`)
      .then(setVehicle)
      .catch((err) => setError(err.message));
  }, [params.id]);

  if (error) return <p className="mx-auto max-w-4xl px-4 py-10 text-red-600">{error}</p>;
  if (!vehicle) return <p className="mx-auto max-w-4xl px-4 py-10 text-gray-500">Loading…</p>;

  const spec = getVehicleSpec(vehicle.make, vehicle.model);

  function convertedEstimate(rwfAmount: number) {
    if (currency === 'RWF') return null;
    const converted = convertFromRwf(rwfAmount);
    if (converted === null) return null;
    return `≈ ${converted.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${currency}`;
  }

  return (
    <div className="-mt-20 sm:-mt-24">
      <TitleScreen vehicle={vehicle} />

      <div ref={ctaStartRef} />
      <PinnedZoomHero vehicle={vehicle} />

      <div ref={wordStackStartRef} />
      <KineticWordStack />

      <FeatureBlock
        image={featureImage(vehicle, 0)}
        headline={spec ? `Seats ${spec.seats}, ${spec.cargoLiters} L of cargo` : 'Room for everyone and everything'}
        copy={
          spec
            ? `The ${vehicle.make} ${vehicle.model} seats ${spec.seats} comfortably, with ${spec.cargoLiters} liters of trunk space — enough for a full set of luggage or a weekend of gear.`
            : `The ${vehicle.make} ${vehicle.model} is built to carry you and everything you're bringing along.`
        }
        side="left"
      />
      <FeatureBlock
        image={featureImage(vehicle, 1)}
        headline={spec ? `${spec.fuelEconomyCombinedMpg} mpg combined` : 'Efficient wherever you’re headed'}
        copy={
          spec
            ? `Rated at ${spec.fuelEconomyCombinedMpg} mpg combined, it's an easy, economical choice for long days on the road or quick trips across town.`
            : `An economical choice for long days on the road or quick trips across town.`
        }
        side="right"
      />
      <FeatureBlock
        image={featureImage(vehicle, 2)}
        headline={`Based in ${vehicle.location}`}
        copy={`A ${vehicle.category.name.toLowerCase()} pick ready for pickup in ${vehicle.location}, from ${Number(vehicle.dailyRate).toLocaleString()} ${vehicle.currency} a day.`}
        side="left"
      />

      <div ref={ctaEndRef} />
      <section id="book" className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="text-2xl font-bold text-gray-900">Specs</h2>
        <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <SpecTile label="Fuel economy" value={spec ? `${spec.fuelEconomyCombinedMpg} mpg` : '—'} />
          <SpecTile label="Seats" value={spec ? String(spec.seats) : '—'} />
          <SpecTile label="Cargo" value={spec ? `${spec.cargoLiters} L` : '—'} />
          <SpecTile label="Renter rating" value="Not yet rated" />
        </dl>

        {vehicle.description && <p className="mt-8 text-gray-700">{vehicle.description}</p>}

        <dl className="mt-8 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-gray-500">Daily rate</dt>
            <dd className="font-semibold text-gray-900">
              {Number(vehicle.dailyRate).toLocaleString()} {vehicle.currency}
            </dd>
            {convertedEstimate(Number(vehicle.dailyRate)) && (
              <dd className="text-xs text-gray-500">{convertedEstimate(Number(vehicle.dailyRate))}</dd>
            )}
          </div>
          {vehicle.hourlyRate && (
            <div>
              <dt className="text-gray-500">Hourly rate</dt>
              <dd className="font-semibold text-gray-900">
                {Number(vehicle.hourlyRate).toLocaleString()} {vehicle.currency}
              </dd>
              {convertedEstimate(Number(vehicle.hourlyRate)) && (
                <dd className="text-xs text-gray-500">{convertedEstimate(Number(vehicle.hourlyRate))}</dd>
              )}
            </div>
          )}
          <div>
            <dt className="text-gray-500">Deposit</dt>
            <dd className="font-semibold text-gray-900">
              {Number(vehicle.depositAmount).toLocaleString()} {vehicle.currency}
            </dd>
            {convertedEstimate(Number(vehicle.depositAmount)) && (
              <dd className="text-xs text-gray-500">{convertedEstimate(Number(vehicle.depositAmount))}</dd>
            )}
          </div>
        </dl>

        <div className="mt-10 max-w-md">
          <BookingForm vehicle={vehicle} />
        </div>
      </section>

      <InfoBar vehicle={vehicle} visible={infoBarVisible} />
      <StickyCtaPanel label="Like what you see?" action="Book this car" href="#book" position="right" visible={stickyCtaVisible} />
    </div>
  );
}

// Prefers the vehicle's own real photos for the feature blocks too, so nothing on this page
// implies a different car than the one being booked. Only falls back to the generic placeholder
// pool for vehicles that have no photos of their own at all.
function featureImage(vehicle: Vehicle, index: number) {
  if (vehicle.photos.length > 0) {
    const photo = vehicle.photos[index % vehicle.photos.length];
    return { src: photo.url, alt: `${vehicle.make} ${vehicle.model}` };
  }
  return featureBlocks[index % featureBlocks.length];
}

function SpecTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 text-center">
      <dt className="text-xs uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-1 text-lg font-semibold text-gray-900">{value}</dd>
    </div>
  );
}
