import { Module } from '@nestjs/common';
import { AdminTablesController } from './admin-tables.controller.js';
import { AdminTablesService } from './admin-tables.service.js';

@Module({
  controllers: [AdminTablesController],
  providers: [AdminTablesService],
})
export class AdminTablesModule {}
