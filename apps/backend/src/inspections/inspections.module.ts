import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module';
import { InspectionChecklistController, InspectionRecordsController } from './inspections.controller';
import { InspectionsService } from './inspections.service';

@Module({
  imports: [StorageModule],
  controllers: [InspectionChecklistController, InspectionRecordsController],
  providers: [InspectionsService],
})
export class InspectionsModule {}
