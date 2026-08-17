'use client';

import { useState } from 'react';
import { Vehicle } from '@/lib/types';
import { VehicleCard } from './VehicleCard';

/** Grid of VehicleCards that owns the single-select "active" state — clicking one card
 * (for touch support, mirroring the hover-zoom behavior) deactivates any other active card. */
export function FleetGrid({ vehicles }: { vehicles: Vehicle[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-6" style={{ perspective: '1400px' }}>
      {vehicles.map((vehicle, index) => (
        <VehicleCard
          key={vehicle.id}
          vehicle={vehicle}
          index={index}
          active={activeId === vehicle.id}
          onToggle={() => setActiveId((prev) => (prev === vehicle.id ? null : vehicle.id))}
        />
      ))}
    </div>
  );
}
