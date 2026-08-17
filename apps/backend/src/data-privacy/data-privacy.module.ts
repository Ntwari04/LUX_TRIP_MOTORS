import { Module } from '@nestjs/common';
import {
  AdminDataDeletionController,
  CustomerDataDeletionController,
  CustomerDataExportController,
} from './data-privacy.controller';
import { DataPrivacyService } from './data-privacy.service';

@Module({
  controllers: [CustomerDataExportController, CustomerDataDeletionController, AdminDataDeletionController],
  providers: [DataPrivacyService],
})
export class DataPrivacyModule {}
