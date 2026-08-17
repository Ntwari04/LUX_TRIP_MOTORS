import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateAdvancePaymentSettingsDto } from './dto/update-advance-payment-settings.dto';

const SETTINGS_ID = 'singleton';

@Injectable()
export class AdvancePaymentService {
  constructor(private prisma: PrismaService) {}

  async getSettings() {
    return this.prisma.advancePaymentSettings.upsert({
      where: { id: SETTINGS_ID },
      create: { id: SETTINGS_ID },
      update: {},
    });
  }

  async updateSettings(dto: UpdateAdvancePaymentSettingsDto) {
    return this.prisma.advancePaymentSettings.upsert({
      where: { id: SETTINGS_ID },
      create: { id: SETTINGS_ID, ...dto },
      update: dto,
    });
  }

  /** Read inside a booking-creation transaction so the snapshotted percentage is consistent. */
  async getPercent(tx: Prisma.TransactionClient): Promise<number> {
    const settings = await tx.advancePaymentSettings.upsert({
      where: { id: SETTINGS_ID },
      create: { id: SETTINGS_ID },
      update: {},
    });
    return Number(settings.percent);
  }
}
