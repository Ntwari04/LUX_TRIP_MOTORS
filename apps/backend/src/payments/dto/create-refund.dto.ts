import { Type } from 'class-transformer';
import { IsNumber, IsString, Min, MinLength } from 'class-validator';

export class CreateRefundDto {
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  amount!: number;

  @IsString()
  @MinLength(3)
  reason!: string;
}
