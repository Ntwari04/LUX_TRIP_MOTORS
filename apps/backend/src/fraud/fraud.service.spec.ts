import { PaymentStatus } from '@prisma/client';
import { FraudService } from './fraud.service';

describe('FraudService.checkBookingVelocity', () => {
  let tx: any;
  let service: FraudService;

  beforeEach(() => {
    tx = {
      fraudSettings: {
        upsert: jest
          .fn()
          .mockResolvedValue({ maxBookingAttemptsPerWindow: 5, bookingWindowMinutes: 60 }),
      },
      booking: { count: jest.fn(), update: jest.fn() },
      fraudFlag: { create: jest.fn() },
    };
    service = new FraudService({} as any);
  });

  it('does not flag when recent booking count is at or below the threshold', async () => {
    tx.booking.count.mockResolvedValue(5);

    const flagged = await service.checkBookingVelocity(tx, 'customer-1', 'booking-1', '1.2.3.4');

    expect(flagged).toBe(false);
    expect(tx.booking.update).not.toHaveBeenCalled();
    expect(tx.fraudFlag.create).not.toHaveBeenCalled();
  });

  it('flags the booking once recent count exceeds the threshold', async () => {
    tx.booking.count.mockResolvedValue(6);

    const flagged = await service.checkBookingVelocity(tx, 'customer-1', 'booking-1', '1.2.3.4');

    expect(flagged).toBe(true);
    expect(tx.booking.update).toHaveBeenCalledWith({ where: { id: 'booking-1' }, data: { flaggedForReview: true } });
    expect(tx.fraudFlag.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ customerId: 'customer-1', bookingId: 'booking-1', sourceIp: '1.2.3.4' }),
    });
  });
});

describe('FraudService.checkPaymentFailureVelocity', () => {
  let prisma: any;
  let service: FraudService;

  beforeEach(() => {
    prisma = {
      fraudSettings: {
        upsert: jest
          .fn()
          .mockResolvedValue({ maxFailedPaymentsPerWindow: 3, failedPaymentWindowMinutes: 60 }),
      },
      payment: { count: jest.fn() },
      booking: { update: jest.fn() },
      fraudFlag: { create: jest.fn() },
    };
    service = new FraudService(prisma);
  });

  it('does not flag when recent failed-payment count is at or below the threshold', async () => {
    prisma.payment.count.mockResolvedValue(3);

    await service.checkPaymentFailureVelocity('customer-1', 'booking-1');

    expect(prisma.booking.update).not.toHaveBeenCalled();
  });

  it('flags the booking once recent failed-payment count exceeds the threshold', async () => {
    prisma.payment.count.mockResolvedValue(4);

    await service.checkPaymentFailureVelocity('customer-1', 'booking-1');

    expect(prisma.booking.update).toHaveBeenCalledWith({ where: { id: 'booking-1' }, data: { flaggedForReview: true } });
    expect(prisma.payment.count).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ status: PaymentStatus.FAILED }) }),
    );
  });
});
