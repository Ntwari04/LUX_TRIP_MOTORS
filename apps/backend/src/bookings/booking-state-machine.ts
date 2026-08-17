import { BookingStatus } from '@prisma/client';

export class InvalidBookingTransitionError extends Error {
  constructor(from: BookingStatus, to: BookingStatus) {
    super(`Cannot transition booking from ${from} to ${to}`);
    this.name = 'InvalidBookingTransitionError';
  }
}

/**
 * pending payment -> confirmed -> active -> completed
 *                 \-> cancelled       \-> cancelled
 *
 * COMPLETED and CANCELLED are terminal — nothing transitions out of them.
 * CONFIRMED can still be cancelled (e.g. admin-approved cancellation before
 * pickup); ACTIVE can be cancelled too (e.g. early termination), matching
 * the Phase 1 "admin handles cancellations manually" policy.
 */
const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING_PAYMENT: [BookingStatus.CONFIRMED, BookingStatus.CANCELLED],
  CONFIRMED: [BookingStatus.ACTIVE, BookingStatus.CANCELLED],
  ACTIVE: [BookingStatus.COMPLETED, BookingStatus.CANCELLED],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionBooking(from: BookingStatus, to: BookingStatus): boolean {
  if (from === to) return false;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertBookingTransition(from: BookingStatus, to: BookingStatus): void {
  if (!canTransitionBooking(from, to)) {
    throw new InvalidBookingTransitionError(from, to);
  }
}

export function isTerminalBookingStatus(status: BookingStatus): boolean {
  return ALLOWED_TRANSITIONS[status].length === 0;
}
