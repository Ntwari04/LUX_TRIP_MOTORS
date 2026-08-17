import { Controller, Get } from '@nestjs/common';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { DashboardService } from './dashboard.service';

@Controller('admin/dashboard')
@AdminOnly()
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get()
  getSummary() {
    return this.dashboardService.getSummary();
  }
}
