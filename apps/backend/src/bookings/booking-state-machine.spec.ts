import { BookingStatus } from '@prisma/client';
import { assertBookingTransition, canTransitionBooking, InvalidBookingTransitionError, isTerminalBookingStatus } from './booking-state-machine';

describe('booking state machine', () => {
  it('allows the full happy path: pending payment -> confirmed -> active -> completed', () => {
    expect(canTransitionBooking(BookingStatus.PENDING_PAYMENT, BookingStatus.CONFIRMED)).toBe(true);
    expect(canTransitionBooking(BookingStatus.CONFIRMED, BookingStatus.ACTIVE)).toBe(true);
    expect(canTransitionBooking(BookingStatus.ACTIVE, BookingStatus.COMPLETED)).toBe(true);
  });

  it('allows cancellation from pending payment, confirmed, and active', () => {
    expect(canTransitionBooking(BookingStatus.PENDING_PAYMENT, BookingStatus.CANCELLED)).toBe(true);
    expect(canTransitionBooking(BookingStatus.CONFIRMED, BookingStatus.CANCELLED)).toBe(true);
    expect(canTransitionBooking(BookingStatus.ACTIVE, BookingStatus.CANCELLED)).toBe(true);
  });

  it('rejects skipping states, e.g. pending payment straight to active', () => {
    expect(canTransitionBooking(BookingStatus.PENDING_PAYMENT, BookingStatus.ACTIVE)).toBe(false);
    expect(canTransitionBooking(BookingStatus.PENDING_PAYMENT, BookingStatus.COMPLETED)).toBe(false);
  });

  it('rejects any transition out of terminal states', () => {
    for (const target of Object.values(BookingStatus)) {
      expect(canTransitionBooking(BookingStatus.COMPLETED, target)).toBe(false);
      expect(canTransitionBooking(BookingStatus.CANCELLED, target)).toBe(false);
    }
    expect(isTerminalBookingStatus(BookingStatus.COMPLETED)).toBe(true);
    expect(isTerminalBookingStatus(BookingStatus.CANCELLED)).toBe(true);
    expect(isTerminalBookingStatus(BookingStatus.PENDING_PAYMENT)).toBe(false);
  });

  it('rejects a transition to the same status (no-op is not a valid transition)', () => {
    expect(canTransitionBooking(BookingStatus.CONFIRMED, BookingStatus.CONFIRMED)).toBe(false);
  });

  it('assertBookingTransition throws InvalidBookingTransitionError for an illegal move', () => {
    expect(() => assertBookingTransition(BookingStatus.COMPLETED, BookingStatus.ACTIVE)).toThrow(
      InvalidBookingTransitionError,
    );
  });

  it('assertBookingTransition does not throw for a legal move', () => {
    expect(() => assertBookingTransition(BookingStatus.CONFIRMED, BookingStatus.ACTIVE)).not.toThrow();
  });
});
