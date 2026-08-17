'use client';

import Image from 'next/image';
import { useInView } from '@/lib/use-in-view';
import { useReducedMotion } from '@/lib/use-reduced-motion';

interface FeatureBlockProps {
  image: { src: string; alt: string };
  headline: string;
  copy: string;
  side?: 'left' | 'right';
}

export function FeatureBlock({ image, headline, copy, side = 'left' }: FeatureBlockProps) {
  const reducedMotion = useReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.35 });

  return (
    <section ref={ref} className="relative flex h-[85vh] min-h-[480px] w-full items-center overflow-hidden bg-ink-900">
      <Image src={image.src} alt={image.alt} fill sizes="100vw" className="object-cover" />
      <div
        className={`absolute inset-0 bg-gradient-to-r ${
          side === 'left' ? 'from-ink-900/90 via-ink-900/50 to-transparent' : 'from-transparent via-ink-900/50 to-ink-900/90'
        }`}
      />
      <div className={`relative z-10 max-w-md px-6 sm:px-16 ${side === 'right' ? 'ml-auto text-right' : ''}`}>
        <h3 className="text-display-2 font-bold text-white">
          <span className="relative inline-block">
            {headline}
            <span
              className="absolute -bottom-1 left-0 h-[3px] bg-coral-500 transition-all ease-out"
              style={{
                width: reducedMotion ? '100%' : inView ? '100%' : '0%',
                transitionDuration: reducedMotion ? '0ms' : '700ms',
              }}
            />
          </span>
        </h3>
        <p className="mt-4 text-white/80">{copy}</p>
      </div>
    </section>
  );
}
