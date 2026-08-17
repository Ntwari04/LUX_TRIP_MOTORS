import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import { CurrencyProvider } from '@/lib/currency-context';
import { NavBar } from '@/components/NavBar';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Lux Trip Motors — Car Rentals',
  description: 'Book a car online with MTN Mobile Money or card payment.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <CurrencyProvider>
            <div className="flex min-h-screen flex-col">
              <NavBar />
              <main className="flex-1 pt-20 sm:pt-24">{children}</main>
              <Footer />
            </div>
          </CurrencyProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
