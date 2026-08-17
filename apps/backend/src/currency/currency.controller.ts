import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { CurrencyService } from './currency.service';
import { UpsertCurrencyRateDto } from './dto/upsert-currency-rate.dto';

@Controller('currencies')
export class CurrencyPublicController {
  constructor(private currencyService: CurrencyService) {}

  /** Active display exchange rates only — the customer site converts prices client-side for browsing. */
  @Public()
  @Get()
  list() {
    return this.currencyService.listActive();
  }
}

@Controller('admin/currencies')
@AdminOnly()
export class CurrencyAdminController {
  constructor(private currencyService: CurrencyService) {}

  @Get()
  list() {
    return this.currencyService.listAllForAdmin();
  }

  /** One rate per currency code — posting again for the same code updates it instead of duplicating. */
  @Post()
  upsert(@Body() dto: UpsertCurrencyRateDto) {
    return this.currencyService.upsertRate(dto);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.currencyService.deleteRate(id);
  }
}
