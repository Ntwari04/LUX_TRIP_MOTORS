import { Module } from '@nestjs/common';
import { CurrencyAdminController, CurrencyPublicController } from './currency.controller';
import { CurrencyService } from './currency.service';

@Module({
  controllers: [CurrencyPublicController, CurrencyAdminController],
  providers: [CurrencyService],
  exports: [CurrencyService],
})
export class CurrencyModule {}
