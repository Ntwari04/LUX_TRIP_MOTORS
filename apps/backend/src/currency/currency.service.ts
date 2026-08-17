import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertCurrencyRateDto } from './dto/upsert-currency-rate.dto';

@Injectable()
export class CurrencyService {
  constructor(private prisma: PrismaService) {}

  listActive() {
    return this.prisma.currencyExchangeRate.findMany({ where: { isActive: true }, orderBy: { currencyCode: 'asc' } });
  }

  listAllForAdmin() {
    return this.prisma.currencyExchangeRate.findMany({ orderBy: { currencyCode: 'asc' } });
  }

  upsertRate(dto: UpsertCurrencyRateDto) {
    const currencyCode = dto.currencyCode.trim().toUpperCase();
    return this.prisma.currencyExchangeRate.upsert({
      where: { currencyCode },
      create: { currencyCode, rwfPerUnit: dto.rwfPerUnit, isActive: dto.isActive ?? true },
      update: { rwfPerUnit: dto.rwfPerUnit, ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}) },
    });
  }

  async deleteRate(id: string) {
    const rate = await this.prisma.currencyExchangeRate.findUnique({ where: { id } });
    if (!rate) throw new NotFoundException('Exchange rate not found');
    await this.prisma.currencyExchangeRate.delete({ where: { id } });
  }

  /**
   * Display-only conversion from a vehicle's actual charge currency (RWF in practice) to a
   * customer's preferred display currency. Never used for anything charged — checkout always
   * happens in the vehicle's real currency via Flutterwave, this just estimates what that looks
   * like in another currency so international customers can browse comfortably.
   */
  async convertForDisplay(rwfAmount: number, targetCurrencyCode: string): Promise<{ amount: number; currencyCode: string }> {
    const currencyCode = targetCurrencyCode.trim().toUpperCase();
    if (currencyCode === 'RWF') return { amount: rwfAmount, currencyCode: 'RWF' };

    const rate = await this.prisma.currencyExchangeRate.findUnique({ where: { currencyCode } });
    if (!rate || !rate.isActive) {
      throw new BadRequestException(`No active exchange rate configured for ${currencyCode}`);
    }

    return { amount: rwfAmount / Number(rate.rwfPerUnit), currencyCode };
  }
}
