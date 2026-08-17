import { Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, PaymentStatus, RefundStatus, VehicleStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMaintenanceLogDto } from './dto/create-maintenance-log.dto';
import { QueryAnalyticsDto } from './dto/query-analytics.dto';

const DAY_MS = 24 * 60 * 60 * 1000;
const OCCUPIED_BOOKING_STATUSES: BookingStatus[] = [BookingStatus.CONFIRMED, BookingStatus.ACTIVE, BookingStatus.COMPLETED];

function resolveRange(query: QueryAnalyticsDto): { from: Date; to: Date } {
  const to = query.to ? new Date(query.to) : new Date();
  const from = query.from ? new Date(query.from) : new Date(to.getTime() - 30 * DAY_MS);
  return { from, to };
}

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  // ---------- Maintenance logs ----------

  async listMaintenanceLogs(vehicleId: string) {
    return this.prisma.maintenanceLog.findMany({ where: { vehicleId }, orderBy: { performedAt: 'desc' } });
  }

  /** Logging a service performed also bumps the vehicle's lastServiceAt, resetting its maintenance-due clock. */
  async createMaintenanceLog(vehicleId: string, adminId: string, dto: CreateMaintenanceLogDto) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) throw new NotFoundException('Vehicle not found');

    const performedAt = new Date(dto.performedAt);

    return this.prisma.$transaction(async (tx) => {
      const log = await tx.maintenanceLog.create({
        data: { vehicleId, performedAt, notes: dto.notes, cost: dto.cost, performedByAdminId: adminId },
      });

      if (!vehicle.lastServiceAt || performedAt > vehicle.lastServiceAt) {
        await tx.vehicle.update({ where: { id: vehicleId }, data: { lastServiceAt: performedAt } });
      }

      return log;
    });
  }

  /** Vehicles whose time-based maintenance interval is due or overdue (or has no service baseline yet). */
  async getMaintenanceAlerts() {
    const vehicles = await this.prisma.vehicle.findMany({
      where: { status: { not: VehicleStatus.RETIRED }, maintenanceIntervalDays: { not: null } },
      include: { category: true },
    });

    const now = new Date();
    return vehicles
      .map((vehicle) => {
        const intervalDays = vehicle.maintenanceIntervalDays!;
        if (!vehicle.lastServiceAt) {
          return {
            vehicleId: vehicle.id,
            vehicle: `${vehicle.make} ${vehicle.model} (${vehicle.plateNumber})`,
            category: vehicle.category.name,
            maintenanceIntervalDays: intervalDays,
            lastServiceAt: null,
            nextDueAt: null,
            status: 'NO_BASELINE' as const,
          };
        }

        const nextDueAt = new Date(vehicle.lastServiceAt.getTime() + intervalDays * DAY_MS);
        const status = nextDueAt <= now ? ('OVERDUE' as const) : ('UPCOMING' as const);
        return {
          vehicleId: vehicle.id,
          vehicle: `${vehicle.make} ${vehicle.model} (${vehicle.plateNumber})`,
          category: vehicle.category.name,
          maintenanceIntervalDays: intervalDays,
          lastServiceAt: vehicle.lastServiceAt.toISOString(),
          nextDueAt: nextDueAt.toISOString(),
          status,
        };
      })
      .filter((row) => row.status !== 'UPCOMING')
      .sort((a, b) => (a.status === b.status ? 0 : a.status === 'NO_BASELINE' ? -1 : 1));
  }

  // ---------- Fleet utilization (idle-time tracking) ----------

  async getFleetUtilization(query: QueryAnalyticsDto) {
    const { from, to } = resolveRange(query);
    const totalDays = Math.max(1, (to.getTime() - from.getTime()) / DAY_MS);

    const vehicles = await this.prisma.vehicle.findMany({
      where: { status: { not: VehicleStatus.RETIRED } },
      include: { category: true },
    });

    const bookings = await this.prisma.booking.findMany({
      where: {
        status: { in: OCCUPIED_BOOKING_STATUSES },
        startAt: { lt: to },
        endAt: { gt: from },
      },
      select: { vehicleId: true, startAt: true, endAt: true },
    });

    const bookedDaysByVehicle = new Map<string, number>();
    for (const booking of bookings) {
      const overlapStart = booking.startAt > from ? booking.startAt : from;
      const overlapEnd = booking.endAt < to ? booking.endAt : to;
      const days = Math.max(0, (overlapEnd.getTime() - overlapStart.getTime()) / DAY_MS);
      bookedDaysByVehicle.set(booking.vehicleId, (bookedDaysByVehicle.get(booking.vehicleId) ?? 0) + days);
    }

    const rows = vehicles.map((vehicle) => {
      const bookedDays = Math.min(totalDays, bookedDaysByVehicle.get(vehicle.id) ?? 0);
      return {
        vehicleId: vehicle.id,
        vehicle: `${vehicle.make} ${vehicle.model} (${vehicle.plateNumber})`,
        category: vehicle.category.name,
        totalDays: Math.round(totalDays * 100) / 100,
        bookedDays: Math.round(bookedDays * 100) / 100,
        idleDays: Math.round((totalDays - bookedDays) * 100) / 100,
        utilizationPercent: Math.round((bookedDays / totalDays) * 10000) / 100,
      };
    });

    return {
      from: from.toISOString(),
      to: to.toISOString(),
      rows: rows.sort((a, b) => b.utilizationPercent - a.utilizationPercent),
    };
  }

  // ---------- Per-vehicle profitability ----------

  async getVehicleProfitability(query: QueryAnalyticsDto) {
    const { from, to } = resolveRange(query);

    const vehicles = await this.prisma.vehicle.findMany({
      where: { status: { not: VehicleStatus.RETIRED } },
      include: { category: true },
    });

    const bookings = await this.prisma.booking.findMany({
      where: { startAt: { gte: from, lte: to } },
      include: { payments: true },
    });

    const paymentIds = bookings.flatMap((b) => b.payments.map((p) => p.id));
    const refunds = paymentIds.length
      ? await this.prisma.refund.findMany({ where: { paymentId: { in: paymentIds }, status: RefundStatus.SUCCESSFUL } })
      : [];
    const refundedByPaymentId = new Map<string, number>();
    for (const refund of refunds) {
      refundedByPaymentId.set(refund.paymentId, (refundedByPaymentId.get(refund.paymentId) ?? 0) + Number(refund.amount));
    }

    const revenueByVehicle = new Map<string, number>();
    for (const booking of bookings) {
      const grossPaid = booking.payments
        .filter((p) => p.status === PaymentStatus.SUCCESSFUL)
        .reduce((sum, p) => sum + Number(p.amount), 0);
      const totalRefunded = booking.payments.reduce((sum, p) => sum + (refundedByPaymentId.get(p.id) ?? 0), 0);
      revenueByVehicle.set(booking.vehicleId, (revenueByVehicle.get(booking.vehicleId) ?? 0) + grossPaid - totalRefunded);
    }

    const maintenanceLogs = await this.prisma.maintenanceLog.findMany({
      where: { performedAt: { gte: from, lte: to } },
    });
    const maintenanceCostByVehicle = new Map<string, number>();
    for (const log of maintenanceLogs) {
      if (!log.cost) continue;
      maintenanceCostByVehicle.set(log.vehicleId, (maintenanceCostByVehicle.get(log.vehicleId) ?? 0) + Number(log.cost));
    }

    const rows = vehicles.map((vehicle) => {
      const revenue = revenueByVehicle.get(vehicle.id) ?? 0;
      const maintenanceCost = maintenanceCostByVehicle.get(vehicle.id) ?? 0;
      return {
        vehicleId: vehicle.id,
        vehicle: `${vehicle.make} ${vehicle.model} (${vehicle.plateNumber})`,
        category: vehicle.category.name,
        revenue,
        maintenanceCost,
        netProfit: revenue - maintenanceCost,
      };
    });

    return {
      from: from.toISOString(),
      to: to.toISOString(),
      rows: rows.sort((a, b) => b.netProfit - a.netProfit),
    };
  }
}
