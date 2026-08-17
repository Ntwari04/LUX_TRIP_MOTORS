import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { Public } from '../common/decorators/public.decorator';
import { StorageService } from '../storage/storage.service';
import { CreateVehicleCategoryDto } from './dto/create-vehicle-category.dto';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { QueryVehiclesDto } from './dto/query-vehicles.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { VehiclesService } from './vehicles.service';

@Controller('vehicle-categories')
export class VehicleCategoriesController {
  constructor(private vehiclesService: VehiclesService) {}

  @Public()
  @Get()
  list() {
    return this.vehiclesService.listCategories();
  }

  @AdminOnly()
  @Post()
  create(@Body() dto: CreateVehicleCategoryDto) {
    return this.vehiclesService.createCategory(dto);
  }

  @AdminOnly()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.vehiclesService.deleteCategory(id);
  }
}

@Controller('vehicles')
export class VehiclesController {
  constructor(
    private vehiclesService: VehiclesService,
    private storageService: StorageService,
  ) {}

  @Public()
  @Get()
  list(@Query() query: QueryVehiclesDto) {
    return this.vehiclesService.list(query);
  }

  @AdminOnly()
  @Get('admin/all')
  listAllForAdmin() {
    return this.vehiclesService.listAllForAdmin();
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.vehiclesService.findOne(id);
  }

  @AdminOnly()
  @Post()
  create(@Body() dto: CreateVehicleDto) {
    return this.vehiclesService.create(dto);
  }

  @AdminOnly()
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateVehicleDto) {
    return this.vehiclesService.update(id, dto);
  }

  @AdminOnly()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.vehiclesService.retire(id);
  }

  @AdminOnly()
  @Post(':id/photos/upload-url')
  createPhotoUploadUrl(@Body('contentType') contentType: string) {
    return this.storageService.createPresignedUploadUrl('vehicles', contentType || 'image/jpeg');
  }

  @AdminOnly()
  @Post(':id/photos')
  addPhoto(@Param('id') id: string, @Body('url') url: string) {
    return this.vehiclesService.addPhoto(id, url);
  }

  @AdminOnly()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id/photos/:photoId')
  async removePhoto(@Param('id') id: string, @Param('photoId') photoId: string) {
    await this.vehiclesService.removePhoto(id, photoId);
  }
}
