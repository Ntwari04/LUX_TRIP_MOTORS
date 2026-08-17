import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateLoyaltySettingsDto } from './dto/update-loyalty-settings.dto';

const SETTINGS_ID = 'singleton';

@Injectable()
export class LoyaltyService {
  private readonly logger = new Logger(LoyaltyService.name);

  constructor(private prisma: PrismaService) {}

  async getSettings() {
    return this.prisma.loyaltySettings.upsert({
      where: { id: SETTINGS_ID },
      create: { id: SETTINGS_ID },
      update: {},
    });
  }

  async updateSettings(dto: UpdateLoyaltySettingsDto) {
    return this.prisma.loyaltySettings.upsert({
      where: { id: SETTINGS_ID },
      create: { id: SETTINGS_ID, ...dto },
      update: dto,
    });
  }

  async listLedgerForCustomer(customerId: string) {
    return this.prisma.loyaltyPointsLedger.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  /**
   * Validates and atomically redeems loyalty points inside the caller's booking transaction.
   * The balance decrement is guarded by `loyaltyPointsBalance >= points` in the same UPDATE,
   * mirroring the coupon-redemption concurrency guard — a customer can never redeem more
   * points than they have, even across two concurrent bookings.
   */
  async redeemPoints(
    tx: Prisma.TransactionClient,
    customerId: string,
    points: number,
  ): Promise<{ discountAmount: number }> {
    if (points <= 0) {
      throw new BadRequestException('pointsRedeemed must be greater than 0');
    }

    const settings = await tx.loyaltySettings.upsert({
      where: { id: SETTINGS_ID },
      create: { id: SETTINGS_ID },
      update: {},
    });

    const result = await tx.customer.updateMany({
      where: { id: customerId, loyaltyPointsBalance: { gte: points } },
      data: { loyaltyPointsBalance: { decrement: points } },
    });
    if (result.count === 0) {
      throw new BadRequestException('Not enough loyalty points for this redemption');
    }

    await tx.loyaltyPointsLedger.create({
      data: { customerId, points: -points, reason: 'BOOKING_REDEEMED' },
    });

    const discountAmount = Math.round(points * Number(settings.pointRedemptionValue));
    return { discountAmount };
  }

  /**
   * Called once a booking transitions to COMPLETED. Awards points on the net amount actually
   * paid (rental after all discounts, plus add-ons; deposit excluded since it isn't real
   * revenue), and — on the referee's first completed booking only — pays out the referral
   * bonus to both referrer and referee. Wrapped in its own transaction, separate from the
   * status transition itself, and expected to be called from a try/catch that never blocks
   * the booking completion on failure (same pattern as the automatic cancellation refund).
   */
  async awardPointsForCompletedBooking(bookingId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({ where: { id: bookingId }, include: { customer: true } });
      if (!booking) throw new NotFoundException('Booking not found');
      if (booking.status !== BookingStatus.COMPLETED) return;
      if (booking.pointsEarned > 0) return; // already awarded — defensive idempotency guard

      const settings = await tx.loyaltySettings.upsert({
        where: { id: SETTINGS_ID },
        create: { id: SETTINGS_ID },
        update: {},
      });

      const pointableAmount = Math.max(
        0,
        Number(booking.rentalAmount) -
          Number(booking.longRentalDiscountAmount) -
          Number(booking.couponDiscountAmount) -
          Number(booking.pointsRedemptionDiscountAmount) +
          Number(booking.addOnsAmount),
      );
      const currencyPerPoint = Number(settings.currencyPerPointEarned);
      const pointsEarned = currencyPerPoint > 0 ? Math.floor(pointableAmount / currencyPerPoint) : 0;

      if (pointsEarned > 0) {
        await tx.booking.update({ where: { id: bookingId }, data: { pointsEarned } });
        await tx.customer.update({
          where: { id: booking.customerId },
          data: { loyaltyPointsBalance: { increment: pointsEarned } },
        });
        await tx.loyaltyPointsLedger.create({
          data: { customerId: booking.customerId, bookingId, points: pointsEarned, reason: 'BOOKING_EARNED' },
        });
      }

      await this.tryAwardReferralBonus(tx, booking.customer, bookingId, settings.referralBonusPoints);
    });
  }

  private async tryAwardReferralBonus(
    tx: Prisma.TransactionClient,
    referee: { id: string; referredByCustomerId: string | null },
    triggeringBookingId: string,
    referralBonusPoints: number,
  ): Promise<void> {
    if (!referee.referredByCustomerId || referralBonusPoints <= 0) return;

    const completedBookingCount = await tx.booking.count({
      where: { customerId: referee.id, status: BookingStatus.COMPLETED },
    });
    if (completedBookingCount !== 1) return; // not the referee's first completed booking

    try {
      await tx.referralReward.create({
        data: {
          referrerCustomerId: referee.referredByCustomerId,
          refereeCustomerId: referee.id,
          triggeringBookingId,
          pointsAwardedToReferrer: referralBonusPoints,
          pointsAwardedToReferee: referralBonusPoints,
        },
      });
    } catch (error) {
      if ((error as Prisma.PrismaClientKnownRequestError).code === 'P2002') {
        // A referral reward for this referee already exists — never award twice.
        return;
      }
      throw error;
    }

    await tx.customer.update({
      where: { id: referee.referredByCustomerId },
      data: { loyaltyPointsBalance: { increment: referralBonusPoints } },
    });
    await tx.customer.update({
      where: { id: referee.id },
      data: { loyaltyPointsBalance: { increment: referralBonusPoints } },
    });
    await tx.loyaltyPointsLedger.create({
      data: { customerId: referee.referredByCustomerId, points: referralBonusPoints, reason: 'REFERRAL_BONUS_REFERRER' },
    });
    await tx.loyaltyPointsLedger.create({
      data: { customerId: referee.id, points: referralBonusPoints, reason: 'REFERRAL_BONUS_REFEREE' },
    });

    this.logger.log(`Referral bonus awarded: referrer=${referee.referredByCustomerId} referee=${referee.id}`);
  }
}
