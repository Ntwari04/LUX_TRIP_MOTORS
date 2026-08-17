import { BadRequestException } from '@nestjs/common';
import { AddOnPricingType } from '@prisma/client';
import { AddOnsService } from './add-ons.service';

describe('AddOnsService.resolveSelections', () => {
  let tx: any;
  let service: AddOnsService;

  beforeEach(() => {
    tx = { addOn: { findUnique: jest.fn() } };
    service = new AddOnsService({} as any);
  });

  it('returns an empty result when no selections are given', async () => {
    const result = await service.resolveSelections(tx, undefined, 3);
    expect(result).toEqual({ items: [], totalAmount: 0 });
    expect(tx.addOn.findUnique).not.toHaveBeenCalled();
  });

  it('prices a FLAT add-on regardless of rental duration', async () => {
    tx.addOn.findUnique.mockResolvedValue({
      id: 'addon-1',
      name: 'Child Seat',
      pricingType: AddOnPricingType.FLAT,
      amount: 5000,
      isActive: true,
    });

    const result = await service.resolveSelections(tx, [{ addOnId: 'addon-1' }], 5);

    expect(result.totalAmount).toBe(5000);
    expect(result.items[0]).toMatchObject({ unitAmountSnapshot: 5000, quantity: 1, totalAmount: 5000 });
  });

  it('prices a PER_DAY add-on by multiplying rate * quantity * rental days', async () => {
    tx.addOn.findUnique.mockResolvedValue({
      id: 'addon-2',
      name: 'GPS',
      pricingType: AddOnPricingType.PER_DAY,
      amount: 2000,
      isActive: true,
    });

    const result = await service.resolveSelections(tx, [{ addOnId: 'addon-2', quantity: 2 }], 4);

    expect(result.totalAmount).toBe(16000); // 2000 * 2 * 4
  });

  it('sums multiple add-on selections into a single total', async () => {
    tx.addOn.findUnique.mockImplementation(({ where }: any) =>
      Promise.resolve(
        where.id === 'flat'
          ? { id: 'flat', name: 'Damage Waiver', pricingType: AddOnPricingType.FLAT, amount: 8000, isActive: true }
          : { id: 'perday', name: 'Extra Driver', pricingType: AddOnPricingType.PER_DAY, amount: 1000, isActive: true },
      ),
    );

    const result = await service.resolveSelections(
      tx,
      [{ addOnId: 'flat' }, { addOnId: 'perday' }],
      3,
    );

    expect(result.totalAmount).toBe(8000 + 1000 * 3);
    expect(result.items).toHaveLength(2);
  });

  it('rejects a selection for an add-on that is unknown or deactivated', async () => {
    tx.addOn.findUnique.mockResolvedValue(null);
    await expect(service.resolveSelections(tx, [{ addOnId: 'missing' }], 1)).rejects.toBeInstanceOf(BadRequestException);

    tx.addOn.findUnique.mockResolvedValue({ id: 'x', name: 'X', pricingType: AddOnPricingType.FLAT, amount: 100, isActive: false });
    await expect(service.resolveSelections(tx, [{ addOnId: 'x' }], 1)).rejects.toBeInstanceOf(BadRequestException);
  });
});
