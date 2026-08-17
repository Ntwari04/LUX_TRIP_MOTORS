'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * True while the viewport's scroll position is at or past `startRef` but hasn't yet reached
 * `endRef` — used to fade the detail-page sticky CTA in once the pinned hero begins and out once
 * the specs section is reached, regardless of how tall the sections in between are (a plain
 * IntersectionObserver on a single marker can't express "still somewhere in this span").
 * Shares the rAF-throttled, passive-listener pattern used by useScrollProgress.
 */
export function useBetween<S extends HTMLElement, E extends HTMLElement>(disabled = false) {
  const startRef = useRef<S | null>(null);
  const endRef = useRef<E | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (disabled) return;
    let ticking = false;

    function recompute() {
      ticking = false;
      const start = startRef.current;
      const end = endRef.current;
      if (!start || !end) return;
      const pastStart = start.getBoundingClientRect().top <= 0;
      const beforeEnd = end.getBoundingClientRect().top > 0;
      setActive(pastStart && beforeEnd);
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

  return { startRef, endRef, active } as const;
}

/** True until the viewport scrolls past `endRef` — the simpler one-boundary case of useBetween,
 * for the detail page's info bar (visible for title screen + pinned hero, hidden from there on). */
export function useBefore<E extends HTMLElement>(disabled = false) {
  const endRef = useRef<E | null>(null);
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (disabled) return;
    let ticking = false;

    function recompute() {
      ticking = false;
      const end = endRef.current;
      if (!end) return;
      setActive(end.getBoundingClientRect().top > 0);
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

  return { endRef, active } as const;
}
