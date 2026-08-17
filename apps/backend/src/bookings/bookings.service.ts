import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Booking, BookingSource, BookingStatus, DepositStatus, Prisma, VehicleStatus } from '@prisma/client';
import { AdvancePaymentService } from '../advance-payment/advance-payment.service';
import { AuthService } from '../auth/auth.service';
import { CustomersService } from '../customers/customers.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PaymentsService } from '../payments/payments.service';
import { PricingService } from '../pricing/pricing.service';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { AddOnsService } from '../add-ons/add-ons.service';
import { FraudService } from '../fraud/fraud.service';
import { PrismaService } from '../prisma/prisma.service';
import { generateBookingRef } from '../common/utils/booking-ref';
import { calculateRentalAmount } from './booking-pricing';
import { assertBookingTransition } from './booking-state-machine';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CreateGuestBookingDto } from './dto/create-guest-booking.dto';
import { CreateManualBookingDto } from './dto/create-manual-booking.dto';
import { QueryBookingsDto } from './dto/query-bookings.dto';

const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING_PAYMENT,
  BookingStatus.CONFIRMED,
  BookingStatus.ACTIVE,
];

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private prisma: PrismaService,
    private customersService: CustomersService,
    private notifications: NotificationsService,
    private config: ConfigService,
    private pricingService: PricingService,
    private loyaltyService: LoyaltyService,
    private addOnsService: AddOnsService,
    private fraudService: FraudService,
    private authService: AuthService,
    private advancePaymentService: AdvancePaymentService,
    @Inject(forwardRef(() => PaymentsService))
    private paymentsService: PaymentsService,
  ) {}

  private async createBookingInternal(
    customerId: string,
    dto: CreateBookingDto,
    source: BookingSource,
    createdByAdminId?: string,
    sourceIp?: string | null,
  ): Promise<Booking> {
    const startAt = new Date(dto.startAt);
    const endAt = new Date(dto.endAt);

    if (startAt >= endAt) {
      throw new BadRequestException('startAt must be before endAt');
    }
    if (startAt < new Date()) {
      throw new BadRequestException('startAt cannot be in the past');
    }

    const paymentDeadlineMinutes = this.config.get<number>('booking.paymentDeadlineMinutes')!;

    return this.prisma.$transaction(async (tx) => {
      // Serializes concurrent booking attempts for the same vehicle so two
      // requests can never both pass the overlap check below.
      await this.prisma.lockVehicleForBooking(tx, dto.vehicleId);

      const vehicle = await tx.vehicle.findUnique({ where: { id: dto.vehicleId } });
      if (!vehicle) throw new NotFoundException('Vehicle not found');
      if (vehicle.status !== VehicleStatus.ACTIVE) {
        throw new BadRequestException('This vehicle is not currently available for booking');
      }

      const conflict = await tx.booking.findFirst({
        where: {
          vehicleId: dto.vehicleId,
          status: { in: ACTIVE_BOOKING_STATUSES },
          startAt: { lt: endAt },
          endAt: { gt: startAt },
        },
      });
      if (conflict) {
        throw new ConflictException('This vehicle is already booked for the selected dates');
      }

      const effectiveDailyRate =
        dto.rentalType === 'DAILY'
          ? await this.pricingService.resolveEffectiveDailyRate(tx, vehicle, startAt, endAt)
          : Number(vehicle.dailyRate);

      const rentalAmount = calculateRentalAmount(dto.rentalType, startAt, endAt, {
        dailyRate: effectiveDailyRate,
        hourlyRate: vehicle.hourlyRate !== null ? Number(vehicle.hourlyRate) : null,
      });

      const longRentalDiscountAmount = await this.pricingService.calculateLongRentalDiscount(tx, rentalAmount, startAt, endAt);

      let couponId: string | null = null;
      let couponDiscountAmount = 0;
      if (dto.couponCode) {
        const redeemed = await this.pricingService.redeemCoupon(tx, dto.couponCode, rentalAmount);
        couponId = redeemed.couponId;
        couponDiscountAmount = redeemed.discountAmount;
      }

      let pointsRedemptionDiscountAmount = 0;
      if (dto.pointsRedeemed) {
        const redeemed = await this.loyaltyService.redeemPoints(tx, customerId, dto.pointsRedeemed);
        pointsRedemptionDiscountAmount = redeemed.discountAmount;
      }

      const rentalDays = Math.max(1, Math.ceil((endAt.getTime() - startAt.getTime()) / (24 * 60 * 60 * 1000)));
      const { items: addOnItems, totalAmount: addOnsAmount } = await this.addOnsService.resolveSelections(
        tx,
        dto.addOns,
        rentalDays,
      );

      const depositAmount = Number(vehicle.depositAmount);
      const netRentalAmount = Math.max(
        0,
        rentalAmount - longRentalDiscountAmount - couponDiscountAmount - pointsRedemptionDiscountAmount,
      );
      const totalAmount = netRentalAmount + depositAmount + addOnsAmount;

      // Only a percentage of the rental fee is charged online now — the rest of the rental fee,
      // the full security deposit, and any add-ons are collected in person at pickup. Snapshotted
      // at booking time so a later change to the admin-configured percentage never alters an
      // existing booking's amounts.
      const advancePercent = await this.advancePaymentService.getPercent(tx);
      const advanceAmount = Math.round(netRentalAmount * (advancePercent / 100));
      const remainingBalanceAmount = totalAmount - advanceAmount;

      const booking = await tx.booking.create({
        data: {
          bookingRef: generateBookingRef(),
          vehicleId: dto.vehicleId,
          customerId,
          source,
          createdByAdminId,
          rentalType: dto.rentalType,
          startAt,
          endAt,
          pickupLocation: dto.pickupLocation,
          returnLocation: dto.returnLocation,
          driverFullName: dto.driverFullName,
          driverPhone: dto.driverPhone,
          paymentDeadline: new Date(Date.now() + paymentDeadlineMinutes * 60_000),
          rentalAmount,
          couponId,
          couponDiscountAmount,
          longRentalDiscountAmount,
          pointsRedeemed: dto.pointsRedeemed ?? 0,
          pointsRedemptionDiscountAmount,
          addOnsAmount,
          depositAmount,
          totalAmount,
          advanceAmount,
          remainingBalanceAmount,
          currency: vehicle.currency,
        },
      });

      if (addOnItems.length > 0) {
        await tx.bookingAddOn.createMany({
          data: addOnItems.map((item) => ({ bookingId: booking.id, ...item })),
        });
      }

      const flagged = await this.fraudService.checkBookingVelocity(tx, customerId, booking.id, sourceIp ?? null);

      return { ...booking, flaggedForReview: flagged };
    });
  }

  async createBooking(customerId: string, dto: CreateBookingDto, sourceIp?: string | null): Promise<Booking> {
    return this.createBookingInternal(customerId, dto, BookingSource.CUSTOMER_ONLINE, undefined, sourceIp);
  }

  async createManualBooking(dto: CreateManualBookingDto, adminId: string): Promise<Booking> {
    const customer = await this.customersService.findOrCreateByPhone(
      dto.customerPhone,
      dto.customerFullName,
      dto.customerEmail,
    );

    const booking = await this.createBookingInternal(customer.id, dto, BookingSource.ADMIN_MANUAL, adminId);

    if (dto.markAsPaid) {
      // Staff collected everything in one go (cash/in-person MoMo) — there's no separate
      // advance/remainder split for a transaction that already happened face to face.
      await this.paymentsService.recordManualPayment(booking);
      await this.prisma.booking.update({
        where: { id: booking.id },
        data: {
          remainingBalanceCollectedAt: new Date(),
          remainingBalanceCollectedByAdminId: adminId,
          depositStatus: Number(booking.depositAmount) > 0 ? DepositStatus.HELD : DepositStatus.NONE,
        },
      });
      return this.confirmBookingAfterPayment(booking.id, null);
    }

    return booking;
  }

  /**
   * Booking flow for visitors who aren't logged in — matches/creates the customer by phone
   * (no OTP), then silently issues an access token so the rest of the site (view/pay/cancel,
   * "my bookings") works exactly as if they'd logged in.
   */
  async createGuestBooking(
    dto: CreateGuestBookingDto,
    sourceIp?: string | null,
  ): Promise<{ booking: Booking & { flaggedForReview?: boolean }; accessToken: string }> {
    const customer = await this.customersService.findOrCreateByPhone(
      dto.customerPhone,
      dto.customerFullName,
      dto.customerEmail,
    );

    const booking = await this.createBookingInternal(customer.id, dto, BookingSource.CUSTOMER_ONLINE, undefined, sourceIp);

    return { booking, accessToken: this.authService.signCustomerToken(customer.id) };
  }

  async initiateCheckout(bookingId: string, customerId: string): Promise<{ paymentLink: string }> {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId }, include: { customer: true } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.customerId !== customerId) throw new ForbiddenException('This booking does not belong to you');

    if (booking.status !== BookingStatus.PENDING_PAYMENT) {
      throw new BadRequestException(`Cannot start checkout for a booking in status ${booking.status}`);
    }
    if (booking.paymentDeadline < new Date()) {
      await this.prisma.booking.update({
        where: { id: booking.id },
        data: { status: BookingStatus.CANCELLED, cancelledAt: new Date(), cancellationNote: 'Payment window expired' },
      });
      throw new BadRequestException('This booking has expired, please make a new booking');
    }

    return this.paymentsService.initiateCheckout(booking, booking.customer);
  }

  /** Called by PaymentsService once Flutterwave has confirmed a successful charge. */
  async confirmBookingAfterPayment(bookingId: string, paymentId: string | null): Promise<Booking> {
    const booking = await this.prisma.$transaction(async (tx) => {
      const current = await tx.booking.findUnique({ where: { id: bookingId } });
      if (!current) throw new NotFoundException('Booking not found');

      if (current.status !== BookingStatus.PENDING_PAYMENT) {
        // Already confirmed by a prior (possibly retried) webhook call — idempotent no-op.
        return current;
      }

      assertBookingTransition(current.status, BookingStatus.CONFIRMED);

      // depositStatus stays NONE here — only the advance is paid at this point. It becomes HELD
      // once the remaining balance (which includes the deposit) is actually collected at pickup;
      // see collectRemainingBalance.
      return tx.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CONFIRMED },
      });
    });

    const [vehicle, customer, payment] = await Promise.all([
      this.prisma.vehicle.findUniqueOrThrow({ where: { id: booking.vehicleId } }),
      this.prisma.customer.findUniqueOrThrow({ where: { id: booking.customerId } }),
      paymentId
        ? this.prisma.payment.findUnique({ where: { id: paymentId } })
        : this.prisma.payment.findFirst({ where: { bookingId: booking.id }, orderBy: { createdAt: 'desc' } }),
    ]);

    await this.notifications.sendBookingConfirmation(booking, vehicle, customer);
    if (payment) {
      await this.notifications.sendPaymentReceipt(booking, payment, customer);
    }

    return booking;
  }

  async adminUpdateStatus(bookingId: string, status: BookingStatus, note?: string): Promise<Booking> {
    if (status === BookingStatus.CANCELLED) {
      return this.cancelBooking(bookingId, { type: 'admin' }, note ?? 'Cancelled by admin');
    }

    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');

    assertBookingTransition(booking.status, status);

    const updated = await this.prisma.booking.update({ where: { id: bookingId }, data: { status } });

    if (status === BookingStatus.COMPLETED) {
      // Loyalty points/referral bonus are a side effect, never a gate on completing the booking.
      try {
        await this.loyaltyService.awardPointsForCompletedBooking(bookingId);
      } catch (error) {
        this.logger.error(`Failed to award loyalty points for completed booking ${updated.bookingRef}`, error as Error);
      }
    }

    return updated;
  }

  async customerCancelBooking(bookingId: string, customerId: string): Promise<Booking> {
    return this.cancelBooking(bookingId, { type: 'customer', customerId }, 'Cancelled by customer');
  }

  /**
   * Shared cancellation path for both admin and customer-initiated cancellations.
   * Applies the same policy-based automatic refund regardless of who cancelled.
   */
  private async cancelBooking(
    bookingId: string,
    actor: { type: 'admin' } | { type: 'customer'; customerId: string },
    note: string,
  ): Promise<Booking> {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (actor.type === 'customer' && booking.customerId !== actor.customerId) {
      throw new ForbiddenException('This booking does not belong to you');
    }

    assertBookingTransition(booking.status, BookingStatus.CANCELLED);

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.CANCELLED, cancelledAt: new Date(), cancellationNote: note },
    });

    const customer = await this.prisma.customer.findUniqueOrThrow({ where: { id: booking.customerId } });
    await this.notifications.sendBookingCancelled(updated, customer, updated.cancellationNote);

    // A refund failure must never block the cancellation itself — admin can
    // retry via the manual refund endpoint if the automatic attempt fails.
    try {
      await this.paymentsService.processCancellationRefund(updated);
    } catch (error) {
      this.logger.error(`Automatic refund failed for cancelled booking ${updated.bookingRef}`, error as Error);
    }

    return updated;
  }

  async getAgreementData(bookingId: string, customerId?: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId }, include: { vehicle: true, customer: true } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (customerId && booking.customerId !== customerId) {
      throw new ForbiddenException('This booking does not belong to you');
    }
    return booking;
  }

  async markContractSigned(bookingId: string, adminId: string): Promise<Booking> {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { contractSigned: true, contractSignedAt: new Date(), contractSignedByAdminId: adminId },
    });
  }

  /**
   * Staff collecting the rest of the rental fee plus the security deposit in cash/in-person MoMo
   * at pickup — the online advance payment only ever covers a percentage of the rental fee.
   */
  async collectRemainingBalance(bookingId: string, adminId: string): Promise<Booking> {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('Cannot collect a balance on a cancelled booking');
    }
    if (booking.status === BookingStatus.PENDING_PAYMENT) {
      throw new BadRequestException('The advance payment has not been confirmed yet');
    }
    if (booking.remainingBalanceCollectedAt) {
      throw new BadRequestException('The remaining balance has already been collected for this booking');
    }

    if (Number(booking.remainingBalanceAmount) > 0) {
      await this.paymentsService.recordRemainingBalancePayment(booking);
    }

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        remainingBalanceCollectedAt: new Date(),
        remainingBalanceCollectedByAdminId: adminId,
        depositStatus: Number(booking.depositAmount) > 0 ? DepositStatus.HELD : DepositStatus.NONE,
      },
    });
  }

  /** Releases vehicles held by customers who never completed payment. Run on a schedule. */
  async cancelExpiredPendingBookings(): Promise<number> {
    const result = await this.prisma.booking.updateMany({
      where: { status: BookingStatus.PENDING_PAYMENT, paymentDeadline: { lt: new Date() } },
      data: { status: BookingStatus.CANCELLED, cancelledAt: new Date(), cancellationNote: 'Payment window expired' },
    });
    return result.count;
  }

  async listForCustomer(customerId: string) {
    return this.prisma.booking.findMany({
      where: { customerId },
      include: { vehicle: { include: { category: true, photos: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOneForCustomer(bookingId: string, customerId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { vehicle: { include: { category: true, photos: true } }, payments: true },
    });
    if (!booking || booking.customerId !== customerId) throw new NotFoundException('Booking not found');
    return booking;
  }

  async listForAdmin(query: QueryBookingsDto) {
    const where: Prisma.BookingWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.vehicleId ? { vehicleId: query.vehicleId } : {}),
      ...(query.from || query.to
        ? {
            startAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };

    return this.prisma.booking.findMany({
      where,
      include: { vehicle: true, customer: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOneForAdmin(bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { vehicle: true, customer: true, payments: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  /** "Pickup tomorrow" reminder for confirmed bookings starting in ~24h. Run on a schedule. */
  async sendDuePickupReminders(): Promise<number> {
    const windowStart = new Date(Date.now() + 23 * 60 * 60 * 1000);
    const windowEnd = new Date(Date.now() + 25 * 60 * 60 * 1000);

    const due = await this.prisma.booking.findMany({
      where: {
        status: BookingStatus.CONFIRMED,
        startAt: { gte: windowStart, lte: windowEnd },
        pickupReminderSentAt: null,
      },
      include: { vehicle: true, customer: true },
    });

    for (const booking of due) {
      await this.notifications.sendPickupReminder(booking, booking.vehicle, booking.customer);
      await this.prisma.booking.update({ where: { id: booking.id }, data: { pickupReminderSentAt: new Date() } });
    }
    return due.length;
  }

  /** "Return due tomorrow" reminder for active rentals ending in ~24h. Run on a schedule. */
  async sendDueReturnReminders(): Promise<number> {
    const windowStart = new Date(Date.now() + 23 * 60 * 60 * 1000);
    const windowEnd = new Date(Date.now() + 25 * 60 * 60 * 1000);

    const due = await this.prisma.booking.findMany({
      where: {
        status: BookingStatus.ACTIVE,
        endAt: { gte: windowStart, lte: windowEnd },
        returnReminderSentAt: null,
      },
      include: { vehicle: true, customer: true },
    });

    for (const booking of due) {
      await this.notifications.sendReturnReminder(booking, booking.vehicle, booking.customer);
      await this.prisma.booking.update({ where: { id: booking.id }, data: { returnReminderSentAt: new Date() } });
    }
    return due.length;
  }
}
