import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { createObserveModule } from '@nestjs/observe';
import { AdminAuthModule } from './admin-auth/admin-auth.module.js';
import { AdminSettingsModule } from './admin-settings/admin-settings.module.js';
import { AdminTablesModule } from './admin-tables/admin-tables.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PublicTablesModule } from './public-tables/public-tables.module.js';
import { SellerAuthModule } from './seller-auth/seller-auth.module.js';
import { SellerBillsModule } from './seller-bills/seller-bills.module.js';
import { SellerCatalogModule } from './seller-catalog/seller-catalog.module.js';
import { SellerOrdersModule } from './seller-orders/seller-orders.module.js';
import { SellerReportsModule } from './seller-reports/seller-reports.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'wptmd-backend',
    }),
    PrismaModule,
    AdminAuthModule,
    AdminTablesModule,
    AdminSettingsModule,
    PublicTablesModule,
    SellerAuthModule,
    SellerOrdersModule,
    SellerBillsModule,
    SellerReportsModule,
    SellerCatalogModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
