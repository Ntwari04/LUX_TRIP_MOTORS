import { BadRequestException } from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { LoyaltyService } from './loyalty.service';

describe('LoyaltyService.redeemPoints', () => {
  let tx: any;
  let service: LoyaltyService;

  beforeEach(() => {
    tx = {
      loyaltySettings: { upsert: jest.fn().mockResolvedValue({ pointRedemptionValue: 10 }) },
      customer: { updateMany: jest.fn() },
      loyaltyPointsLedger: { create: jest.fn() },
    };
    service = new LoyaltyService({} as any);
  });

  it('rejects redeeming zero or negative points', async () => {
    await expect(service.redeemPoints(tx, 'customer-1', 0)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.redeemPoints(tx, 'customer-1', -5)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('computes the discount from the redemption value and records a ledger entry', async () => {
    tx.customer.updateMany.mockResolvedValue({ count: 1 });

    const result = await service.redeemPoints(tx, 'customer-1', 100);

    expect(result.discountAmount).toBe(1000); // 100 points * 10 RWF/point
    expect(tx.customer.updateMany).toHaveBeenCalledWith({
      where: { id: 'customer-1', loyaltyPointsBalance: { gte: 100 } },
      data: { loyaltyPointsBalance: { decrement: 100 } },
    });
    expect(tx.loyaltyPointsLedger.create).toHaveBeenCalledWith({
      data: { customerId: 'customer-1', points: -100, reason: 'BOOKING_REDEEMED' },
    });
  });

  it('atomically guards against redeeming more points than the balance holds (no negative balance)', async () => {
    // Simulates the guarded UPDATE ... WHERE loyaltyPointsBalance >= points affecting 0 rows
    // because the customer doesn't actually have enough points (or a concurrent redemption won the race).
    tx.customer.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.redeemPoints(tx, 'customer-1', 1000)).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.loyaltyPointsLedger.create).not.toHaveBeenCalled();
  });
});

describe('LoyaltyService.awardPointsForCompletedBooking', () => {
  let prisma: any;
  let tx: any;
  let service: LoyaltyService;

  const booking = (overrides: Partial<Record<string, any>> = {}): any => ({
    id: 'booking-1',
    status: BookingStatus.COMPLETED,
    pointsEarned: 0,
    rentalAmount: 100000,
    longRentalDiscountAmount: 0,
    couponDiscountAmount: 0,
    pointsRedemptionDiscountAmount: 0,
    addOnsAmount: 0,
    customerId: 'customer-1',
    customer: { id: 'customer-1', referredByCustomerId: null },
    ...overrides,
  });

  beforeEach(() => {
    tx = {
      booking: { findUnique: jest.fn(), update: jest.fn(), count: jest.fn().mockResolvedValue(1) },
      loyaltySettings: {
        upsert: jest.fn().mockResolvedValue({ currencyPerPointEarned: 1000, referralBonusPoints: 50 }),
      },
      customer: { update: jest.fn() },
      loyaltyPointsLedger: { create: jest.fn() },
      referralReward: { create: jest.fn() },
    };
    prisma = { $transaction: jest.fn().mockImplementation((cb: any) => cb(tx)) };
    service = new LoyaltyService(prisma);
  });

  it('awards points based on the net pointable amount (rental net of discounts, plus add-ons)', async () => {
    tx.booking.findUnique.mockResolvedValue(
      booking({ rentalAmount: 150000, couponDiscountAmount: 20000, addOnsAmount: 10000 }),
    );

    await service.awardPointsForCompletedBooking('booking-1');

    // (150000 - 20000 + 10000) / 1000 = 140 points
    expect(tx.booking.update).toHaveBeenCalledWith({ where: { id: 'booking-1' }, data: { pointsEarned: 140 } });
    expect(tx.customer.update).toHaveBeenCalledWith({
      where: { id: 'customer-1' },
      data: { loyaltyPointsBalance: { increment: 140 } },
    });
  });

  it('is a no-op if points were already awarded for this booking (idempotent)', async () => {
    tx.booking.findUnique.mockResolvedValue(booking({ pointsEarned: 100 }));

    await service.awardPointsForCompletedBooking('booking-1');

    expect(tx.booking.update).not.toHaveBeenCalled();
    expect(tx.customer.update).not.toHaveBeenCalled();
  });

  it('is a no-op if the booking is not (or no longer) COMPLETED', async () => {
    tx.booking.findUnique.mockResolvedValue(booking({ status: BookingStatus.CANCELLED }));

    await service.awardPointsForCompletedBooking('booking-1');

    expect(tx.booking.update).not.toHaveBeenCalled();
  });

  it("awards the referral bonus to both parties on the referee's first completed booking", async () => {
    tx.booking.findUnique.mockResolvedValue(
      booking({ customer: { id: 'customer-1', referredByCustomerId: 'referrer-1' } }),
    );
    tx.booking.count.mockResolvedValue(1); // this is the referee's first completed booking

    await service.awardPointsForCompletedBooking('booking-1');

    expect(tx.referralReward.create).toHaveBeenCalledWith({
      data: {
        referrerCustomerId: 'referrer-1',
        refereeCustomerId: 'customer-1',
        triggeringBookingId: 'booking-1',
        pointsAwardedToReferrer: 50,
        pointsAwardedToReferee: 50,
      },
    });
    expect(tx.customer.update).toHaveBeenCalledWith({
      where: { id: 'referrer-1' },
      data: { loyaltyPointsBalance: { increment: 50 } },
    });
    expect(tx.customer.update).toHaveBeenCalledWith({
      where: { id: 'customer-1' },
      data: { loyaltyPointsBalance: { increment: 50 } },
    });
  });

  it('never awards a referral bonus beyond the first completed booking', async () => {
    tx.booking.findUnique.mockResolvedValue(
      booking({ customer: { id: 'customer-1', referredByCustomerId: 'referrer-1' } }),
    );
    tx.booking.count.mockResolvedValue(2); // this is (at least) the referee's second completed booking

    await service.awardPointsForCompletedBooking('booking-1');

    expect(tx.referralReward.create).not.toHaveBeenCalled();
  });

  it('never double-awards a referral bonus even if called twice for the same referee (unique constraint race)', async () => {
    tx.booking.findUnique.mockResolvedValue(
      booking({ customer: { id: 'customer-1', referredByCustomerId: 'referrer-1' } }),
    );
    const conflictError: any = new Error('Unique constraint failed');
    conflictError.code = 'P2002';
    tx.referralReward.create.mockRejectedValue(conflictError);

    await service.awardPointsForCompletedBooking('booking-1');

    // The bonus-specific customer.update calls for referrer/referee should never run once create() conflicts.
    expect(tx.customer.update).not.toHaveBeenCalledWith({
      where: { id: 'referrer-1' },
      data: { loyaltyPointsBalance: { increment: expect.any(Number) } },
    });
  });
});
