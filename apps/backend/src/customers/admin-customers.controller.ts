import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { IdVerificationStatus } from '@prisma/client';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { CustomersService } from './customers.service';
import { SetIdVerificationDto } from './dto/set-id-verification.dto';

@Controller('admin/customers')
@AdminOnly()
export class AdminCustomersController {
  constructor(private customersService: CustomersService) {}

  @Get()
  list(@Query('idVerificationStatus') idVerificationStatus?: IdVerificationStatus) {
    return this.customersService.listForAdmin(idVerificationStatus);
  }

  @Patch(':id/id-verification')
  setIdVerification(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: SetIdVerificationDto) {
    return this.customersService.setIdVerification(id, user.id, dto.status, dto.reason);
  }
}
