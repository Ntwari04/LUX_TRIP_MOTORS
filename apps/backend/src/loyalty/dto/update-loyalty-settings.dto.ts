import { Type } from 'class-transformer';
import { IsInt, IsNumber, Min } from 'class-validator';

export class UpdateLoyaltySettingsDto {
  /** RWF a customer must spend (net of discounts) to earn 1 loyalty point. */
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  currencyPerPointEarned!: number;

  /** RWF discount value of 1 redeemed loyalty point. */
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  pointRedemptionValue!: number;

  /** Points awarded to BOTH the referrer and the referee when the referee's first booking completes. */
  @Type(() => Number)
  @IsInt()
  @Min(0)
  referralBonusPoints!: number;
}
