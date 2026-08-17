import { RentalType } from '@prisma/client';
import { calculateRentalAmount } from './booking-pricing';

describe('calculateRentalAmount', () => {
  const rates = { dailyRate: 50000, hourlyRate: 8000 };

  it('bills a full single day at the daily rate', () => {
    const start = new Date('2026-08-10T09:00:00Z');
    const end = new Date('2026-08-11T09:00:00Z');
    expect(calculateRentalAmount(RentalType.DAILY, start, end, rates)).toBe(50000);
  });

  it('rounds up partial days to a full extra day', () => {
    const start = new Date('2026-08-10T09:00:00Z');
    const end = new Date('2026-08-11T10:00:00Z'); // 25 hours -> 2 days
    expect(calculateRentalAmount(RentalType.DAILY, start, end, rates)).toBe(100000);
  });

  it('bills a full single hour at the hourly rate', () => {
    const start = new Date('2026-08-10T09:00:00Z');
    const end = new Date('2026-08-10T10:00:00Z');
    expect(calculateRentalAmount(RentalType.HOURLY, start, end, rates)).toBe(8000);
  });

  it('rounds up partial hours to a full extra hour', () => {
    const start = new Date('2026-08-10T09:00:00Z');
    const end = new Date('2026-08-10T10:30:00Z'); // 1.5 hours -> 2 hours
    expect(calculateRentalAmount(RentalType.HOURLY, start, end, rates)).toBe(16000);
  });

  it('enforces a minimum of one billed unit even for a very short range', () => {
    const start = new Date('2026-08-10T09:00:00Z');
    const end = new Date('2026-08-10T09:05:00Z');
    expect(calculateRentalAmount(RentalType.HOURLY, start, end, rates)).toBe(8000);
  });

  it('rejects hourly rentals for vehicles with no hourly rate configured', () => {
    const start = new Date('2026-08-10T09:00:00Z');
    const end = new Date('2026-08-10T12:00:00Z');
    expect(() =>
      calculateRentalAmount(RentalType.HOURLY, start, end, { dailyRate: 50000, hourlyRate: null }),
    ).toThrow('This vehicle is not available for hourly rentals');
  });
});
