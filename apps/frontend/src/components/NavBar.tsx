'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useCurrency } from '@/lib/currency-context';

export function NavBar() {
  const { customer, loading, logout } = useAuth();
  const { currency, setCurrency, currencies } = useCurrency();

  return (
    <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4 sm:top-6">
      <nav className="flex w-full max-w-3xl items-center justify-between gap-2 rounded-full border border-black/5 bg-white/80 py-2 pl-5 pr-2 text-sm shadow-lg shadow-black/5 backdrop-blur-md">
        <Link href="/" className="shrink-0 font-semibold text-brand-700">
          Lux Trip Motors
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            aria-label="Display currency"
            className="hidden rounded-full border-0 bg-transparent px-2 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 sm:block"
          >
            <option value="RWF">RWF</option>
            {currencies.map((c) => (
              <option key={c.id} value={c.currencyCode}>
                {c.currencyCode}
              </option>
            ))}
          </select>

          <Link
            href="/cars"
            className="rounded-full px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 hover:text-brand-700"
          >
            Browse cars
          </Link>

          <Link
            href="/services"
            className="hidden rounded-full px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 hover:text-brand-700 lg:block"
          >
            Services
          </Link>
          <Link
            href="/about"
            className="hidden rounded-full px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 hover:text-brand-700 lg:block"
          >
            About
          </Link>
          <Link
            href="/contact"
            className="hidden rounded-full px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 hover:text-brand-700 lg:block"
          >
            Contact
          </Link>

          {!loading && customer && (
            <Link
              href="/bookings"
              className="hidden rounded-full px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 hover:text-brand-700 md:block"
            >
              My bookings
            </Link>
          )}
          {!loading && customer && (
            <Link
              href="/account"
              className="hidden rounded-full px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 hover:text-brand-700 md:block"
            >
              My account
            </Link>
          )}

          {!loading && customer && (
            <button
              onClick={logout}
              className="rounded-full px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100 hover:text-brand-700"
            >
              Log out
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
