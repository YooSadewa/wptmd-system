import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { SellerAuthGuard } from '../seller-auth/seller-auth.guard.js';
import { SellerReportsService } from './seller-reports.service.js';

@Controller('reports')
@UseGuards(SellerAuthGuard)
export class SellerReportsController {
  constructor(private readonly sellerReportsService: SellerReportsService) {}

  @Get('daily')
  async getDailyReport(@Query('date') date?: string) {
    return this.sellerReportsService.getDailyReport(date);
  }
}
