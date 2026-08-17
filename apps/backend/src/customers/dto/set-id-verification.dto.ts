import { IsEnum, IsOptional, IsString } from 'class-validator';
import { IdVerificationStatus } from '@prisma/client';

export class SetIdVerificationDto {
  @IsEnum(IdVerificationStatus)
  status!: IdVerificationStatus;

  @IsOptional()
  @IsString()
  reason?: string;
}
