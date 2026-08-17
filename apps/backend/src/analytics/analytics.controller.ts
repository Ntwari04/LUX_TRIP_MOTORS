import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { AnalyticsService } from './analytics.service';
import { CreateMaintenanceLogDto } from './dto/create-maintenance-log.dto';
import { QueryAnalyticsDto } from './dto/query-analytics.dto';

@Controller('admin/analytics')
@AdminOnly()
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get('fleet-utilization')
  getFleetUtilization(@Query() query: QueryAnalyticsDto) {
    return this.analyticsService.getFleetUtilization(query);
  }

  @Get('vehicle-profitability')
  getVehicleProfitability(@Query() query: QueryAnalyticsDto) {
    return this.analyticsService.getVehicleProfitability(query);
  }

  @Get('maintenance-alerts')
  getMaintenanceAlerts() {
    return this.analyticsService.getMaintenanceAlerts();
  }
}

@Controller('admin/vehicles/:vehicleId/maintenance-logs')
@AdminOnly()
export class MaintenanceLogsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get()
  list(@Param('vehicleId') vehicleId: string) {
    return this.analyticsService.listMaintenanceLogs(vehicleId);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Param('vehicleId') vehicleId: string, @Body() dto: CreateMaintenanceLogDto) {
    return this.analyticsService.createMaintenanceLog(vehicleId, user.id, dto);
  }
}
