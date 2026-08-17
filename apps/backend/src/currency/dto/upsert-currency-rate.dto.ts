import { Type } from 'class-transformer';
import { IsBoolean, IsNumber, IsOptional, IsString, Length, Min } from 'class-validator';

export class UpsertCurrencyRateDto {
  @IsString()
  @Length(3, 3)
  currencyCode!: string;

  /** How many RWF equal 1 unit of this currency (e.g. 1300 if 1 USD = 1300 RWF). */
  @Type(() => Number)
  @IsNumber()
  @Min(0.0001)
  rwfPerUnit!: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
