import { Module } from '@nestjs/common';
import {
  CouponsController,
  LongRentalTiersController,
  PricingRulesController,
  SurgePricingRulesController,
} from './pricing.controller';
import { PricingService } from './pricing.service';

@Module({
  controllers: [CouponsController, LongRentalTiersController, PricingRulesController, SurgePricingRulesController],
  providers: [PricingService],
  exports: [PricingService],
})
export class PricingModule {}
