import Image from 'next/image';
import { Vehicle } from '@/lib/types';
import { ScrollZoomHero } from '@/components/ScrollZoomHero';

/** Scroll-scrubbed pinned hero: the image doesn't move, it scales up as you scroll through the
 * track, crossfading to a closer "detail" shot partway through. Corner labels, the model name,
 * and the price bar stay overlaid throughout. Collapses to a static fade when reduced motion is
 * on (handled by ScrollZoomHero), and to a short static panel when the vehicle has no photos at
 * all. Always uses the vehicle's own real photos — never a generic stand-in for a different car. */
export function PinnedZoomHero({ vehicle }: { vehicle: Vehicle }) {
  const wideUrl = vehicle.photos[0]?.url;
  const detailUrl = vehicle.photos[1]?.url ?? wideUrl;
  const alt = `${vehicle.make} ${vehicle.model}`;

  if (!wideUrl) {
    return (
      <section className="relative flex h-[70vh] min-h-[420px] w-full items-center justify-center overflow-hidden bg-ink-900">
        <span className="text-sm text-white/40">Photos coming soon</span>
        <Overlay vehicle={vehicle} opacity={1} />
      </section>
    );
  }

  return (
    <ScrollZoomHero
      trackHeightClassName="h-[250vh] sm:h-[350vh]"
      staticHeightClassName="h-[80vh] min-h-[480px]"
      scaleAmount={0.6}
      className="bg-ink-900"
      background={(progress) => {
        const crossfade = Math.min(1, Math.max(0, (progress - 0.5) / 0.3));
        return (
          <>
            <div className="absolute inset-0" style={{ opacity: 1 - crossfade }}>
              <Image src={wideUrl} alt={alt} fill sizes="100vw" className="object-cover" />
            </div>
            {detailUrl !== wideUrl && (
              <div className="absolute inset-0" style={{ opacity: crossfade }}>
                <Image src={detailUrl!} alt={`${alt} detail`} fill sizes="100vw" className="object-cover" />
              </div>
            )}
          </>
        );
      }}
      overlay={(progress) => (
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-ink-900/50 via-transparent to-ink-900/70" />
          <Overlay vehicle={vehicle} opacity={1 - progress * 0.4} />
        </>
      )}
    />
  );
}

function Overlay({ vehicle, opacity }: { vehicle: Vehicle; opacity: number }) {
  return (
    <div className="pointer-events-none absolute inset-0" style={{ opacity }}>
      <span className="absolute left-5 top-24 text-xs font-semibold uppercase tracking-[0.2em] text-white/80 sm:left-8 sm:top-28">
        {vehicle.category.name}
      </span>
      <span className="absolute right-5 top-24 text-xs font-semibold uppercase tracking-[0.2em] text-white/80 sm:right-8 sm:top-28">
        {vehicle.location}
      </span>
      <h2 className="absolute bottom-24 left-5 text-2xl font-bold text-white sm:left-8 sm:text-3xl">
        {vehicle.make} {vehicle.model}
      </h2>
    </div>
  );
}
