import { Controller, Get, Param } from '@nestjs/common';
import { PublicTablesService } from './public-tables.service.js';

@Controller('public')
export class PublicTablesController {
  constructor(private readonly publicTablesService: PublicTablesService) {}

  @Get('m/:qrToken')
  async getMenuByQrToken(@Param('qrToken') qrToken: string) {
    return this.publicTablesService.getMenuByQrToken(qrToken);
  }
}
