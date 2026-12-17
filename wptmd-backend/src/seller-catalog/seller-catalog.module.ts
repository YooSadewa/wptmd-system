import { Module } from '@nestjs/common';
import { SellerCatalogController } from './seller-catalog.controller.js';
import { SellerCatalogService } from './seller-catalog.service.js';

@Module({
  controllers: [SellerCatalogController],
  providers: [SellerCatalogService],
})
export class SellerCatalogModule {}
