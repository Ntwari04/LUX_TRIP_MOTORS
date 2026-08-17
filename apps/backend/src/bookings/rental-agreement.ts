import { Booking, Customer, Vehicle } from '@prisma/client';

function formatMoney(amount: unknown, currency: string): string {
  return `${Number(amount).toLocaleString()} ${currency}`;
}

function formatDate(date: Date): string {
  return date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

/**
 * Renders a printable HTML rental agreement. Phase 2 scope is "generate the
 * document", not e-signature — the customer signs a printed copy at pickup,
 * and an admin marks it signed via the contract-signed endpoint. This is
 * boilerplate wording, not legal advice — have it reviewed by a lawyer
 * licensed in your operating country before relying on it commercially.
 */
export function renderRentalAgreementHtml(booking: Booking, vehicle: Vehicle, customer: Customer): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Rental Agreement — ${booking.bookingRef}</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; max-width: 720px; margin: 2rem auto; color: #1a1a1a; line-height: 1.5; }
  h1 { font-size: 1.4rem; border-bottom: 2px solid #324f45; padding-bottom: 0.5rem; }
  h2 { font-size: 1.05rem; margin-top: 2rem; color: #324f45; }
  table { width: 100%; border-collapse: collapse; margin-top: 0.5rem; }
  td { padding: 0.3rem 0; vertical-align: top; }
  td:first-child { color: #555; width: 40%; }
  .signature-block { margin-top: 3rem; display: flex; justify-content: space-between; }
  .signature-line { border-top: 1px solid #333; width: 45%; padding-top: 0.5rem; text-align: center; color: #555; }
  @media print { body { margin: 0; } }
</style>
</head>
<body>
  <h1>Lux Trip Motors — Vehicle Rental Agreement</h1>
  <p>Booking reference: <strong>${booking.bookingRef}</strong></p>

  <h2>Renter details</h2>
  <table>
    <tr><td>Full name</td><td>${booking.driverFullName}</td></tr>
    <tr><td>Phone</td><td>${booking.driverPhone}</td></tr>
    <tr><td>Email</td><td>${customer.email ?? '—'}</td></tr>
  </table>
  ${
    booking.driverFullName !== customer.fullName || booking.driverPhone !== customer.phone
      ? `<h2>Booked by</h2>
  <table>
    <tr><td>Full name</td><td>${customer.fullName}</td></tr>
    <tr><td>Phone</td><td>${customer.phone}</td></tr>
  </table>`
      : ''
  }

  <h2>Vehicle</h2>
  <table>
    <tr><td>Make / Model</td><td>${vehicle.make} ${vehicle.model} (${vehicle.year})</td></tr>
    <tr><td>Plate number</td><td>${vehicle.plateNumber}</td></tr>
  </table>

  <h2>Rental period</h2>
  <table>
    <tr><td>Pickup</td><td>${formatDate(booking.startAt)} — ${booking.pickupLocation}</td></tr>
    <tr><td>Return</td><td>${formatDate(booking.endAt)} — ${booking.returnLocation}</td></tr>
  </table>

  <h2>Charges</h2>
  <table>
    <tr><td>Rental amount</td><td>${formatMoney(booking.rentalAmount, booking.currency)}</td></tr>
    <tr><td>Discount</td><td>${formatMoney(Number(booking.couponDiscountAmount) + Number(booking.longRentalDiscountAmount), booking.currency)}</td></tr>
    <tr><td>Security deposit</td><td>${formatMoney(booking.depositAmount, booking.currency)}</td></tr>
    <tr><td><strong>Total</strong></td><td><strong>${formatMoney(booking.totalAmount, booking.currency)}</strong></td></tr>
  </table>

  <h2>Terms</h2>
  <ol>
    <li>The renter must hold a valid driver's license and government-issued ID for the full rental duration.</li>
    <li>The renter is responsible for the vehicle and its condition from pickup until return, as recorded on the check-in and check-out inspection reports.</li>
    <li>The security deposit is refundable at the operator's discretion, less any deductions for damage, missing fuel, traffic fines, or cleaning beyond normal wear, incurred during the rental.</li>
    <li>Cancellations and refunds of the rental fee are governed by Lux Trip Motors' published cancellation policy in effect at the time of booking.</li>
    <li>The vehicle must not be used for any illegal purpose, sub-let, or driven outside agreed operating areas without prior written consent.</li>
  </ol>

  <div class="signature-block">
    <div class="signature-line">Renter signature &amp; date</div>
    <div class="signature-line">Lux Trip Motors representative &amp; date</div>
  </div>
</body>
</html>`;
}
