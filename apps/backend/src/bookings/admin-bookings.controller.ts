import { Body, Controller, Get, Param, Patch, Post, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { BookingsService } from './bookings.service';
import { CreateManualBookingDto } from './dto/create-manual-booking.dto';
import { QueryBookingsDto } from './dto/query-bookings.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';
import { renderRentalAgreementHtml } from './rental-agreement';

@Controller('admin/bookings')
@AdminOnly()
export class AdminBookingsController {
  constructor(private bookingsService: BookingsService) {}

  @Get()
  list(@Query() query: QueryBookingsDto) {
    return this.bookingsService.listForAdmin(query);
  }

  @Post('manual')
  createManual(@CurrentUser() user: AuthUser, @Body() dto: CreateManualBookingDto) {
    return this.bookingsService.createManualBooking(dto, user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.bookingsService.getOneForAdmin(id);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateBookingStatusDto) {
    return this.bookingsService.adminUpdateStatus(id, dto.status, dto.note);
  }

  @Get(':id/agreement')
  async agreement(@Param('id') id: string, @Res() res: Response) {
    const booking = await this.bookingsService.getAgreementData(id);
    res.setHeader('Content-Type', 'text/html');
    res.send(renderRentalAgreementHtml(booking, booking.vehicle, booking.customer));
  }

  @Patch(':id/contract-signed')
  markContractSigned(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookingsService.markContractSigned(id, user.id);
  }

  /** Staff collecting the rest of the rental fee plus the security deposit in person at pickup. */
  @Patch(':id/collect-remaining-balance')
  collectRemainingBalance(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookingsService.collectRemainingBalance(id, user.id);
  }
}
