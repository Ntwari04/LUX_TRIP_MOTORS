/**
 * Human-readable booking/transaction reference, e.g. LTM-20260802-7K3QAF.
 * Not cryptographically significant — uniqueness is enforced by the DB
 * unique constraint on bookingRef / providerTxRef, this is just a friendly ID.
 */
export function generateBookingRef(now: Date = new Date()): string {
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `LTM-${datePart}-${randomPart}`;
}

export function generatePaymentTxRef(bookingRef: string, now: Date = new Date()): string {
  return `${bookingRef}-PAY-${now.getTime()}`;
}
