import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { AddOnsService } from './add-ons.service';
import { CreateAddOnDto } from './dto/create-add-on.dto';
import { UpdateAddOnDto } from './dto/update-add-on.dto';

@Controller('add-ons')
export class AddOnsPublicController {
  constructor(private addOnsService: AddOnsService) {}

  @Public()
  @Get()
  list() {
    return this.addOnsService.listActive();
  }
}

@Controller('admin/add-ons')
@AdminOnly()
export class AddOnsAdminController {
  constructor(private addOnsService: AddOnsService) {}

  @Get()
  list() {
    return this.addOnsService.listAllForAdmin();
  }

  @Post()
  create(@Body() dto: CreateAddOnDto) {
    return this.addOnsService.createAddOn(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAddOnDto) {
    return this.addOnsService.updateAddOn(id, dto);
  }
}
