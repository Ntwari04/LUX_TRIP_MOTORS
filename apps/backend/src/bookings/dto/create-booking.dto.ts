import { Type } from 'class-transformer';
import { IsArray, IsDateString, IsEnum, IsInt, IsOptional, IsPhoneNumber, IsString, Min, MinLength, ValidateNested } from 'class-validator';
import { RentalType } from '@prisma/client';
import { AddOnSelectionDto } from '../../add-ons/dto/add-on-selection.dto';

export class CreateBookingDto {
  @IsString()
  vehicleId!: string;

  @IsEnum(RentalType)
  rentalType!: RentalType;

  @IsDateString()
  startAt!: string;

  @IsDateString()
  endAt!: string;

  @IsString()
  pickupLocation!: string;

  @IsString()
  returnLocation!: string;

  /** Whoever is actually driving/renting for this trip — may differ from the account holder. */
  @IsString()
  @MinLength(2)
  driverFullName!: string;

  @IsPhoneNumber()
  driverPhone!: string;

  @IsOptional()
  @IsString()
  couponCode?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pointsRedeemed?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddOnSelectionDto)
  addOns?: AddOnSelectionDto[];
}
