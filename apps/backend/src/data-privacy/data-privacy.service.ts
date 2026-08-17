import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataDeletionRequestStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DataPrivacyService {
  constructor(private prisma: PrismaService) {}

  /** A full export of everything the platform holds about this customer — the "data portability" right. */
  async exportCustomerData(customerId: string) {
    const [customer, bookings, loyaltyLedger] = await Promise.all([
      this.prisma.customer.findUniqueOrThrow({
        where: { id: customerId },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          isPhoneVerified: true,
          isEmailVerified: true,
          idVerificationStatus: true,
          referralCode: true,
          loyaltyPointsBalance: true,
          consentAcceptedAt: true,
          consentVersion: true,
          createdAt: true,
        },
      }),
      this.prisma.booking.findMany({
        where: { customerId },
        include: { vehicle: true, payments: true, bookingAddOns: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.loyaltyPointsLedger.findMany({ where: { customerId }, orderBy: { createdAt: 'desc' } }),
    ]);

    return { exportedAt: new Date().toISOString(), customer, bookings, loyaltyLedger };
  }

  async requestDeletion(customerId: string) {
    const existing = await this.prisma.dataDeletionRequest.findFirst({
      where: { customerId, status: DataDeletionRequestStatus.PENDING },
    });
    if (existing) {
      throw new BadRequestException('You already have a pending data deletion request');
    }
    return this.prisma.dataDeletionRequest.create({ data: { customerId } });
  }

  getMyLatestRequest(customerId: string) {
    return this.prisma.dataDeletionRequest.findFirst({
      where: { customerId },
      orderBy: { requestedAt: 'desc' },
    });
  }

  listForAdmin(status?: DataDeletionRequestStatus) {
    return this.prisma.dataDeletionRequest.findMany({
      where: status ? { status } : undefined,
      include: { customer: true },
      orderBy: { requestedAt: 'desc' },
    });
  }

  /**
   * Approval anonymizes the Customer row's PII in place (never hard-deletes — Booking/Payment
   * financial records must be retained) and sets isDeleted so the JWT strategy permanently
   * blocks that account from authenticating, even with an already-issued, still-valid token.
   */
  async resolve(id: string, adminId: string, status: 'APPROVED' | 'REJECTED', adminNote?: string) {
    const request = await this.prisma.dataDeletionRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException('Data deletion request not found');
    if (request.status !== DataDeletionRequestStatus.PENDING) {
      throw new BadRequestException('This request has already been resolved');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.dataDeletionRequest.update({
        where: { id },
        data: {
          status: status as DataDeletionRequestStatus,
          resolvedAt: new Date(),
          resolvedByAdminId: adminId,
          adminNote,
        },
      });

      if (status === 'APPROVED') {
        await tx.customer.update({
          where: { id: request.customerId },
          data: {
            fullName: 'Deleted Customer',
            email: null,
            phone: `deleted-${request.customerId}`,
            passwordHash: null,
            idDocumentUrl: null,
            isDeleted: true,
          },
        });
      }

      return updated;
    });
  }
}
