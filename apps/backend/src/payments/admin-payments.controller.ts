import { Body, Controller, Param, Post } from '@nestjs/common';
import { AdminRole } from '@prisma/client';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateRefundDto } from './dto/create-refund.dto';
import { PaymentsService } from './payments.service';

/**
 * Discretionary refunds (goodwill, damage-cost adjustments, retrying a failed
 * automatic refund) are restricted to Super Admin — unlike the automatic
 * cancellation refund, this lets an admin refund an arbitrary amount, which
 * warrants a higher permission bar than routine booking/staff operations.
 */
@Controller('admin/payments')
@Roles(AdminRole.SUPER_ADMIN)
export class AdminPaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Post(':id/refund')
  refund(@CurrentUser() user: AuthUser, @Param('id') paymentId: string, @Body() dto: CreateRefundDto) {
    return this.paymentsService.initiateManualRefund(paymentId, dto.amount, dto.reason, user.id);
  }
}
