import { Module } from '@nestjs/common';
import { SellerBillsController } from './seller-bills.controller.js';
import { SellerBillsService } from './seller-bills.service.js';

@Module({
  controllers: [SellerBillsController],
  providers: [SellerBillsService],
})
export class SellerBillsModule {}
