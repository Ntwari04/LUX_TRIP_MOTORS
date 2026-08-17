import Link from 'next/link';

export const metadata = { title: 'Contact — Lux Trip Motors' };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:py-20">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-700">Contact</p>
      <h1 className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">Get in touch</h1>
      <p className="mt-6 text-gray-600">
        Questions about a booking, a car, or anything else — reach out and we&apos;ll help.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <ContactCard label="Phone" value="+250 700 000 000" href="tel:+250700000000" />
        <ContactCard label="Email" value="hello@luxtripmotors.example" href="mailto:hello@luxtripmotors.example" />
        <ContactCard label="Location" value="Kigali, Rwanda" />
      </div>

      <div className="mt-10 rounded-xl border border-gray-200 bg-gray-50 p-6 text-sm text-gray-600">
        Already have a booking? Sign in and check <Link href="/bookings" className="font-medium text-brand-700 underline">My bookings</Link> for its status, or view your rental agreement from there.
      </div>
    </div>
  );
}

function ContactCard({ label, value, href }: { label: string; value: string; href?: string }) {
  const content = (
    <>
      <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">{label}</span>
      <p className="mt-2 font-medium text-gray-900">{value}</p>
    </>
  );

  if (href) {
    return (
      <a href={href} className="block rounded-xl border border-gray-200 p-5 hover:border-brand-600 hover:bg-brand-50">
        {content}
      </a>
    );
  }

  return <div className="rounded-xl border border-gray-200 p-5">{content}</div>;
}
