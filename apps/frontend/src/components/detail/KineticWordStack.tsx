'use client';

import { useReducedMotion } from '@/lib/use-reduced-motion';
import { useScrollProgress } from '@/lib/use-scroll-progress';
import { useInView } from '@/lib/use-in-view';

const WORDS = ['WORK.', 'WEEKENDS.', 'AIRPORT RUNS.', 'ROAD TRIPS.'];
const THRESHOLDS = [0.1, 0.3, 0.5, 0.7];
const COLLAPSE_START = 0.82;
const COLLAPSE_END = 0.95;

export function KineticWordStack() {
  const reducedMotion = useReducedMotion();
  const { ref, progress } = useScrollProgress<HTMLDivElement>(reducedMotion);
  const { ref: staticRef, inView } = useInView<HTMLDivElement>({ threshold: 0.3 });

  if (reducedMotion) {
    return (
      <section ref={staticRef} className={`bg-ink-900 px-6 py-24 text-white transition-opacity duration-700 ${inView ? 'opacity-100' : 'opacity-0'}`}>
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-white/60">Ready for...</p>
        <div className="mt-6 space-y-2">
          {WORDS.map((word) => (
            <p key={word} className="text-display-2 font-black">
              {word}
            </p>
          ))}
        </div>
        <p className="mt-8 text-display-2 font-black text-brand-300">Ready for anything.</p>
      </section>
    );
  }

  const collapse = Math.min(1, Math.max(0, (progress - COLLAPSE_START) / (COLLAPSE_END - COLLAPSE_START)));

  return (
    <div ref={ref} className="relative h-[300vh] sm:h-[420vh]">
      <div className="sticky top-0 flex h-screen w-full flex-col justify-center overflow-hidden bg-ink-900 px-6 sm:px-16">
        <span className="absolute left-5 top-24 text-xs font-semibold uppercase tracking-[0.3em] text-white/60 sm:left-8 sm:top-28">
          Ready for...
        </span>

        <div className="space-y-2 sm:space-y-3" style={{ opacity: 1 - collapse }}>
          {WORDS.map((word, i) => {
            const wordProgress = Math.min(1, Math.max(0, (progress - THRESHOLDS[i]) / 0.08));
            return (
              <p
                key={word}
                className="text-display-2 font-black text-white"
                style={{
                  opacity: wordProgress,
                  transform: `translateY(${(1 - wordProgress) * 24}px)`,
                }}
              >
                {word}
              </p>
            );
          })}
        </div>

        <p
          className="absolute left-6 text-display-1 font-black text-brand-300 sm:left-16"
          style={{ opacity: collapse, transform: `translateY(${(1 - collapse) * 16}px)` }}
        >
          Ready for anything.
        </p>
      </div>
    </div>
  );
}
