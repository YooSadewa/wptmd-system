import { Global, Module } from '@nestjs/common';
import { SellerAuthController } from './seller-auth.controller.js';
import { SellerAuthGuard } from './seller-auth.guard.js';
import { SellerAuthService } from './seller-auth.service.js';

@Global()
@Module({
  controllers: [SellerAuthController],
  providers: [SellerAuthService, SellerAuthGuard],
  exports: [SellerAuthService, SellerAuthGuard],
})
export class SellerAuthModule {}
