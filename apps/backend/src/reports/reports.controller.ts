import { Controller, Get, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { AdminOnly } from '../common/decorators/admin-only.decorator';
import { QueryReportDto } from './dto/query-report.dto';
import { ReportsService } from './reports.service';

@Controller('admin/reports')
@AdminOnly()
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('bookings')
  getSummary(@Query() query: QueryReportDto) {
    return this.reportsService.getSummary(query);
  }

  @Get('bookings/export')
  async exportCsv(@Query() query: QueryReportDto, @Res() res: Response) {
    const csv = await this.reportsService.exportCsv(query);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="bookings-report.csv"');
    res.send(csv);
  }
}
