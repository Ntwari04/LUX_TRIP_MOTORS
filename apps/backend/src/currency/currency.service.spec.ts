import { BadRequestException } from '@nestjs/common';
import { CurrencyService } from './currency.service';

describe('CurrencyService.convertForDisplay', () => {
  let prisma: any;
  let service: CurrencyService;

  beforeEach(() => {
    prisma = { currencyExchangeRate: { findUnique: jest.fn() } };
    service = new CurrencyService(prisma);
  });

  it('returns the RWF amount unchanged when the target currency is RWF', async () => {
    const result = await service.convertForDisplay(150000, 'RWF');
    expect(result).toEqual({ amount: 150000, currencyCode: 'RWF' });
    expect(prisma.currencyExchangeRate.findUnique).not.toHaveBeenCalled();
  });

  it('converts using rwfPerUnit for a configured, active currency', async () => {
    prisma.currencyExchangeRate.findUnique.mockResolvedValue({ currencyCode: 'USD', rwfPerUnit: 1300, isActive: true });

    const result = await service.convertForDisplay(130000, 'usd');

    expect(result).toEqual({ amount: 100, currencyCode: 'USD' });
  });

  it('rejects conversion to a currency with no configured rate', async () => {
    prisma.currencyExchangeRate.findUnique.mockResolvedValue(null);
    await expect(service.convertForDisplay(1000, 'EUR')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects conversion to a currency whose rate has been deactivated', async () => {
    prisma.currencyExchangeRate.findUnique.mockResolvedValue({ currencyCode: 'EUR', rwfPerUnit: 1400, isActive: false });
    await expect(service.convertForDisplay(1000, 'EUR')).rejects.toBeInstanceOf(BadRequestException);
  });
});
