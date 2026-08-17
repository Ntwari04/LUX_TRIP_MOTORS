import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, Prisma, Vehicle, VehicleStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { CreateLongRentalTierDto } from './dto/create-long-rental-tier.dto';
import { CreatePricingRuleDto } from './dto/create-pricing-rule.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';
import { UpsertSurgePricingRuleDto } from './dto/upsert-surge-pricing-rule.dto';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class PricingService {
  constructor(private prisma: PrismaService) {}

  // ---------- Seasonal pricing rules (admin CRUD) ----------

  listPricingRules() {
    return this.prisma.pricingRule.findMany({ orderBy: { startDate: 'asc' } });
  }

  createPricingRule(dto: CreatePricingRuleDto) {
    if (!dto.vehicleId && !dto.categoryId) {
      throw new BadRequestException('A pricing rule must target either a vehicleId or a categoryId');
    }
    if (dto.vehicleId && dto.categoryId) {
      throw new BadRequestException('A pricing rule can target a vehicle or a category, not both');
    }
    if (new Date(dto.startDate) >= new Date(dto.endDate)) {
      throw new BadRequestException('startDate must be before endDate');
    }
    return this.prisma.pricingRule.create({
      data: {
        vehicleId: dto.vehicleId,
        categoryId: dto.categoryId,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        dailyRate: dto.dailyRate,
      },
    });
  }

  async deletePricingRule(id: string) {
    const rule = await this.prisma.pricingRule.findUnique({ where: { id } });
    if (!rule) throw new NotFoundException('Pricing rule not found');
    await this.prisma.pricingRule.delete({ where: { id } });
  }

  /**
   * A seasonal rule only applies when the ENTIRE requested rental window falls
   * within its date range — no proration across multiple overlapping rules.
   * Falls back to the vehicle's own daily rate if no rule fully covers the range.
   * The resolved rate (seasonal or base) is then multiplied by the category's
   * occupancy-based surge, if one is currently triggered.
   */
  async resolveEffectiveDailyRate(
    tx: Prisma.TransactionClient,
    vehicle: Pick<Vehicle, 'id' | 'categoryId' | 'dailyRate'>,
    startAt: Date,
    endAt: Date,
  ): Promise<number> {
    const rule = await tx.pricingRule.findFirst({
      where: {
        OR: [{ vehicleId: vehicle.id }, { categoryId: vehicle.categoryId }],
        startDate: { lte: startAt },
        endDate: { gte: endAt },
      },
      orderBy: { vehicleId: 'desc' }, // prefer a vehicle-specific rule over a category-wide one
    });
    const baseRate = rule ? Number(rule.dailyRate) : Number(vehicle.dailyRate);
    const surgeMultiplier = await this.resolveSurgeMultiplier(tx, vehicle.categoryId);
    return baseRate * surgeMultiplier;
  }

  // ---------- Occupancy-based surge pricing (admin CRUD, one rule per category) ----------

  listSurgePricingRules() {
    return this.prisma.surgePricingRule.findMany({ include: { category: true }, orderBy: { createdAt: 'asc' } });
  }

  upsertSurgePricingRule(dto: UpsertSurgePricingRuleDto) {
    return this.prisma.surgePricingRule.upsert({
      where: { categoryId: dto.categoryId },
      create: {
        categoryId: dto.categoryId,
        thresholdPercent: dto.thresholdPercent,
        surgePercent: dto.surgePercent,
        windowDays: dto.windowDays ?? 7,
        isActive: dto.isActive ?? true,
      },
      update: {
        thresholdPercent: dto.thresholdPercent,
        surgePercent: dto.surgePercent,
        ...(dto.windowDays !== undefined ? { windowDays: dto.windowDays } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  async deleteSurgePricingRule(id: string) {
    const rule = await this.prisma.surgePricingRule.findUnique({ where: { id } });
    if (!rule) throw new NotFoundException('Surge pricing rule not found');
    await this.prisma.surgePricingRule.delete({ where: { id } });
  }

  /**
   * Utilization is measured over the next `windowDays` days starting now — how much of the
   * category's fleet capacity is already booked in the near term. If that utilization crosses
   * thresholdPercent, a new booking's daily rate is surcharged by surgePercent. No proration:
   * it's either the surge multiplier or 1, based on the single active rule for the category.
   */
  async resolveSurgeMultiplier(tx: Prisma.TransactionClient, categoryId: string, now: Date = new Date()): Promise<number> {
    const rule = await tx.surgePricingRule.findUnique({ where: { categoryId } });
    if (!rule || !rule.isActive) return 1;

    const utilizationPercent = await this.calculateCategoryUtilizationPercent(tx, categoryId, rule.windowDays, now);
    return utilizationPercent >= rule.thresholdPercent ? 1 + rule.surgePercent / 100 : 1;
  }

  /** % of the category's active-fleet vehicle-days already booked over [now, now + windowDays]. */
  async calculateCategoryUtilizationPercent(
    tx: Prisma.TransactionClient,
    categoryId: string,
    windowDays: number,
    now: Date = new Date(),
  ): Promise<number> {
    const windowStart = now;
    const windowEnd = new Date(now.getTime() + windowDays * DAY_MS);

    const vehicleCount = await tx.vehicle.count({ where: { categoryId, status: VehicleStatus.ACTIVE } });
    if (vehicleCount === 0) return 0;

    const overlapping = await tx.booking.findMany({
      where: {
        vehicle: { categoryId },
        status: { in: [BookingStatus.CONFIRMED, BookingStatus.ACTIVE] },
        startAt: { lt: windowEnd },
        endAt: { gt: windowStart },
      },
      select: { startAt: true, endAt: true },
    });

    const bookedVehicleDays = overlapping.reduce((sum, booking) => {
      const overlapStart = booking.startAt > windowStart ? booking.startAt : windowStart;
      const overlapEnd = booking.endAt < windowEnd ? booking.endAt : windowEnd;
      const days = Math.max(0, (overlapEnd.getTime() - overlapStart.getTime()) / DAY_MS);
      return sum + days;
    }, 0);

    return (bookedVehicleDays / (vehicleCount * windowDays)) * 100;
  }

  // ---------- Long-rental discount tiers (admin CRUD) ----------

  listLongRentalTiers() {
    return this.prisma.longRentalDiscountTier.findMany({ orderBy: { minDays: 'asc' } });
  }

  async createLongRentalTier(dto: CreateLongRentalTierDto) {
    const existing = await this.prisma.longRentalDiscountTier.findUnique({ where: { minDays: dto.minDays } });
    if (existing) throw new BadRequestException('A tier for this minimum day count already exists');
    return this.prisma.longRentalDiscountTier.create({ data: dto });
  }

  async deleteLongRentalTier(id: string) {
    const tier = await this.prisma.longRentalDiscountTier.findUnique({ where: { id } });
    if (!tier) throw new NotFoundException('Discount tier not found');
    await this.prisma.longRentalDiscountTier.delete({ where: { id } });
  }

  async calculateLongRentalDiscount(tx: Prisma.TransactionClient, rentalAmountGross: number, startAt: Date, endAt: Date): Promise<number> {
    const durationDays = (endAt.getTime() - startAt.getTime()) / DAY_MS;
    const tier = await tx.longRentalDiscountTier.findFirst({
      where: { isActive: true, minDays: { lte: Math.floor(durationDays) } },
      orderBy: { minDays: 'desc' },
    });
    if (!tier) return 0;
    return Math.round(rentalAmountGross * (tier.percentOff / 100));
  }

  // ---------- Coupons ----------

  listCoupons() {
    return this.prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  }

  createCoupon(dto: CreateCouponDto) {
    return this.prisma.coupon.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        percentOff: dto.percentOff,
        maxUses: dto.maxUses,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async updateCoupon(id: string, dto: UpdateCouponDto) {
    const coupon = await this.prisma.coupon.findUnique({ where: { id } });
    if (!coupon) throw new NotFoundException('Coupon not found');

    return this.prisma.coupon.update({
      where: { id },
      data: {
        ...(dto.code !== undefined ? { code: dto.code.trim().toUpperCase() } : {}),
        ...(dto.percentOff !== undefined ? { percentOff: dto.percentOff } : {}),
        ...(dto.maxUses !== undefined ? { maxUses: dto.maxUses } : {}),
        ...(dto.expiresAt !== undefined ? { expiresAt: new Date(dto.expiresAt) } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  /**
   * Validates and atomically redeems a coupon inside the caller's booking
   * transaction. The redemption increment is guarded by `usedCount < maxUses`
   * in the same UPDATE statement, so two concurrent bookings racing for the
   * last remaining use can never both succeed (Postgres serializes on the
   * row lock and re-checks the WHERE clause before the second one commits).
   */
  async redeemCoupon(
    tx: Prisma.TransactionClient,
    code: string,
    rentalAmountGross: number,
  ): Promise<{ couponId: string; discountAmount: number }> {
    const coupon = await tx.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
    if (!coupon || !coupon.isActive) {
      throw new BadRequestException('This coupon code is not valid');
    }
    if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      throw new BadRequestException('This coupon has expired');
    }

    if (coupon.maxUses !== null) {
      const result = await tx.coupon.updateMany({
        where: { id: coupon.id, usedCount: { lt: coupon.maxUses } },
        data: { usedCount: { increment: 1 } },
      });
      if (result.count === 0) {
        throw new BadRequestException('This coupon has reached its maximum number of uses');
      }
    } else {
      await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
    }

    const discountAmount = Math.round(rentalAmountGross * (coupon.percentOff / 100));
    return { couponId: coupon.id, discountAmount };
  }
}
