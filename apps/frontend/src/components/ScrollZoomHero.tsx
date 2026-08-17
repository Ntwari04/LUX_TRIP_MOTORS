'use client';

import { ReactNode } from 'react';
import { useReducedMotion } from '@/lib/use-reduced-motion';
import { useScrollProgress } from '@/lib/use-scroll-progress';

interface ScrollZoomHeroProps {
  /** Height classes for the tall scroll track, e.g. `'h-[250vh] sm:h-[350vh]'`. */
  trackHeightClassName: string;
  /** Height classes for the reduced-motion static fallback, e.g. `'h-[80vh] min-h-[480px]'`. */
  staticHeightClassName: string;
  /** How much the background scales by at full scroll progress (final scale is `1 + scaleAmount`). */
  scaleAmount?: number;
  /** Extra classes for the pinned/static container itself (background color, flex centering, etc). */
  className?: string;
  /** The image layer(s) to scale — wrapped in the scaling div. Receives scroll progress (0 in the
   * reduced-motion fallback) so callers needing a crossfade can compute it from the same value. */
  background: (progress: number) => ReactNode;
  /** Unscaled content on top of the background — labels, headlines, CTAs. Receives scroll progress
   * (0 in the reduced-motion fallback, so opacity-from-progress math resolves to "fully visible"). */
  overlay?: (progress: number) => ReactNode;
}

/**
 * Shared scroll-scrubbed "pin and zoom" mechanic: a tall scroll track with a sticky full-screen
 * child whose background scales up as the visitor scrolls through it. Both the homepage hero and
 * the car detail page's PinnedZoomHero call this instead of duplicating the
 * useScrollProgress/useReducedMotion wiring.
 */
export function ScrollZoomHero({
  trackHeightClassName,
  staticHeightClassName,
  scaleAmount = 0.6,
  className = '',
  background,
  overlay,
}: ScrollZoomHeroProps) {
  const reducedMotion = useReducedMotion();
  const { ref, progress } = useScrollProgress<HTMLDivElement>(reducedMotion);

  if (reducedMotion) {
    return (
      <section className={`relative w-full overflow-hidden ${staticHeightClassName} ${className}`}>
        {background(0)}
        {overlay?.(0)}
      </section>
    );
  }

  const scale = 1 + progress * scaleAmount;

  return (
    <div ref={ref} className={`relative ${trackHeightClassName}`}>
      <div className={`sticky top-0 h-screen w-full overflow-hidden ${className}`}>
        <div className="absolute inset-0" style={{ transform: `scale(${scale})` }}>
          {background(progress)}
        </div>
        {overlay?.(progress)}
      </div>
    </div>
  );
}
