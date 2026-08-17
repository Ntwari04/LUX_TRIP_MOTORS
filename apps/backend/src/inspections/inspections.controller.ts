import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { StorageService } from '../storage/storage.service';
import { CreateChecklistItemDto } from './dto/create-checklist-item.dto';
import { CreateInspectionRecordDto } from './dto/create-inspection-record.dto';
import { InspectionsService } from './inspections.service';

@Controller('admin/inspection-checklist-items')
@AdminOnly()
export class InspectionChecklistController {
  constructor(private inspectionsService: InspectionsService) {}

  @Get()
  list() {
    return this.inspectionsService.listChecklistItems();
  }

  @Post()
  create(@Body() dto: CreateChecklistItemDto) {
    return this.inspectionsService.createChecklistItem(dto);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.inspectionsService.deleteChecklistItem(id);
  }
}

@Controller('admin/bookings/:bookingId/inspections')
@AdminOnly()
export class InspectionRecordsController {
  constructor(
    private inspectionsService: InspectionsService,
    private storageService: StorageService,
  ) {}

  @Get()
  list(@Param('bookingId') bookingId: string) {
    return this.inspectionsService.listForBooking(bookingId);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Param('bookingId') bookingId: string, @Body() dto: CreateInspectionRecordDto) {
    return this.inspectionsService.createRecord(bookingId, user.id, dto);
  }

  @Post('photos/upload-url')
  createPhotoUploadUrl(@Body('contentType') contentType: string) {
    return this.storageService.createPresignedUploadUrl('inspections', contentType || 'image/jpeg');
  }
}
