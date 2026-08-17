import { forwardRef, Module } from '@nestjs/common';
import { AdvancePaymentModule } from '../advance-payment/advance-payment.module';
import { AuthModule } from '../auth/auth.module';
import { CustomersModule } from '../customers/customers.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PaymentsModule } from '../payments/payments.module';
import { PricingModule } from '../pricing/pricing.module';
import { LoyaltyModule } from '../loyalty/loyalty.module';
import { AddOnsModule } from '../add-ons/add-ons.module';
import { FraudModule } from '../fraud/fraud.module';
import { AdminBookingsController } from './admin-bookings.controller';
import { BookingsController } from './bookings.controller';
import { BookingsExpiryScheduler } from './bookings-expiry.scheduler';
import { BookingsRemindersScheduler } from './bookings-reminders.scheduler';
import { BookingsService } from './bookings.service';

@Module({
  imports: [
    AdvancePaymentModule,
    AuthModule,
    CustomersModule,
    NotificationsModule,
    PricingModule,
    LoyaltyModule,
    AddOnsModule,
    FraudModule,
    forwardRef(() => PaymentsModule),
  ],
  controllers: [BookingsController, AdminBookingsController],
  providers: [BookingsService, BookingsExpiryScheduler, BookingsRemindersScheduler],
  exports: [BookingsService],
})
export class BookingsModule {}
