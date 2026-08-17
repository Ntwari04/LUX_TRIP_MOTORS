import { IsDateString, IsOptional } from 'class-validator';

export class QueryAnalyticsDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}
