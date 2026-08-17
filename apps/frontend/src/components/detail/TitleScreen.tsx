import { Vehicle } from '@/lib/types';

export function TitleScreen({ vehicle }: { vehicle: Vehicle }) {
  return (
    <section className="relative flex h-screen min-h-[560px] w-full items-center justify-center overflow-hidden bg-ink-900">
      <h1
        aria-hidden
        className="select-none whitespace-nowrap text-wordmark font-black uppercase text-white/[0.06]"
      >
        {vehicle.model}
      </h1>
      <p className="absolute text-sm font-semibold uppercase tracking-[0.3em] text-white/70">
        {vehicle.make} {vehicle.model} · {vehicle.year}
      </p>
    </section>
  );
}
