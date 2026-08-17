import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-ink-900 text-white/70">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-14 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <span className="text-lg font-semibold text-white">Lux Trip Motors</span>
          <p className="mt-3 max-w-sm text-sm text-white/60">
            Self-drive car rentals across Rwanda — browse the fleet, book online, and pay instantly with MTN Mobile
            Money or your card.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/40">Explore</p>
          <nav className="mt-4 flex flex-col gap-2 text-sm">
            <Link href="/cars" className="hover:text-white">
              Browse cars
            </Link>
            <Link href="/services" className="hover:text-white">
              Services
            </Link>
            <Link href="/about" className="hover:text-white">
              About
            </Link>
            <Link href="/contact" className="hover:text-white">
              Contact
            </Link>
            <Link href="/bookings" className="hover:text-white">
              My bookings
            </Link>
            <Link href="/account" className="hover:text-white">
              My account
            </Link>
          </nav>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/40">Contact</p>
          <div className="mt-4 flex flex-col gap-2 text-sm">
            <a href="tel:+250700000000" className="hover:text-white">
              +250 700 000 000
            </a>
            <a href="mailto:hello@luxtripmotors.example" className="hover:text-white">
              hello@luxtripmotors.example
            </a>
            <p className="text-white/60">Kigali, Rwanda</p>
          </div>
          <div className="mt-4 flex gap-4 text-sm">
            <a href="#" aria-label="Instagram" className="hover:text-white">
              Instagram
            </a>
            <a href="#" aria-label="X (Twitter)" className="hover:text-white">
              X
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-white/40 sm:flex-row">
          <span>© {new Date().getFullYear()} Lux Trip Motors. All rights reserved.</span>
          <div className="flex gap-4">
            <a href="#" className="hover:text-white/70">
              Terms
            </a>
            <a href="#" className="hover:text-white/70">
              Privacy
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
