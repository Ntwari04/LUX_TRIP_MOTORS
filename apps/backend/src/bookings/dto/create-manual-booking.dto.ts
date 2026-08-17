import { IsBoolean, IsEmail, IsOptional, IsPhoneNumber, IsString, MinLength } from 'class-validator';
import { CreateBookingDto } from './create-booking.dto';

export class CreateManualBookingDto extends CreateBookingDto {
  @IsString()
  @MinLength(2)
  customerFullName!: string;

  @IsPhoneNumber()
  customerPhone!: string;

  @IsOptional()
  @IsEmail()
  customerEmail?: string;

  /** Admin has already collected payment out-of-band (cash, in-person MoMo, etc). */
  @IsOptional()
  @IsBoolean()
  markAsPaid?: boolean;
}
