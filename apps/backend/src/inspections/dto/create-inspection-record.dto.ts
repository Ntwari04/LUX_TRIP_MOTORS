import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { InspectionType } from '@prisma/client';

export enum InspectionItemStatus {
  OK = 'OK',
  DAMAGED = 'DAMAGED',
  NOT_APPLICABLE = 'NOT_APPLICABLE',
}

export class InspectionItemResultDto {
  @IsString()
  label!: string;

  @IsEnum(InspectionItemStatus)
  status!: InspectionItemStatus;

  @IsOptional()
  @IsString()
  note?: string;
}

export class CreateInspectionRecordDto {
  @IsEnum(InspectionType)
  type!: InspectionType;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  odometerReading?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  fuelLevelPercent?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => InspectionItemResultDto)
  items!: InspectionItemResultDto[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photoUrls?: string[];
}
