import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PaymentMethod } from '../generated/prisma/client.js';
import {
  SellerAuthGuard,
  type SellerRequest,
} from '../seller-auth/seller-auth.guard.js';
import { SellerBillsService } from './seller-bills.service.js';

const recordPaymentSchema = z.object({
  method: z.enum([PaymentMethod.cash, PaymentMethod.qris_static], {
    message: 'Metode pembayaran harus cash atau qris_static.',
  }),
  amount: z
    .number({ message: 'Nominal pembayaran harus berupa angka.' })
    .int('Nominal pembayaran harus bilangan bulat rupiah.')
    .positive('Nominal pembayaran harus lebih dari 0.')
    .max(100_000_000, 'Nominal pembayaran terlalu besar.'),
});

type RecordPaymentDto = z.infer<typeof recordPaymentSchema>;

@Controller('bills')
@UseGuards(SellerAuthGuard)
export class SellerBillsController {
  constructor(private readonly sellerBillsService: SellerBillsService) {}

  @Get()
  async findBills(@Query('status') status?: string) {
    const bills = await this.sellerBillsService.findBills(status);
    return { bills };
  }

  @Get(':id')
  async findBillById(@Param('id', ParseIntPipe) id: number) {
    const bill = await this.sellerBillsService.findBillById(id);
    return { bill };
  }

  @Post(':id/payments')
  async recordPayment(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: SellerRequest,
    @Body(new ZodValidationPipe(recordPaymentSchema)) body: RecordPaymentDto,
  ) {
    return this.sellerBillsService.recordPayment(id, req.sellerUser!.id, body);
  }

  @Post(':id/close')
  @HttpCode(HttpStatus.OK)
  async closeBill(@Param('id', ParseIntPipe) id: number) {
    return this.sellerBillsService.closeBill(id);
  }
}
