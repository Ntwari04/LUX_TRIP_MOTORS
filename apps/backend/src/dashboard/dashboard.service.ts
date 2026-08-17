import { Injectable } from '@nestjs/common';
import { BookingStatus, PaymentPurpose, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getSummary() {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000);
    const in48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [bookingsToday, upcomingPickups, revenueAggregate] = await Promise.all([
      this.prisma.booking.count({
        where: {
          createdAt: { gte: startOfToday, lt: endOfToday },
          status: { not: BookingStatus.CANCELLED },
        },
      }),
      this.prisma.booking.findMany({
        where: {
          status: BookingStatus.CONFIRMED,
          startAt: { gte: now, lte: in48Hours },
        },
        include: { vehicle: true, customer: true },
        orderBy: { startAt: 'asc' },
      }),
      this.prisma.payment.aggregate({
        where: {
          status: PaymentStatus.SUCCESSFUL,
          purpose: PaymentPurpose.RENTAL_CHARGE,
          createdAt: { gte: startOfMonth },
        },
        _sum: { amount: true },
      }),
    ]);

    return {
      bookingsToday,
      upcomingPickups,
      revenueThisMonth: Number(revenueAggregate._sum.amount ?? 0),
    };
  }
}
