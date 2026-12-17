import { Module } from '@nestjs/common';
import { SellerReportsController } from './seller-reports.controller.js';
import { SellerReportsService } from './seller-reports.service.js';

@Module({
  controllers: [SellerReportsController],
  providers: [SellerReportsService],
})
export class SellerReportsModule {}
