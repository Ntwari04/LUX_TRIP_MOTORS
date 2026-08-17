import { BadRequestException } from '@nestjs/common';
import { RentalType } from '@prisma/client';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export interface RentalRates {
  dailyRate: number;
  hourlyRate: number | null;
}

/** Partial units are billed as a full unit (e.g. 25 hours books as 2 days for a daily rental). */
export function calculateRentalAmount(rentalType: RentalType, startAt: Date, endAt: Date, rates: RentalRates): number {
  const durationMs = endAt.getTime() - startAt.getTime();

  if (rentalType === RentalType.HOURLY) {
    if (rates.hourlyRate === null) {
      throw new BadRequestException('This vehicle is not available for hourly rentals');
    }
    const hours = Math.max(1, Math.ceil(durationMs / HOUR_MS));
    return hours * rates.hourlyRate;
  }

  const days = Math.max(1, Math.ceil(durationMs / DAY_MS));
  return days * rates.dailyRate;
}
