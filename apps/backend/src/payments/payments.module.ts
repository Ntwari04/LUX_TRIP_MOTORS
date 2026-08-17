import { forwardRef, Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { FraudModule } from '../fraud/fraud.module';
import { AdminPaymentsController } from './admin-payments.controller';
import { FlutterwaveClient } from './flutterwave.client';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  imports: [NotificationsModule, FraudModule, forwardRef(() => BookingsModule)],
  controllers: [PaymentsController, AdminPaymentsController],
  providers: [PaymentsService, FlutterwaveClient],
  exports: [PaymentsService],
})
export class PaymentsModule {}
