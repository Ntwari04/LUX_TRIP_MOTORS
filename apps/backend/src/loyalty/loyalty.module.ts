import { Module } from '@nestjs/common';
import { CustomerLoyaltyLedgerController, LoyaltySettingsController } from './loyalty.controller';
import { LoyaltyService } from './loyalty.service';

@Module({
  controllers: [LoyaltySettingsController, CustomerLoyaltyLedgerController],
  providers: [LoyaltyService],
  exports: [LoyaltyService],
})
export class LoyaltyModule {}
