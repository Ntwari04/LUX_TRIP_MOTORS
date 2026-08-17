import { Body, Controller, Get, Patch } from '@nestjs/common';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { AdvancePaymentService } from './advance-payment.service';
import { UpdateAdvancePaymentSettingsDto } from './dto/update-advance-payment-settings.dto';

@Controller('admin/advance-payment-settings')
@AdminOnly()
export class AdvancePaymentSettingsController {
  constructor(private advancePaymentService: AdvancePaymentService) {}

  @Get()
  get() {
    return this.advancePaymentService.getSettings();
  }

  @Patch()
  update(@Body() dto: UpdateAdvancePaymentSettingsDto) {
    return this.advancePaymentService.updateSettings(dto);
  }
}
