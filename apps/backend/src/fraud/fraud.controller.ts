import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { FraudService } from './fraud.service';
import { UpdateFraudSettingsDto } from './dto/update-fraud-settings.dto';

@Controller('admin/fraud-settings')
@AdminOnly()
export class FraudSettingsController {
  constructor(private fraudService: FraudService) {}

  @Get()
  get() {
    return this.fraudService.getSettings();
  }

  @Patch()
  update(@Body() dto: UpdateFraudSettingsDto) {
    return this.fraudService.updateSettings(dto);
  }
}

@Controller('admin/fraud-flags')
@AdminOnly()
export class FraudFlagsController {
  constructor(private fraudService: FraudService) {}

  @Get()
  list() {
    return this.fraudService.listFlags();
  }

  @Get('bookings')
  listFlaggedBookings() {
    return this.fraudService.listFlaggedBookings();
  }

  @Post('bookings/:bookingId/clear')
  clear(@Param('bookingId') bookingId: string) {
    return this.fraudService.clearFlag(bookingId);
  }
}
