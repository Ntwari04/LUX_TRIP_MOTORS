import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { CreateLongRentalTierDto } from './dto/create-long-rental-tier.dto';
import { CreatePricingRuleDto } from './dto/create-pricing-rule.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';
import { UpsertSurgePricingRuleDto } from './dto/upsert-surge-pricing-rule.dto';
import { PricingService } from './pricing.service';

@Controller('admin/coupons')
@AdminOnly()
export class CouponsController {
  constructor(private pricingService: PricingService) {}

  @Get()
  list() {
    return this.pricingService.listCoupons();
  }

  @Post()
  create(@Body() dto: CreateCouponDto) {
    return this.pricingService.createCoupon(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCouponDto) {
    return this.pricingService.updateCoupon(id, dto);
  }
}

@Controller('admin/long-rental-tiers')
@AdminOnly()
export class LongRentalTiersController {
  constructor(private pricingService: PricingService) {}

  @Get()
  list() {
    return this.pricingService.listLongRentalTiers();
  }

  @Post()
  create(@Body() dto: CreateLongRentalTierDto) {
    return this.pricingService.createLongRentalTier(dto);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.pricingService.deleteLongRentalTier(id);
  }
}

@Controller('admin/pricing-rules')
@AdminOnly()
export class PricingRulesController {
  constructor(private pricingService: PricingService) {}

  @Get()
  list() {
    return this.pricingService.listPricingRules();
  }

  @Post()
  create(@Body() dto: CreatePricingRuleDto) {
    return this.pricingService.createPricingRule(dto);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.pricingService.deletePricingRule(id);
  }
}

@Controller('admin/surge-pricing-rules')
@AdminOnly()
export class SurgePricingRulesController {
  constructor(private pricingService: PricingService) {}

  @Get()
  list() {
    return this.pricingService.listSurgePricingRules();
  }

  /** One rule per category — posting for a category that already has a rule updates it. */
  @Post()
  upsert(@Body() dto: UpsertSurgePricingRuleDto) {
    return this.pricingService.upsertSurgePricingRule(dto);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.pricingService.deleteSurgePricingRule(id);
  }
}
