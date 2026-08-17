import { Body, Controller, ForbiddenException, Get, Patch, Post } from '@nestjs/common';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { StorageService } from '../storage/storage.service';
import { CustomersService } from './customers.service';
import { UpdateCustomerProfileDto } from './dto/update-customer-profile.dto';

@Controller('customers')
export class CustomersController {
  constructor(
    private customersService: CustomersService,
    private storageService: StorageService,
  ) {}

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    this.assertCustomer(user);
    return this.customersService.findById(user.id);
  }

  @Patch('me')
  updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdateCustomerProfileDto) {
    this.assertCustomer(user);
    return this.customersService.updateProfile(user.id, dto);
  }

  @Post('me/id-document/upload-url')
  createIdUploadUrl(@CurrentUser() user: AuthUser, @Body('contentType') contentType: string) {
    this.assertCustomer(user);
    return this.storageService.createPresignedUploadUrl('customer-ids', contentType || 'image/jpeg');
  }

  @Post('me/id-document')
  submitIdDocument(@CurrentUser() user: AuthUser, @Body('url') url: string) {
    this.assertCustomer(user);
    return this.customersService.submitIdDocument(user.id, url);
  }

  private assertCustomer(user: AuthUser) {
    if (user.type !== 'customer') {
      throw new ForbiddenException('This action requires a customer account');
    }
  }
}
