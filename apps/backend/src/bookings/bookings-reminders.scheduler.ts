import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BookingsService } from './bookings.service';

@Injectable()
export class BookingsRemindersScheduler {
  private readonly logger = new Logger(BookingsRemindersScheduler.name);

  constructor(private bookingsService: BookingsService) {}

  @Cron(CronExpression.EVERY_HOUR)
  async handlePickupReminders() {
    const count = await this.bookingsService.sendDuePickupReminders();
    if (count > 0) this.logger.log(`Sent ${count} pickup reminder(s)`);
  }

  @Cron(CronExpression.EVERY_HOUR)
  async handleReturnReminders() {
    const count = await this.bookingsService.sendDueReturnReminders();
    if (count > 0) this.logger.log(`Sent ${count} return reminder(s)`);
  }
}
