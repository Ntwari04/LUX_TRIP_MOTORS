import { Injectable, Logger } from '@nestjs/common';
import { PaymentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateFraudSettingsDto } from './dto/update-fraud-settings.dto';

const SETTINGS_ID = 'singleton';

@Injectable()
export class FraudService {
  private readonly logger = new Logger(FraudService.name);

  constructor(private prisma: PrismaService) {}

  async getSettings() {
    return this.prisma.fraudSettings.upsert({ where: { id: SETTINGS_ID }, create: { id: SETTINGS_ID }, update: {} });
  }

  async updateSettings(dto: UpdateFraudSettingsDto) {
    return this.prisma.fraudSettings.upsert({
      where: { id: SETTINGS_ID },
      create: { id: SETTINGS_ID, ...dto },
      update: dto,
    });
  }

  listFlags() {
    return this.prisma.fraudFlag.findMany({
      include: { customer: true, booking: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  listFlaggedBookings() {
    return this.prisma.booking.findMany({
      where: { flaggedForReview: true },
      include: { vehicle: true, customer: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async clearFlag(bookingId: string) {
    await this.prisma.booking.update({ where: { id: bookingId }, data: { flaggedForReview: false } });
  }

  /**
   * Velocity check run inside the same transaction as booking creation: if this customer has
   * made more than `maxBookingAttemptsPerWindow` bookings (of any status) in the last
   * `bookingWindowMinutes`, flag the just-created booking for admin review. Never blocks the
   * booking itself — this is informational only, consistent with the ID-verification pattern
   * from Phase 2 (flag, don't gate).
   */
  /** Returns true if the booking was flagged, so the caller can reflect that in its response without a refetch. */
  async checkBookingVelocity(
    tx: Prisma.TransactionClient,
    customerId: string,
    bookingId: string,
    sourceIp: string | null,
  ): Promise<boolean> {
    const settings = await tx.fraudSettings.upsert({ where: { id: SETTINGS_ID }, create: { id: SETTINGS_ID }, update: {} });
    const windowStart = new Date(Date.now() - settings.bookingWindowMinutes * 60_000);

    const recentCount = await tx.booking.count({ where: { customerId, createdAt: { gte: windowStart } } });
    if (recentCount <= settings.maxBookingAttemptsPerWindow) return false;

    const reason = `${recentCount} booking attempts within ${settings.bookingWindowMinutes} minutes (threshold: ${settings.maxBookingAttemptsPerWindow})`;
    await tx.booking.update({ where: { id: bookingId }, data: { flaggedForReview: true } });
    await tx.fraudFlag.create({ data: { customerId, bookingId, reason, sourceIp: sourceIp ?? undefined } });
    this.logger.warn(`Flagged booking ${bookingId} for review: ${reason}`);
    return true;
  }

  /**
   * Velocity check run after a payment is marked FAILED: if this customer has had more than
   * `maxFailedPaymentsPerWindow` failed payments in the last `failedPaymentWindowMinutes`, flag
   * the booking whose payment just failed for admin review. Not wrapped in the caller's
   * transaction since the webhook handler itself isn't transactional.
   */
  async checkPaymentFailureVelocity(customerId: string, bookingId: string): Promise<void> {
    const settings = await this.getSettings();
    const windowStart = new Date(Date.now() - settings.failedPaymentWindowMinutes * 60_000);

    const recentFailures = await this.prisma.payment.count({
      where: { status: PaymentStatus.FAILED, createdAt: { gte: windowStart }, booking: { customerId } },
    });
    if (recentFailures <= settings.maxFailedPaymentsPerWindow) return;

    const reason = `${recentFailures} failed payments within ${settings.failedPaymentWindowMinutes} minutes (threshold: ${settings.maxFailedPaymentsPerWindow})`;
    await this.prisma.booking.update({ where: { id: bookingId }, data: { flaggedForReview: true } });
    await this.prisma.fraudFlag.create({ data: { customerId, bookingId, reason } });
    this.logger.warn(`Flagged booking ${bookingId} for review: ${reason}`);
  }
}
