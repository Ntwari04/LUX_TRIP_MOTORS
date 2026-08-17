import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class UpdateFraudSettingsDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxBookingAttemptsPerWindow!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  bookingWindowMinutes!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxFailedPaymentsPerWindow!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  failedPaymentWindowMinutes!: number;
}
