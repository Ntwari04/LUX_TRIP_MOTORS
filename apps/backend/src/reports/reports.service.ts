import { Injectable } from '@nestjs/common';
import { PaymentStatus, Prisma, RefundStatus } from '@prisma/client';
import { toCsv } from '../common/utils/csv';
import { PrismaService } from '../prisma/prisma.service';
import { QueryReportDto } from './dto/query-report.dto';

export interface ReportRow {
  [key: string]: unknown;
  bookingRef: string;
  vehicle: string;
  category: string;
  location: string;
  customerName: string;
  customerPhone: string;
  startAt: string;
  endAt: string;
  status: string;
  rentalAmount: number;
  discountAmount: number;
  depositAmount: number;
  totalAmount: number;
  netPaid: number;
  currency: string;
}

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  private buildWhere(query: QueryReportDto): Prisma.BookingWhereInput {
    return {
      ...(query.vehicleId ? { vehicleId: query.vehicleId } : {}),
      ...(query.categoryId ? { vehicle: { categoryId: query.categoryId } } : {}),
      ...(query.location ? { vehicle: { location: { equals: query.location, mode: 'insensitive' } } } : {}),
      ...(query.from || query.to
        ? {
            startAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };
  }

  private async buildRows(query: QueryReportDto): Promise<ReportRow[]> {
    const bookings = await this.prisma.booking.findMany({
      where: this.buildWhere(query),
      include: {
        vehicle: { include: { category: true } },
        customer: true,
        payments: true,
        // refunds are nested under payments, fetch through a second query below
      },
      orderBy: { startAt: 'asc' },
    });

    const paymentIds = bookings.flatMap((b) => b.payments.map((p) => p.id));
    const refunds = paymentIds.length
      ? await this.prisma.refund.findMany({ where: { paymentId: { in: paymentIds }, status: RefundStatus.SUCCESSFUL } })
      : [];
    const refundedByPaymentId = new Map<string, number>();
    for (const refund of refunds) {
      refundedByPaymentId.set(refund.paymentId, (refundedByPaymentId.get(refund.paymentId) ?? 0) + Number(refund.amount));
    }

    return bookings.map((b) => {
      const grossPaid = b.payments
        .filter((p) => p.status === PaymentStatus.SUCCESSFUL)
        .reduce((sum, p) => sum + Number(p.amount), 0);
      const totalRefunded = b.payments.reduce((sum, p) => sum + (refundedByPaymentId.get(p.id) ?? 0), 0);

      return {
        bookingRef: b.bookingRef,
        vehicle: `${b.vehicle.make} ${b.vehicle.model} (${b.vehicle.plateNumber})`,
        category: b.vehicle.category.name,
        location: b.vehicle.location,
        customerName: b.customer.fullName,
        customerPhone: b.customer.phone,
        startAt: b.startAt.toISOString(),
        endAt: b.endAt.toISOString(),
        status: b.status,
        rentalAmount: Number(b.rentalAmount),
        discountAmount: Number(b.couponDiscountAmount) + Number(b.longRentalDiscountAmount),
        depositAmount: Number(b.depositAmount),
        totalAmount: Number(b.totalAmount),
        netPaid: grossPaid - totalRefunded,
        currency: b.currency,
      };
    });
  }

  async getSummary(query: QueryReportDto) {
    const rows = await this.buildRows(query);
    return {
      rows,
      totals: {
        bookingsCount: rows.length,
        revenue: rows.reduce((sum, r) => sum + r.netPaid, 0),
      },
    };
  }

  async exportCsv(query: QueryReportDto): Promise<string> {
    const rows = await this.buildRows(query);
    return toCsv(rows, [
      { key: 'bookingRef', header: 'Booking Ref' },
      { key: 'vehicle', header: 'Vehicle' },
      { key: 'category', header: 'Category' },
      { key: 'location', header: 'Location' },
      { key: 'customerName', header: 'Customer' },
      { key: 'customerPhone', header: 'Phone' },
      { key: 'startAt', header: 'Pickup' },
      { key: 'endAt', header: 'Return' },
      { key: 'status', header: 'Status' },
      { key: 'rentalAmount', header: 'Rental Amount' },
      { key: 'discountAmount', header: 'Discount' },
      { key: 'depositAmount', header: 'Deposit' },
      { key: 'totalAmount', header: 'Total Charged' },
      { key: 'netPaid', header: 'Net Paid (after refunds)' },
      { key: 'currency', header: 'Currency' },
    ]);
  }
}
