'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Tracks how far a tall "scroll track" section has been scrolled through, as 0→1.
 *
 * The ref should point at a container taller than the viewport (e.g. `h-[400vh]`) with a
 * `sticky top-0 h-screen` child pinned inside it. Progress reaches 0 when the container's top
 * hits the viewport top, and 1 when its bottom reaches the viewport bottom — i.e. exactly the
 * span during which the sticky child is pinned.
 *
 * A single rAF-throttled, passive scroll/resize listener drives every instance's recomputation
 * (no per-frame layout thrashing, no library) — reading getBoundingClientRect() each tick rather
 * than tracking absolute scrollY, so it stays correct across resizes and content reflows.
 */
export function useScrollProgress<T extends HTMLElement>(disabled = false) {
  const ref = useRef<T | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (disabled) return;
    const node = ref.current;
    if (!node) return;

    let ticking = false;

    function recompute() {
      ticking = false;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const trackLength = rect.height - viewportHeight;
      if (trackLength <= 0) {
        setProgress(rect.top <= 0 ? 1 : 0);
        return;
      }
      const raw = -rect.top / trackLength;
      setProgress(Math.min(1, Math.max(0, raw)));
    }

    function onScrollOrResize() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(recompute);
    }

    recompute();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [disabled]);

  return { ref, progress } as const;
}
