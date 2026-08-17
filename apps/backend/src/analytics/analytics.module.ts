import { Module } from '@nestjs/common';
import { AnalyticsController, MaintenanceLogsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';

@Module({
  controllers: [AnalyticsController, MaintenanceLogsController],
  providers: [AnalyticsService],
})
export class AnalyticsModule {}
