import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BookingsService } from './bookings.service';

@Injectable()
export class BookingsExpiryScheduler {
  private readonly logger = new Logger(BookingsExpiryScheduler.name);

  constructor(private bookingsService: BookingsService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleExpiredPendingBookings() {
    const count = await this.bookingsService.cancelExpiredPendingBookings();
    if (count > 0) {
      this.logger.log(`Auto-cancelled ${count} booking(s) whose payment window expired`);
    }
  }
}
