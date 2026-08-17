import { IsEmail, IsPhoneNumber, IsString, MinLength } from 'class-validator';
import { CreateBookingDto } from './create-booking.dto';

/** Booking created by a visitor who isn't logged in — identified by phone, no OTP required. */
export class CreateGuestBookingDto extends CreateBookingDto {
  @IsString()
  @MinLength(2)
  customerFullName!: string;

  @IsPhoneNumber()
  customerPhone!: string;

  @IsEmail()
  customerEmail!: string;
}
