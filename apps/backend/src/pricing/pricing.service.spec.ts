import { BadRequestException } from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { PricingService } from './pricing.service';

describe('PricingService.redeemCoupon', () => {
  let tx: any;
  let service: PricingService;

  beforeEach(() => {
    tx = {
      coupon: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue(undefined),
        updateMany: jest.fn(),
      },
    };
    service = new PricingService({} as any);
  });

  it('applies the percentage discount for a valid, unlimited-use coupon', async () => {
    tx.coupon.findUnique.mockResolvedValue({
      id: 'coupon-1',
      code: 'SAVE10',
      percentOff: 10,
      maxUses: null,
      usedCount: 5,
      expiresAt: null,
      isActive: true,
    });

    const result = await service.redeemCoupon(tx, 'save10', 100000);

    expect(result.discountAmount).toBe(10000);
    expect(tx.coupon.update).toHaveBeenCalledWith({ where: { id: 'coupon-1' }, data: { usedCount: { increment: 1 } } });
  });

  it('is case-insensitive on the coupon code', async () => {
    tx.coupon.findUnique.mockResolvedValue({
      id: 'coupon-1',
      code: 'SAVE10',
      percentOff: 10,
      maxUses: null,
      usedCount: 0,
      expiresAt: null,
      isActive: true,
    });

    await service.redeemCoupon(tx, '  save10  ', 100000);

    expect(tx.coupon.findUnique).toHaveBeenCalledWith({ where: { code: 'SAVE10' } });
  });

  it('rejects an unknown coupon code', async () => {
    tx.coupon.findUnique.mockResolvedValue(null);
    await expect(service.redeemCoupon(tx, 'NOPE', 100000)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a deactivated coupon', async () => {
    tx.coupon.findUnique.mockResolvedValue({ id: 'c', code: 'X', percentOff: 10, maxUses: null, usedCount: 0, expiresAt: null, isActive: false });
    await expect(service.redeemCoupon(tx, 'X', 100000)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an expired coupon', async () => {
    tx.coupon.findUnique.mockResolvedValue({
      id: 'c',
      code: 'X',
      percentOff: 10,
      maxUses: null,
      usedCount: 0,
      expiresAt: new Date(Date.now() - 1000),
      isActive: true,
    });
    await expect(service.redeemCoupon(tx, 'X', 100000)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('atomically guards against redeeming a coupon that just hit its max uses (no double-spend)', async () => {
    tx.coupon.findUnique.mockResolvedValue({
      id: 'coupon-1',
      code: 'LASTUSE',
      percentOff: 20,
      maxUses: 10,
      usedCount: 10,
      expiresAt: null,
      isActive: true,
    });
    // Simulates the guarded UPDATE ... WHERE usedCount < maxUses affecting 0 rows
    // because a concurrent request already consumed the last use.
    tx.coupon.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.redeemCoupon(tx, 'LASTUSE', 100000)).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.coupon.updateMany).toHaveBeenCalledWith({
      where: { id: 'coupon-1', usedCount: { lt: 10 } },
      data: { usedCount: { increment: 1 } },
    });
  });

  it('succeeds when the guarded update affects exactly one row (use available)', async () => {
    tx.coupon.findUnique.mockResolvedValue({
      id: 'coupon-1',
      code: 'ROOM',
      percentOff: 15,
      maxUses: 10,
      usedCount: 9,
      expiresAt: null,
      isActive: true,
    });
    tx.coupon.updateMany.mockResolvedValue({ count: 1 });

    const result = await service.redeemCoupon(tx, 'ROOM', 100000);
    expect(result.discountAmount).toBe(15000);
  });
});

describe('PricingService.calculateLongRentalDiscount', () => {
  let tx: any;
  let service: PricingService;

  beforeEach(() => {
    tx = { longRentalDiscountTier: { findFirst: jest.fn() } };
    service = new PricingService({} as any);
  });

  it('applies the discount for the highest tier the rental duration qualifies for', async () => {
    tx.longRentalDiscountTier.findFirst.mockResolvedValue({ minDays: 7, percentOff: 10, isActive: true });

    const start = new Date('2026-08-01T00:00:00Z');
    const end = new Date('2026-08-10T00:00:00Z'); // 9 days
    const discount = await service.calculateLongRentalDiscount(tx, 200000, start, end);

    expect(discount).toBe(20000);
    expect(tx.longRentalDiscountTier.findFirst).toHaveBeenCalledWith({
      where: { isActive: true, minDays: { lte: 9 } },
      orderBy: { minDays: 'desc' },
    });
  });

  it('returns 0 when no tier applies to a short rental', async () => {
    tx.longRentalDiscountTier.findFirst.mockResolvedValue(null);

    const start = new Date('2026-08-01T00:00:00Z');
    const end = new Date('2026-08-02T00:00:00Z'); // 1 day
    const discount = await service.calculateLongRentalDiscount(tx, 50000, start, end);

    expect(discount).toBe(0);
  });
});

describe('PricingService.resolveEffectiveDailyRate', () => {
  let tx: any;
  let service: PricingService;
  const vehicle = { id: 'vehicle-1', categoryId: 'category-1', dailyRate: 50000 };

  beforeEach(() => {
    tx = {
      pricingRule: { findFirst: jest.fn() },
      surgePricingRule: { findUnique: jest.fn().mockResolvedValue(null) },
    };
    service = new PricingService({} as any);
  });

  it('uses the seasonal rule rate when the entire booking window falls inside it', async () => {
    tx.pricingRule.findFirst.mockResolvedValue({ dailyRate: 75000 });

    const start = new Date('2026-12-20T00:00:00Z');
    const end = new Date('2026-12-27T00:00:00Z');
    const rate = await service.resolveEffectiveDailyRate(tx, vehicle as any, start, end);

    expect(rate).toBe(75000);
  });

  it('falls back to the vehicle base rate when no rule covers the full window', async () => {
    tx.pricingRule.findFirst.mockResolvedValue(null);

    const start = new Date('2026-06-01T00:00:00Z');
    const end = new Date('2026-06-05T00:00:00Z');
    const rate = await service.resolveEffectiveDailyRate(tx, vehicle as any, start, end);

    expect(rate).toBe(50000);
  });

  it('applies the surge multiplier on top of the resolved base rate when utilization crosses the threshold', async () => {
    tx.pricingRule.findFirst.mockResolvedValue(null);
    tx.surgePricingRule.findUnique.mockResolvedValue({ isActive: true, windowDays: 7, thresholdPercent: 50, surgePercent: 20 });
    jest.spyOn(service, 'calculateCategoryUtilizationPercent').mockResolvedValue(80);

    const start = new Date('2026-06-01T00:00:00Z');
    const end = new Date('2026-06-05T00:00:00Z');
    const rate = await service.resolveEffectiveDailyRate(tx, vehicle as any, start, end);

    expect(rate).toBe(60000); // 50000 * 1.2
  });

  it('does not surge when utilization is below the threshold', async () => {
    tx.pricingRule.findFirst.mockResolvedValue(null);
    tx.surgePricingRule.findUnique.mockResolvedValue({ isActive: true, windowDays: 7, thresholdPercent: 50, surgePercent: 20 });
    jest.spyOn(service, 'calculateCategoryUtilizationPercent').mockResolvedValue(30);

    const rate = await service.resolveEffectiveDailyRate(tx, vehicle as any, new Date(), new Date());
    expect(rate).toBe(50000);
  });

  it('does not surge when the category has no active surge rule', async () => {
    tx.pricingRule.findFirst.mockResolvedValue(null);
    tx.surgePricingRule.findUnique.mockResolvedValue(null);

    const rate = await service.resolveEffectiveDailyRate(tx, vehicle as any, new Date(), new Date());
    expect(rate).toBe(50000);
  });
});

describe('PricingService.calculateCategoryUtilizationPercent', () => {
  let tx: any;
  let service: PricingService;

  beforeEach(() => {
    service = new PricingService({} as any);
  });

  it('computes % of active-fleet vehicle-days already booked over the window', async () => {
    tx = {
      vehicle: { count: jest.fn().mockResolvedValue(2) }, // 2 active vehicles in the category
      booking: {
        findMany: jest.fn().mockResolvedValue([
          // Fully covers the 7-day window for one vehicle
          { startAt: new Date('2026-06-01T00:00:00Z'), endAt: new Date('2026-06-08T00:00:00Z') },
        ]),
      },
    };

    const now = new Date('2026-06-01T00:00:00Z');
    const percent = await service.calculateCategoryUtilizationPercent(tx, 'category-1', 7, now);

    // 7 booked vehicle-days out of (2 vehicles * 7 days) = 50%
    expect(percent).toBe(50);
    expect(tx.booking.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: { in: [BookingStatus.CONFIRMED, BookingStatus.ACTIVE] } }),
      }),
    );
  });

  it('returns 0 when the category has no active vehicles (avoids divide-by-zero)', async () => {
    tx = { vehicle: { count: jest.fn().mockResolvedValue(0) }, booking: { findMany: jest.fn() } };

    const percent = await service.calculateCategoryUtilizationPercent(tx, 'category-1', 7, new Date());
    expect(percent).toBe(0);
    expect(tx.booking.findMany).not.toHaveBeenCalled();
  });

  it('clips booking overlap to the window bounds rather than counting days outside it', async () => {
    tx = {
      vehicle: { count: jest.fn().mockResolvedValue(1) },
      booking: {
        // Booking starts 2 days before the window and ends 2 days after it — only the
        // 7 days inside [now, now+7d] should count, not the full 11-day span.
        findMany: jest.fn().mockResolvedValue([
          { startAt: new Date('2026-05-30T00:00:00Z'), endAt: new Date('2026-06-10T00:00:00Z') },
        ]),
      },
    };

    const now = new Date('2026-06-01T00:00:00Z');
    const percent = await service.calculateCategoryUtilizationPercent(tx, 'category-1', 7, now);

    expect(percent).toBe(100); // 7 booked-days out of 1 vehicle * 7 days
  });
});
