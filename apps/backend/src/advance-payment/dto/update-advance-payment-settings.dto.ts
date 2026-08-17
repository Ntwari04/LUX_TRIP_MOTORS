import { Type } from 'class-transformer';
import { IsNumber, Max, Min } from 'class-validator';

export class UpdateAdvancePaymentSettingsDto {
  /** Percentage of the net rental fee charged online at booking time; the rest is due at pickup. */
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  percent!: number;
}
