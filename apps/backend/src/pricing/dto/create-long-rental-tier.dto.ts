import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class CreateLongRentalTierDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  minDays!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  percentOff!: number;
}
