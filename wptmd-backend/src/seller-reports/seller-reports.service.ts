import { BadRequestException, Injectable } from '@nestjs/common';
import { PaymentMethod } from '../generated/prisma/client.js';
import {
  formatJakartaTime,
  getJakartaTodayDateString,
  parseJakartaDateRangeUtc,
} from '../common/order-bill.utils.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SellerReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDailyReport(dateParam?: string) {
    const targetDate =
      dateParam && dateParam.trim().length > 0
        ? dateParam.trim()
        : getJakartaTodayDateString();

    const range = parseJakartaDateRangeUtc(targetDate);
    if (!range) {
      throw new BadRequestException(
        'Format parameter date harus YYYY-MM-DD yang valid.',
      );
    }

    const payments = await this.prisma.payment.findMany({
      where: {
        paidAt: {
          gte: range.startUtc,
          lt: range.endUtc,
        },
      },
      include: {
        bill: {
          select: {
            id: true,
            publicId: true,
            tableId: true,
            customerName: true,
            status: true,
            table: { select: { number: true } },
          },
        },
      },
      orderBy: [{ paidAt: 'desc' }, { id: 'desc' }],
    });

    let cashTotal = 0;
    let cashCount = 0;
    let qrisTotal = 0;
    let qrisCount = 0;

    for (const payment of payments) {
      if (payment.method === PaymentMethod.cash) {
        cashTotal += payment.amount;
        cashCount += 1;
      } else {
        qrisTotal += payment.amount;
        qrisCount += 1;
      }
    }

    return {
      date: range.date,
      timezone: 'Asia/Jakarta',
      totalAmount: cashTotal + qrisTotal,
      paymentCount: payments.length,
      byMethod: {
        cash: {
          method: PaymentMethod.cash,
          totalAmount: cashTotal,
          count: cashCount,
        },
        qris_static: {
          method: PaymentMethod.qris_static,
          totalAmount: qrisTotal,
          count: qrisCount,
        },
      },
      payments: payments.map((p) => ({
        id: p.id,
        billId: p.billId,
        billPublicId: p.bill.publicId,
        billStatus: p.bill.status,
        tableId: p.bill.tableId,
        tableNumber: p.bill.table.number,
        customerName: p.bill.customerName,
        method: p.method,
        amount: p.amount,
        paidAt: p.paidAt.toISOString(),
        paidAtLabel: formatJakartaTime(p.paidAt),
      })),
    };
  }
}
