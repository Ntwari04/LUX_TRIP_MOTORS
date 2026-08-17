import { Body, Controller, Headers, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('webhook/flutterwave')
  async handleFlutterwaveWebhook(@Body() body: any, @Headers('verif-hash') verifHash: string | undefined) {
    await this.paymentsService.processFlutterwaveWebhook(body, verifHash);
    return { received: true };
  }
}
