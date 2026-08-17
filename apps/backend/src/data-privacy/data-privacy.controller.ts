import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { DataDeletionRequestStatus } from '@prisma/client';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { DataPrivacyService } from './data-privacy.service';
import { ResolveDataDeletionRequestDto } from './dto/resolve-data-deletion-request.dto';

function assertCustomer(user: AuthUser) {
  if (user.type !== 'customer') {
    throw new ForbiddenException('This action requires a customer account');
  }
}

@Controller('customers/me/data-export')
export class CustomerDataExportController {
  constructor(private dataPrivacyService: DataPrivacyService) {}

  @Get()
  export(@CurrentUser() user: AuthUser) {
    assertCustomer(user);
    return this.dataPrivacyService.exportCustomerData(user.id);
  }
}

@Controller('customers/me/data-deletion-request')
export class CustomerDataDeletionController {
  constructor(private dataPrivacyService: DataPrivacyService) {}

  @Get()
  getMine(@CurrentUser() user: AuthUser) {
    assertCustomer(user);
    return this.dataPrivacyService.getMyLatestRequest(user.id);
  }

  @Post()
  request(@CurrentUser() user: AuthUser) {
    assertCustomer(user);
    return this.dataPrivacyService.requestDeletion(user.id);
  }
}

@Controller('admin/data-deletion-requests')
@AdminOnly()
export class AdminDataDeletionController {
  constructor(private dataPrivacyService: DataPrivacyService) {}

  @Get()
  list(@Query('status') status?: DataDeletionRequestStatus) {
    return this.dataPrivacyService.listForAdmin(status);
  }

  @Patch(':id')
  resolve(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ResolveDataDeletionRequestDto) {
    return this.dataPrivacyService.resolve(id, user.id, dto.status, dto.adminNote);
  }
}
