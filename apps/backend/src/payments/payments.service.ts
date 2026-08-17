import { BadRequestException, Inject, Injectable, Logger, NotFoundException, UnauthorizedException, forwardRef } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Booking, Customer, PaymentMethod, PaymentPurpose, PaymentStatus, RefundStatus } from '@prisma/client';
import { BookingsService } from '../bookings/bookings.service';
import { generatePaymentTxRef } from '../common/utils/booking-ref';
import { NotificationsService } from '../notifications/notifications.service';
import { FraudService } from '../fraud/fraud.service';
import { PrismaService } from '../prisma/prisma.service';
import { FlutterwaveClient } from './flutterwave.client';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private prisma: PrismaService,
    private flutterwave: FlutterwaveClient,
    private config: ConfigService,
    private notifications: NotificationsService,
    private fraudService: FraudService,
    @Inject(forwardRef(() => BookingsService))
    private bookingsService: BookingsService,
  ) {}

  /**
   * Starts (or restarts, after a failed attempt) hosted checkout for a PENDING_PAYMENT booking.
   * Charges only the advance amount — the remaining rental balance plus the full security deposit
   * are collected in person at pickup, via recordRemainingBalancePayment.
   */
  async initiateCheckout(booking: Booking, customer: Customer): Promise<{ paymentLink: string }> {
    const txRef = generatePaymentTxRef(booking.bookingRef);

    await this.prisma.payment.create({
      data: {
        bookingId: booking.id,
        purpose: PaymentPurpose.ADVANCE_PAYMENT,
        method: PaymentMethod.OTHER,
        amount: booking.advanceAmount,
        currency: booking.currency,
        providerTxRef: txRef,
      },
    });

    const { link } = await this.flutterwave.initializePayment({
      txRef,
      amount: Number(booking.advanceAmount),
      currency: booking.currency,
      redirectUrl: `${this.config.get<string>('customerWebUrl')}/bookings/${booking.id}/checkout-return`,
      customer: { email: customer.email ?? undefined, phoneNumber: customer.phone, name: customer.fullName },
      title: `Lux Trip Motors — Advance payment for booking ${booking.bookingRef}`,
    });

    return { paymentLink: link };
  }

  /** Used for admin-recorded manual bookings (cash / in-person MoMo) — no Flutterwave call involved. */
  async recordManualPayment(booking: Booking): Promise<void> {
    await this.prisma.payment.create({
      data: {
        bookingId: booking.id,
        purpose: PaymentPurpose.RENTAL_CHARGE,
        method: PaymentMethod.OTHER,
        amount: booking.totalAmount,
        currency: booking.currency,
        status: 'SUCCESSFUL',
        providerTxRef: `MANUAL-${booking.bookingRef}-${booking.id}`,
      },
    });
  }

  /** Admin collecting the rest (rental balance + deposit) in cash/in-person MoMo at pickup. */
  async recordRemainingBalancePayment(booking: Booking): Promise<void> {
    await this.prisma.payment.create({
      data: {
        bookingId: booking.id,
        purpose: PaymentPurpose.REMAINING_BALANCE,
        method: PaymentMethod.OTHER,
        amount: booking.remainingBalanceAmount,
        currency: booking.currency,
        status: 'SUCCESSFUL',
        providerTxRef: `MANUAL-REMAINDER-${booking.bookingRef}-${booking.id}`,
      },
    });
  }

  /**
   * Verifies the webhook signature, then treats Flutterwave's own
   * transaction-verify endpoint (not the webhook body) as the source of
   * truth before ever confirming a booking. Idempotent: replays of the
   * same webhook for an already-resolved payment are a no-op.
   */
  async processFlutterwaveWebhook(rawBody: any, signatureHeader: string | undefined): Promise<void> {
    const expectedHash = this.config.get<string>('flutterwave.secretHash');
    if (!expectedHash || signatureHeader !== expectedHash) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    const txRef: string | undefined = rawBody?.data?.tx_ref;
    const transactionId: number | undefined = rawBody?.data?.id;

    if (!txRef || !transactionId) {
      throw new BadRequestException('Malformed webhook payload');
    }

    const payment = await this.prisma.payment.findUnique({ where: { providerTxRef: txRef } });
    if (!payment) {
      this.logger.warn(`Webhook received for unknown payment tx_ref=${txRef}`);
      return;
    }

    if (payment.status !== 'PENDING') {
      this.logger.log(`Ignoring webhook for already-resolved payment ${payment.id} (status=${payment.status})`);
      return;
    }

    const verified = await this.flutterwave.verifyTransaction(transactionId);

    const amountMatches = Number(verified.amount) >= Number(payment.amount);
    const currencyMatches = verified.currency === payment.currency;
    const isSuccessful = verified.status === 'successful' && amountMatches && currencyMatches;

    if (isSuccessful) {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'SUCCESSFUL',
          providerTransactionId: String(verified.id),
          rawWebhookPayload: rawBody,
        },
      });
      await this.bookingsService.confirmBookingAfterPayment(payment.bookingId, payment.id);
    } else {
      const failureReason = !amountMatches
        ? 'Paid amount did not match booking total'
        : !currencyMatches
          ? 'Paid currency did not match booking currency'
          : 'Provider reported payment as unsuccessful';

      await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'FAILED',
          providerTransactionId: verified.id ? String(verified.id) : null,
          rawWebhookPayload: rawBody,
          failureReason,
        },
      });

      const booking = await this.prisma.booking.findUnique({
        where: { id: payment.bookingId },
        include: { customer: true },
      });
      if (booking) {
        await this.notifications.sendPaymentFailed(booking, booking.customer, failureReason);
        await this.fraudService.checkPaymentFailureVelocity(booking.customerId, booking.id);
      }
    }
  }

  /**
   * Applies the cancellation refund policy automatically whenever a booking
   * is cancelled (by customer or admin): the deposit is always refunded in
   * full (it was never at risk since the rental never happened), and the
   * rental fee is refunded in full only if cancelled more than 24h before
   * pickup — otherwise it's forfeited. A refund failure here is logged but
   * never thrown; the caller (BookingsService) treats cancellation as
   * successful regardless, and admin can retry via the manual refund endpoint.
   */
  async processCancellationRefund(booking: Booking): Promise<void> {
    // Only the advance was ever charged online — the rest of the rental fee, the security
    // deposit, and any add-ons are collected in cash/in-person at pickup, so there's nothing
    // else to refund through Flutterwave. If those were already collected (booking was ACTIVE),
    // returning them is a manual, out-of-band matter for staff, not something this automatic
    // online refund can do.
    const payment = await this.prisma.payment.findFirst({
      where: { bookingId: booking.id, purpose: PaymentPurpose.ADVANCE_PAYMENT, status: PaymentStatus.SUCCESSFUL },
      orderBy: { createdAt: 'desc' },
    });
    if (!payment) return; // nothing was ever charged for this booking

    const alreadyRefunded = await this.sumSuccessfulRefunds(payment.id);
    const remaining = Number(payment.amount) - alreadyRefunded;
    if (remaining <= 0) return;

    const netRentalAmount = Math.max(
      0,
      Number(booking.rentalAmount) - Number(booking.couponDiscountAmount) - Number(booking.longRentalDiscountAmount),
    );
    const cancelledWithFullNotice = Date.now() < booking.startAt.getTime() - ONE_DAY_MS;
    const rentalRefund = cancelledWithFullNotice ? netRentalAmount : 0;

    // The advance (what's actually on this payment) is always <= netRentalAmount, so this
    // naturally refunds the full advance on full notice, or nothing if cancelled late.
    const refundAmount = Math.min(remaining, rentalRefund);
    if (refundAmount <= 0) return;

    await this.executeRefund(payment.id, payment.providerTransactionId, refundAmount, 'Booking cancelled', null);
  }

  /** Admin-initiated discretionary refund (e.g. goodwill, damage-cost adjustment, retrying a failed automatic refund). */
  async initiateManualRefund(paymentId: string, amount: number, reason: string, adminId: string) {
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status !== PaymentStatus.SUCCESSFUL && payment.status !== PaymentStatus.REFUNDED) {
      throw new BadRequestException('Only a successfully paid transaction can be refunded');
    }

    const alreadyRefunded = await this.sumSuccessfulRefunds(payment.id);
    const remaining = Number(payment.amount) - alreadyRefunded;
    if (amount <= 0 || amount > remaining) {
      throw new BadRequestException(`Refund amount must be between 1 and ${remaining} ${payment.currency}`);
    }

    return this.executeRefund(payment.id, payment.providerTransactionId, amount, reason, adminId);
  }

  private async sumSuccessfulRefunds(paymentId: string): Promise<number> {
    const result = await this.prisma.refund.aggregate({
      where: { paymentId, status: RefundStatus.SUCCESSFUL },
      _sum: { amount: true },
    });
    return Number(result._sum.amount ?? 0);
  }

  private async executeRefund(
    paymentId: string,
    providerTransactionId: string | null,
    amount: number,
    reason: string,
    initiatedByAdminId: string | null,
  ) {
    if (!providerTransactionId) {
      this.logger.error(`Cannot refund payment ${paymentId}: no provider transaction ID on record`);
      return this.prisma.refund.create({
        data: {
          paymentId,
          amount,
          reason,
          initiatedByAdminId,
          status: RefundStatus.FAILED,
          failureReason: 'No provider transaction ID recorded for this payment',
        },
      });
    }

    const result = await this.flutterwave.refundTransaction(providerTransactionId, amount);

    const refund = await this.prisma.refund.create({
      data: {
        paymentId,
        amount,
        reason,
        initiatedByAdminId,
        status: result.success ? RefundStatus.SUCCESSFUL : RefundStatus.FAILED,
        providerRefundReference: result.providerReference,
        failureReason: result.success ? null : result.errorMessage,
      },
    });

    if (result.success) {
      const payment = await this.prisma.payment.update({
        where: { id: paymentId },
        data: { status: PaymentStatus.REFUNDED },
        include: { booking: { include: { customer: true } } },
      });
      await this.notifications.sendRefundProcessed(payment.booking, payment.booking.customer, amount, payment.currency);
    } else {
      this.logger.warn(`Refund failed for payment ${paymentId}: ${result.errorMessage}`);
    }

    return refund;
  }
}
