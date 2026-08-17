import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpsertSurgePricingRuleDto {
  @IsString()
  categoryId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  thresholdPercent!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  surgePercent!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(90)
  windowDays?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
