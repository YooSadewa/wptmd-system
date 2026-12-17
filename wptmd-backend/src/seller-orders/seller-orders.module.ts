import { Module } from '@nestjs/common';
import { SellerOrdersController } from './seller-orders.controller.js';
import { SellerOrdersService } from './seller-orders.service.js';

@Module({
  controllers: [SellerOrdersController],
  providers: [SellerOrdersService],
})
export class SellerOrdersModule {}
