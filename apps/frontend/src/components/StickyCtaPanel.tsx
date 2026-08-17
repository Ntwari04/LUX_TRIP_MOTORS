import Link from 'next/link';

interface StickyCtaPanelProps {
  label: string;
  action: string;
  href: string;
  position?: 'left' | 'right';
  visible?: boolean;
}

/**
 * The recurring stacked-pill CTA motif: a muted label pill sitting above a solid coral action
 * pill, fixed in a bottom corner. Used on the homepage hero (always visible) and reused as-is on
 * the car detail page (faded in/out by the caller based on scroll position).
 */
export function StickyCtaPanel({ label, action, href, position = 'right', visible = true }: StickyCtaPanelProps) {
  return (
    <div
      className={`fixed bottom-6 z-40 flex flex-col items-stretch gap-2 transition-all duration-500 ease-out sm:bottom-8 ${
        position === 'right' ? 'right-4 sm:right-8' : 'left-4 sm:left-8'
      } ${visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`}
    >
      <span className="rounded-full bg-ink-900/70 px-4 py-1.5 text-center text-xs font-medium text-ink-100 backdrop-blur-md">
        {label}
      </span>
      <Link
        href={href}
        className="rounded-full bg-coral-500 px-5 py-3 text-center text-sm font-semibold text-white shadow-lg shadow-coral-700/30 transition hover:bg-coral-600"
      >
        {action}
      </Link>
    </div>
  );
}
