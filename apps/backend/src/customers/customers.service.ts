import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { IdVerificationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { generateReferralCode } from '../common/utils/referral-code';
import { UpdateCustomerProfileDto } from './dto/update-customer-profile.dto';

@Injectable()
export class CustomersService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async updateProfile(id: string, dto: UpdateCustomerProfileDto) {
    await this.findById(id);
    return this.prisma.customer.update({ where: { id }, data: dto });
  }

  /** Used by admin manual-booking creation for phone/walk-in customers. */
  async findOrCreateByPhone(phone: string, fullName: string, email?: string) {
    const existing = await this.prisma.customer.findUnique({ where: { phone } });
    if (existing) return existing;

    const referralCode = await this.generateUniqueReferralCode();
    return this.prisma.customer.create({ data: { phone, fullName, email, referralCode } });
  }

  async generateUniqueReferralCode(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateReferralCode();
      const existing = await this.prisma.customer.findUnique({ where: { referralCode: candidate } });
      if (!existing) return candidate;
    }
    throw new Error('Failed to generate a unique referral code after several attempts');
  }

  /** Submitting a new ID document always resets it to pending review, even if a prior one was rejected. */
  async submitIdDocument(customerId: string, url: string) {
    await this.findById(customerId);
    return this.prisma.customer.update({
      where: { id: customerId },
      data: {
        idDocumentUrl: url,
        idVerificationStatus: IdVerificationStatus.UNVERIFIED,
        idVerifiedByAdminId: null,
        idVerifiedAt: null,
        idRejectionReason: null,
      },
    });
  }

  async listForAdmin(idVerificationStatus?: IdVerificationStatus) {
    return this.prisma.customer.findMany({
      where: idVerificationStatus ? { idVerificationStatus } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  async setIdVerification(customerId: string, adminId: string, status: IdVerificationStatus, reason?: string) {
    if (status === IdVerificationStatus.UNVERIFIED) {
      throw new BadRequestException('Status must be VERIFIED or REJECTED');
    }

    const customer = await this.findById(customerId);
    if (!customer.idDocumentUrl) {
      throw new NotFoundException('This customer has not uploaded an ID document yet');
    }

    return this.prisma.customer.update({
      where: { id: customerId },
      data: {
        idVerificationStatus: status,
        idVerifiedByAdminId: adminId,
        idVerifiedAt: new Date(),
        idRejectionReason: status === IdVerificationStatus.REJECTED ? (reason ?? 'Rejected by admin') : null,
      },
    });
  }
}
