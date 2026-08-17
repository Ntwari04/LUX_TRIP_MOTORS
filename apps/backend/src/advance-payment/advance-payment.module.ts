import { Module } from '@nestjs/common';
import { AdvancePaymentSettingsController } from './advance-payment.controller';
import { AdvancePaymentService } from './advance-payment.service';

@Module({
  controllers: [AdvancePaymentSettingsController],
  providers: [AdvancePaymentService],
  exports: [AdvancePaymentService],
})
export class AdvancePaymentModule {}
