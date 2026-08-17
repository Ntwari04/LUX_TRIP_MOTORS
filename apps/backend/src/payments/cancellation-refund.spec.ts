import { PaymentsService } from './payments.service';

describe('PaymentsService.processCancellationRefund', () => {
  const HOUR_MS = 60 * 60 * 1000;

  // Only the advance payment is ever charged online — the rest of the rental fee and the
  // security deposit are collected in person at pickup, so there's nothing else to refund
  // through Flutterwave.
  const successfulPayment = {
    id: 'payment-1',
    bookingId: 'booking-1',
    status: 'SUCCESSFUL',
    amount: 30000,
    currency: 'RWF',
    providerTransactionId: 'flw-txn-1',
  };

  function booking(overrides: Partial<any> = {}): any {
    return {
      id: 'booking-1',
      bookingRef: 'LTM-20260810-ABC123',
      rentalAmount: 100000,
      couponDiscountAmount: 0,
      longRentalDiscountAmount: 0,
      depositAmount: 20000,
      advanceAmount: 30000,
      remainingBalanceAmount: 90000,
      currency: 'RWF',
      startAt: new Date(Date.now() + 48 * HOUR_MS),
      ...overrides,
    };
  }

  let prisma: any;
  let flutterwave: any;
  let notifications: any;
  let service: PaymentsService;

  beforeEach(() => {
    prisma = {
      payment: {
        findFirst: jest.fn().mockResolvedValue(successfulPayment),
        update: jest.fn().mockImplementation(({ data }: any) =>
          Promise.resolve({ ...successfulPayment, ...data, booking: booking(), currency: 'RWF' }),
        ),
      },
      refund: {
        aggregate: jest.fn().mockResolvedValue({ _sum: { amount: null } }),
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'refund-1', ...data })),
      },
      booking: {
        update: jest.fn().mockResolvedValue(undefined),
      },
    };
    flutterwave = { refundTransaction: jest.fn() };
    notifications = { sendRefundProcessed: jest.fn().mockResolvedValue(undefined) };

    service = new PaymentsService(prisma, flutterwave, {} as any, notifications, {} as any, {} as any);
  });

  it('does nothing when the booking was never successfully paid', async () => {
    prisma.payment.findFirst.mockResolvedValue(null);

    await service.processCancellationRefund(booking());

    expect(flutterwave.refundTransaction).not.toHaveBeenCalled();
  });

  it('refunds the full advance payment when cancelled more than 24h before pickup', async () => {
    flutterwave.refundTransaction.mockResolvedValue({ success: true, providerReference: 'flw-refund-1', raw: {} });

    await service.processCancellationRefund(booking({ startAt: new Date(Date.now() + 48 * HOUR_MS) }));

    // The advance (30000) is fully refunded — the remaining balance and deposit were never
    // charged online, so there's nothing else for this function to refund.
    expect(flutterwave.refundTransaction).toHaveBeenCalledWith('flw-txn-1', 30000);
    expect(prisma.refund.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'SUCCESSFUL', amount: 30000 }) }),
    );
  });

  it('forfeits the advance entirely when cancelled inside 24h of pickup', async () => {
    await service.processCancellationRefund(booking({ startAt: new Date(Date.now() + 2 * HOUR_MS) }));

    expect(flutterwave.refundTransaction).not.toHaveBeenCalled();
  });

  it('never refunds more than what remains unrefunded on the payment', async () => {
    prisma.refund.aggregate.mockResolvedValue({ _sum: { amount: 30000 } }); // already fully refunded previously

    await service.processCancellationRefund(booking());

    expect(flutterwave.refundTransaction).not.toHaveBeenCalled();
  });

  it('records a FAILED refund and does not throw when the Flutterwave refund call is declined', async () => {
    flutterwave.refundTransaction.mockResolvedValue({ success: false, errorMessage: 'MoMo refunds unsupported', raw: {} });

    await expect(service.processCancellationRefund(booking())).resolves.toBeUndefined();

    expect(prisma.refund.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'FAILED' }) }),
    );
    expect(notifications.sendRefundProcessed).not.toHaveBeenCalled();
  });
});
