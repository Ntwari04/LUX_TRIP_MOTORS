import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { AddOnPricingType } from '@prisma/client';

export class CreateAddOnDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsEnum(AddOnPricingType)
  pricingType!: AddOnPricingType;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amount!: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
