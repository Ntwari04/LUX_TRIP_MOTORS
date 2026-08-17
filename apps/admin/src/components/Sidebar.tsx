'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

const LINKS = [
  { href: '/', label: 'Dashboard' },
  { href: '/analytics', label: 'Analytics' },
  { href: '/vehicles', label: 'Vehicles' },
  { href: '/bookings', label: 'Bookings' },
  { href: '/bookings/manual', label: 'New manual booking' },
  { href: '/reports', label: 'Reports' },
  { href: '/inspection-checklist', label: 'Inspection checklist' },
  { href: '/currencies', label: 'Currencies' },
  { href: '/admin-users', label: 'Staff accounts', superAdminOnly: true },
  { href: '/data-deletion-requests', label: 'Data deletion requests', superAdminOnly: true },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { admin, logout } = useAuth();

  return (
    <aside className="flex w-64 flex-col border-r border-gray-200 bg-white">
      <div className="border-b border-gray-200 px-6 py-5">
        <span className="text-lg font-semibold text-brand-700">Lux Trip Motors</span>
        <p className="text-xs text-gray-500">Admin portal</p>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {LINKS.filter((link) => !link.superAdminOnly || admin?.role === 'SUPER_ADMIN').map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`block rounded-md px-3 py-2 text-sm font-medium ${
              pathname === link.href ? 'bg-brand-50 text-brand-700' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="border-t border-gray-200 p-4">
        <button
          onClick={() => {
            logout();
            router.push('/login');
          }}
          className="w-full rounded-md px-3 py-2 text-left text-sm font-medium text-gray-600 hover:bg-gray-100"
        >
          Log out
        </button>
      </div>
    </aside>
  );
}
