import { IsIn, IsOptional, IsString } from 'class-validator';

export class ResolveDataDeletionRequestDto {
  @IsIn(['APPROVED', 'REJECTED'])
  status!: 'APPROVED' | 'REJECTED';

  @IsOptional()
  @IsString()
  adminNote?: string;
}
