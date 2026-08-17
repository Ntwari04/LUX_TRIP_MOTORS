import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CreateVehicleDto {
  @IsString()
  @MinLength(1)
  make!: string;

  @IsString()
  @MinLength(1)
  model!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1980)
  year!: number;

  @IsString()
  plateNumber!: string;

  @IsString()
  categoryId!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  dailyRate!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  hourlyRate?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  depositAmount?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsString()
  location!: string;

  @IsOptional()
  @IsString()
  description?: string;

  /** Days between scheduled maintenance; omit to not track a maintenance schedule for this vehicle. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maintenanceIntervalDays?: number;
}
