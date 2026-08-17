import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { PaymentsService } from './payments.service';

describe('PaymentsService.processFlutterwaveWebhook', () => {
  const SECRET_HASH = 'test-webhook-secret';

  const pendingPayment = {
    id: 'payment-1',
    bookingId: 'booking-1',
    status: 'PENDING',
    amount: 120000,
    currency: 'RWF',
    providerTxRef: 'LTM-20260810-ABC123-PAY-1',
  };

  function webhookBody(overrides: Partial<{ tx_ref: string; id: number }> = {}) {
    return { data: { tx_ref: pendingPayment.providerTxRef, id: 987654, ...overrides } };
  }

  let prisma: any;
  let flutterwave: any;
  let config: any;
  let bookingsService: any;
  let service: PaymentsService;

  let notifications: any;

  beforeEach(() => {
    prisma = {
      payment: {
        findUnique: jest.fn().mockResolvedValue(pendingPayment),
        update: jest.fn().mockResolvedValue(undefined),
      },
      booking: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };
    flutterwave = { verifyTransaction: jest.fn() };
    config = { get: jest.fn().mockReturnValue(SECRET_HASH) };
    notifications = { sendPaymentFailed: jest.fn().mockResolvedValue(undefined) };
    bookingsService = { confirmBookingAfterPayment: jest.fn().mockResolvedValue(undefined) };
    const fraudService: any = { checkPaymentFailureVelocity: jest.fn().mockResolvedValue(undefined) };

    service = new PaymentsService(prisma, flutterwave, config, notifications, fraudService, bookingsService);
  });

  it('rejects the webhook when the verif-hash header does not match the configured secret', async () => {
    await expect(service.processFlutterwaveWebhook(webhookBody(), 'wrong-hash')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(flutterwave.verifyTransaction).not.toHaveBeenCalled();
  });

  it('rejects a malformed payload missing tx_ref/id', async () => {
    await expect(service.processFlutterwaveWebhook({ data: {} }, SECRET_HASH)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('ignores webhooks for a tx_ref it has no record of', async () => {
    prisma.payment.findUnique.mockResolvedValue(null);

    await service.processFlutterwaveWebhook(webhookBody(), SECRET_HASH);

    expect(flutterwave.verifyTransaction).not.toHaveBeenCalled();
    expect(bookingsService.confirmBookingAfterPayment).not.toHaveBeenCalled();
  });

  it('is idempotent: does nothing for a payment that has already been resolved', async () => {
    prisma.payment.findUnique.mockResolvedValue({ ...pendingPayment, status: 'SUCCESSFUL' });

    await service.processFlutterwaveWebhook(webhookBody(), SECRET_HASH);

    expect(flutterwave.verifyTransaction).not.toHaveBeenCalled();
    expect(bookingsService.confirmBookingAfterPayment).not.toHaveBeenCalled();
  });

  it('never trusts the webhook body alone — always re-verifies against the provider before confirming', async () => {
    flutterwave.verifyTransaction.mockResolvedValue({
      id: 987654,
      txRef: pendingPayment.providerTxRef,
      status: 'successful',
      amount: 120000,
      currency: 'RWF',
      raw: {},
    });

    await service.processFlutterwaveWebhook(webhookBody(), SECRET_HASH);

    expect(flutterwave.verifyTransaction).toHaveBeenCalledWith(987654);
    expect(prisma.payment.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'payment-1' }, data: expect.objectContaining({ status: 'SUCCESSFUL' }) }),
    );
    expect(bookingsService.confirmBookingAfterPayment).toHaveBeenCalledWith('booking-1', 'payment-1');
  });

  it('marks the payment FAILED and does not confirm the booking when the paid amount is short', async () => {
    flutterwave.verifyTransaction.mockResolvedValue({
      id: 987654,
      txRef: pendingPayment.providerTxRef,
      status: 'successful',
      amount: 50000, // less than the 120000 owed
      currency: 'RWF',
      raw: {},
    });

    await service.processFlutterwaveWebhook(webhookBody(), SECRET_HASH);

    expect(prisma.payment.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'FAILED' }) }),
    );
    expect(bookingsService.confirmBookingAfterPayment).not.toHaveBeenCalled();
  });

  it('marks the payment FAILED and does not confirm the booking when the provider reports failure', async () => {
    flutterwave.verifyTransaction.mockResolvedValue({
      id: 987654,
      txRef: pendingPayment.providerTxRef,
      status: 'failed',
      amount: 120000,
      currency: 'RWF',
      raw: {},
    });

    await service.processFlutterwaveWebhook(webhookBody(), SECRET_HASH);

    expect(prisma.payment.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'FAILED' }) }),
    );
    expect(bookingsService.confirmBookingAfterPayment).not.toHaveBeenCalled();
  });
});
