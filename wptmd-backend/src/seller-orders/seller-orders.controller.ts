import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { SellerAuthGuard } from '../seller-auth/seller-auth.guard.js';
import { SellerOrdersService } from './seller-orders.service.js';

const updateOrderStatusSchema = z.object({
  action: z.enum(['accept', 'reject', 'deliver'], {
    message: 'Aksi harus berupa accept, reject, atau deliver.',
  }),
});

type UpdateOrderStatusDto = z.infer<typeof updateOrderStatusSchema>;

@Controller()
@UseGuards(SellerAuthGuard)
export class SellerOrdersController {
  constructor(private readonly sellerOrdersService: SellerOrdersService) {}

  @Get('orders')
  async findOrders(@Query('status') status?: string) {
    const orders = await this.sellerOrdersService.findOrders(status);
    return { orders };
  }

  @Patch('orders/:id')
  async updateOrderStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(updateOrderStatusSchema))
    body: UpdateOrderStatusDto,
  ) {
    return this.sellerOrdersService.updateOrderStatus(id, body.action);
  }

  @Post('order-items/:id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelOrderItem(@Param('id', ParseIntPipe) id: number) {
    return this.sellerOrdersService.cancelOrderItem(id);
  }
}
