import Link from 'next/link';

export const metadata = { title: 'About — Lux Trip Motors' };

export default function AboutPage() {
  return (
    <div>
      <section className="mx-auto max-w-3xl px-4 py-16 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-700">About us</p>
        <h1 className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
          Self-drive car rental, built for Rwanda
        </h1>
        <p className="mt-6 text-gray-600">
          Lux Trip Motors is a Kigali-based self-drive car rental service. We keep a real, well-maintained fleet —
          from economical daily drivers to SUVs and vans — and let you book, pay, and manage the whole trip online,
          without a phone call or a paper form.
        </p>
        <p className="mt-4 text-gray-600">
          Every car is available in real time, so what you see is what you can actually book. Reserve online with a
          small advance payment, then settle the rest — plus your fully refundable security deposit — in person
          when you pick up the car.
        </p>
        <div className="mt-8">
          <Link
            href="/cars"
            className="inline-block rounded-md bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Browse the fleet
          </Link>
        </div>
      </section>

      <section className="bg-ink-900 py-20">
        <div className="mx-auto max-w-6xl px-4">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-coral-400">What we stand for</p>
          <div className="mt-8 grid grid-cols-1 gap-10 sm:grid-cols-3">
            <Value
              index="01"
              title="Real availability"
              body="No double bookings — every car you see online is genuinely free for those dates."
            />
            <Value
              index="02"
              title="Transparent pricing"
              body="One advance payment to reserve, the rest at pickup. No hidden fees, no surprises."
            />
            <Value
              index="03"
              title="Local, responsive support"
              body="Based in Kigali, reachable by phone or email whenever you need us."
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function Value({ index, title, body }: { index: string; title: string; body: string }) {
  return (
    <div>
      <span className="text-3xl font-black text-coral-500">{index}</span>
      <h3 className="mt-3 text-lg font-bold text-white">{title}</h3>
      <p className="mt-2 text-sm text-white/60">{body}</p>
    </div>
  );
}
