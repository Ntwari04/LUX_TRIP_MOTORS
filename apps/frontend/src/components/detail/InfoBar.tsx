import { Vehicle } from '@/lib/types';

interface InfoBarProps {
  vehicle: Vehicle;
  visible: boolean;
}

/** Thin fixed bottom bar — car name/type on the left, live availability/price on the right.
 * Shared by the title screen and the pinned zoom hero so it reads as one persistent element. */
export function InfoBar({ vehicle, visible }: InfoBarProps) {
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t border-white/10 bg-ink-900/90 px-4 py-3 text-white backdrop-blur-md transition-opacity duration-500 sm:px-8 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <span className="text-sm font-medium">
        {vehicle.make} {vehicle.model} <span className="text-white/50">· {vehicle.category.name}</span>
      </span>
      <span className="text-sm font-medium">
        {vehicle.status === 'ACTIVE' ? (
          <span className="text-brand-300">Available now</span>
        ) : (
          <span className="text-white/60">{vehicle.status}</span>
        )}
        <span className="text-white/50"> · </span>
        {Number(vehicle.dailyRate).toLocaleString()} {vehicle.currency}/day
      </span>
    </div>
  );
}
