import { Body, Controller, ForbiddenException, Get, HttpCode, HttpStatus, Param, Post, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import { Public } from '../common/decorators/public.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CreateGuestBookingDto } from './dto/create-guest-booking.dto';
import { renderRentalAgreementHtml } from './rental-agreement';

@Controller('bookings')
export class BookingsController {
  constructor(private bookingsService: BookingsService) {}

  private assertCustomer(user: AuthUser) {
    if (user.type !== 'customer') {
      throw new ForbiddenException('This action requires a customer account');
    }
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateBookingDto, @Req() req: Request) {
    this.assertCustomer(user);
    return this.bookingsService.createBooking(user.id, dto, req.ip);
  }

  /** No login required — used by the public booking form for visitors without an account. */
  @Public()
  @Post('guest')
  createGuest(@Body() dto: CreateGuestBookingDto, @Req() req: Request) {
    return this.bookingsService.createGuestBooking(dto, req.ip);
  }

  @Get('mine')
  listMine(@CurrentUser() user: AuthUser) {
    this.assertCustomer(user);
    return this.bookingsService.listForCustomer(user.id);
  }

  @Post(':id/checkout')
  checkout(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    this.assertCustomer(user);
    return this.bookingsService.initiateCheckout(id, user.id);
  }

  @HttpCode(HttpStatus.OK)
  @Post(':id/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    this.assertCustomer(user);
    return this.bookingsService.customerCancelBooking(id, user.id);
  }

  @Get(':id/agreement')
  async agreement(@CurrentUser() user: AuthUser, @Param('id') id: string, @Res() res: Response) {
    this.assertCustomer(user);
    const booking = await this.bookingsService.getAgreementData(id, user.id);
    res.setHeader('Content-Type', 'text/html');
    res.send(renderRentalAgreementHtml(booking, booking.vehicle, booking.customer));
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    this.assertCustomer(user);
    return this.bookingsService.getOneForCustomer(id, user.id);
  }
}
