'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Vehicle } from '@/lib/types';
import { useCurrency } from '@/lib/currency-context';
import { useInView } from '@/lib/use-in-view';
import { useReducedMotion } from '@/lib/use-reduced-motion';

interface VehicleCardProps {
  vehicle: Vehicle;
  index: number;
  active: boolean;
  onToggle: () => void;
}

export function VehicleCard({ vehicle, index, active, onToggle }: VehicleCardProps) {
  const { currency, convertFromRwf } = useCurrency();
  const converted = currency !== 'RWF' ? convertFromRwf(Number(vehicle.dailyRate)) : null;
  const reducedMotion = useReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.2 });
  const [hovered, setHovered] = useState(false);

  const zoomed = active || hovered;
  const breathing = inView && !zoomed && !reducedMotion;

  const photo = vehicle.photos[0]?.url;
  const photoAlt = `${vehicle.make} ${vehicle.model}`;

  return (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      aria-pressed={active}
      onClick={onToggle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle();
        }
      }}
      style={!reducedMotion && inView ? { animationDelay: `${index * 0.12}s` } : undefined}
      className={`cursor-pointer overflow-hidden rounded-2xl border border-gray-200 bg-white transition-all duration-300 ${
        reducedMotion ? (inView ? 'opacity-100' : 'opacity-0') : inView ? 'animate-flip-in' : 'opacity-0'
      } ${zoomed ? '-translate-y-2 shadow-xl' : 'shadow-sm'}`}
    >
      <div className="relative flex h-48 w-full items-center justify-center overflow-hidden bg-gray-100">
        {photo ? (
          <Image
            src={photo}
            alt={photoAlt}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className={`object-cover transition-transform duration-700 ease-out ${zoomed ? 'scale-125' : 'scale-100'} ${
              breathing ? 'animate-breathe' : ''
            }`}
          />
        ) : (
          <span className="text-sm text-gray-400">No photo yet</span>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">
            {vehicle.make} {vehicle.model}
          </h3>
          <span className="rounded-full bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700">
            {vehicle.category.name}
          </span>
        </div>
        <p className="mt-1 text-sm text-gray-500">
          {vehicle.year} · {vehicle.location}
        </p>
        <p className="mt-3 font-semibold text-brand-700">
          {Number(vehicle.dailyRate).toLocaleString()} {vehicle.currency}
          <span className="font-normal text-gray-500"> / day</span>
        </p>
        {converted !== null && (
          <p className="mt-0.5 text-xs text-gray-500">
            ≈ {converted.toLocaleString(undefined, { maximumFractionDigits: 2 })} {currency} / day
          </p>
        )}
        <Link
          href={`/cars/${vehicle.id}`}
          onClick={(e) => e.stopPropagation()}
          className="mt-3 inline-block text-sm font-semibold text-brand-700 underline-offset-2 hover:underline active:underline"
        >
          Book now
        </Link>
      </div>
    </div>
  );
}
