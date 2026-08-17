import { Body, Controller, ForbiddenException, Get, Patch } from '@nestjs/common';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { UpdateLoyaltySettingsDto } from './dto/update-loyalty-settings.dto';
import { LoyaltyService } from './loyalty.service';

@Controller('admin/loyalty-settings')
@AdminOnly()
export class LoyaltySettingsController {
  constructor(private loyaltyService: LoyaltyService) {}

  @Get()
  get() {
    return this.loyaltyService.getSettings();
  }

  @Patch()
  update(@Body() dto: UpdateLoyaltySettingsDto) {
    return this.loyaltyService.updateSettings(dto);
  }
}

@Controller('customers/me/loyalty-ledger')
export class CustomerLoyaltyLedgerController {
  constructor(private loyaltyService: LoyaltyService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    if (user.type !== 'customer') {
      throw new ForbiddenException('This action requires a customer account');
    }
    return this.loyaltyService.listLedgerForCustomer(user.id);
  }
}
