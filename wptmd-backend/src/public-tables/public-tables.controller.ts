import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  createPublicOrderSchema,
  type CreatePublicOrderDto,
} from './public-tables.dto.js';
import { PublicTablesService } from './public-tables.service.js';

const BILL_COOKIE_TTL_MS = 24 * 60 * 60 * 1000;

@Controller('public')
export class PublicTablesController {
  constructor(private readonly publicTablesService: PublicTablesService) {}

  @Get('m/:qrToken')
  async getMenuByQrToken(
    @Param('qrToken') qrToken: string,
    @Req() req: Request,
  ) {
    return this.publicTablesService.getMenuByQrToken(
      qrToken,
      req.cookies as Record<string, unknown> | undefined,
    );
  }

  @Post('m/:qrToken/orders')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  async createOrder(
    @Param('qrToken') qrToken: string,
    @Body(new ZodValidationPipe(createPublicOrderSchema))
    body: CreatePublicOrderDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.publicTablesService.createOrder(
      qrToken,
      body,
      req.cookies as Record<string, unknown> | undefined,
    );

    if (result.setCookieToken) {
      res.cookie(result.cookieName, result.setCookieToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: BILL_COOKIE_TTL_MS,
      });
    }

    res.status(result.duplicated ? HttpStatus.OK : HttpStatus.CREATED);

    return {
      duplicated: result.duplicated,
      order: result.order,
      bill: result.bill,
    };
  }

  @Get('m/:qrToken/bill')
  async getBillByQrToken(
    @Param('qrToken') qrToken: string,
    @Req() req: Request,
  ) {
    return this.publicTablesService.getBillByQrToken(
      qrToken,
      req.cookies as Record<string, unknown> | undefined,
    );
  }
}
