import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BillStatus,
  OrderStatus,
  PaymentMethod,
} from '../generated/prisma/client.js';
import {
  computeBillTotals,
  computeOrderSubtotal,
  formatJakartaTime,
  mapOrderItemsHierarchy,
  type BillOrderItemRecord,
  type MappedOrderItem,
} from '../common/order-bill.utils.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface SellerBillPaymentDto {
  id: number;
  method: PaymentMethod;
  amount: number;
  recordedBy: number;
  paidAt: string;
  paidAtLabel: string;
}

export interface SellerBillOrderDto {
  id: number;
  orderNumber: number;
  status: OrderStatus;
  note: string | null;
  subtotal: number;
  createdAt: string;
  createdAtLabel: string;
  items: MappedOrderItem[];
}

export interface SellerBillSummaryDto {
  id: number;
  publicId: string;
  tableId: number;
  tableNumber: number;
  customerName: string;
  status: BillStatus;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  changeAmount: number;
  hasPendingOrders: boolean;
  orderCount: number;
  createdAt: string;
  closedAt: string | null;
}

export interface SellerBillDetailDto extends SellerBillSummaryDto {
  orders: SellerBillOrderDto[];
  payments: SellerBillPaymentDto[];
}

const BILL_INCLUDE = {
  table: { select: { number: true } },
  orders: {
    orderBy: [{ createdAt: 'asc' as const }, { id: 'asc' as const }],
    include: {
      items: {
        orderBy: { id: 'asc' as const },
      },
    },
  },
  payments: {
    orderBy: [{ paidAt: 'asc' as const }, { id: 'asc' as const }],
  },
};

type BillWithRelations = {
  id: number;
  publicId: string;
  tableId: number;
  customerName: string;
  status: BillStatus;
  createdAt: Date;
  closedAt: Date | null;
  table: { number: number };
  orders: Array<{
    id: number;
    status: OrderStatus;
    note: string | null;
    createdAt: Date;
    items: BillOrderItemRecord[];
  }>;
  payments: Array<{
    id: number;
    method: PaymentMethod;
    amount: number;
    recordedBy: number;
    paidAt: Date;
  }>;
};

const VALID_BILL_STATUSES = new Set<string>(Object.values(BillStatus));

function mapBillDetail(bill: BillWithRelations): SellerBillDetailDto {
  const sortedOrders = [...bill.orders].sort((a, b) => {
    const timeDiff = a.createdAt.getTime() - b.createdAt.getTime();
    return timeDiff !== 0 ? timeDiff : a.id - b.id;
  });

  const orders: SellerBillOrderDto[] = sortedOrders.map((order, index) => {
    const mappedItems = mapOrderItemsHierarchy(order.items);
    const subtotal = computeOrderSubtotal(order.status, mappedItems);

    return {
      id: order.id,
      orderNumber: index + 1,
      status: order.status,
      note: order.note,
      subtotal,
      createdAt: order.createdAt.toISOString(),
      createdAtLabel: formatJakartaTime(order.createdAt),
      items: mappedItems,
    };
  });

  const totals = computeBillTotals(orders, bill.payments);
  const hasPendingOrders = orders.some(
    (order) => order.status === OrderStatus.pending,
  );

  const payments: SellerBillPaymentDto[] = bill.payments.map((payment) => ({
    id: payment.id,
    method: payment.method,
    amount: payment.amount,
    recordedBy: payment.recordedBy,
    paidAt: payment.paidAt.toISOString(),
    paidAtLabel: formatJakartaTime(payment.paidAt),
  }));

  return {
    id: bill.id,
    publicId: bill.publicId,
    tableId: bill.tableId,
    tableNumber: bill.table.number,
    customerName: bill.customerName,
    status: bill.status,
    totalAmount: totals.totalAmount,
    paidAmount: totals.paidAmount,
    remainingAmount: totals.remainingAmount,
    changeAmount: totals.changeAmount,
    hasPendingOrders,
    orderCount: orders.length,
    createdAt: bill.createdAt.toISOString(),
    closedAt: bill.closedAt ? bill.closedAt.toISOString() : null,
    orders,
    payments,
  };
}

@Injectable()
export class SellerBillsService {
  constructor(private readonly prisma: PrismaService) {}

  private parseStatusFilter(statusParam?: string): BillStatus[] {
    if (!statusParam || statusParam.trim().length === 0) {
      return [BillStatus.open];
    }

    const tokens = statusParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (tokens.length === 0) {
      return [BillStatus.open];
    }

    for (const token of tokens) {
      if (!VALID_BILL_STATUSES.has(token)) {
        throw new BadRequestException(
          `Status tagihan "${token}" tidak valid.`,
        );
      }
    }

    return [...new Set(tokens)] as BillStatus[];
  }

  async findBills(statusParam?: string): Promise<SellerBillSummaryDto[]> {
    const statuses = this.parseStatusFilter(statusParam);
    const bills = await this.prisma.bill.findMany({
      where: { status: { in: statuses } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      include: BILL_INCLUDE,
    });

    return bills.map((bill) => {
      const detail = mapBillDetail(bill);
      const { orders: _orders, payments: _payments, ...summary } = detail;
      return summary;
    });
  }

  async findBillById(billId: number): Promise<SellerBillDetailDto> {
    const bill = await this.prisma.bill.findUnique({
      where: { id: billId },
      include: BILL_INCLUDE,
    });

    if (!bill) {
      throw new NotFoundException('Tagihan tidak ditemukan.');
    }

    return mapBillDetail(bill);
  }

  async recordPayment(
    billId: number,
    sellerUserId: number,
    input: { method: PaymentMethod; amount: number },
  ): Promise<{ payment: SellerBillPaymentDto; bill: SellerBillDetailDto }> {
    return this.prisma.$transaction(async (tx) => {
      const bill = await tx.bill.findUnique({
        where: { id: billId },
        select: { id: true, status: true },
      });

      if (!bill) {
        throw new NotFoundException('Tagihan tidak ditemukan.');
      }

      if (bill.status !== BillStatus.open) {
        throw new ConflictException(
          'Pembayaran hanya dapat dicatat pada tagihan yang masih terbuka.',
        );
      }

      const createdPayment = await tx.payment.create({
        data: {
          billId,
          method: input.method,
          amount: input.amount,
          recordedBy: sellerUserId,
          paidAt: new Date(),
        },
      });

      const refreshed = await tx.bill.findUniqueOrThrow({
        where: { id: billId },
        include: BILL_INCLUDE,
      });

      return {
        payment: {
          id: createdPayment.id,
          method: createdPayment.method,
          amount: createdPayment.amount,
          recordedBy: createdPayment.recordedBy,
          paidAt: createdPayment.paidAt.toISOString(),
          paidAtLabel: formatJakartaTime(createdPayment.paidAt),
        },
        bill: mapBillDetail(refreshed),
      };
    });
  }

  async closeBill(billId: number): Promise<{ bill: SellerBillDetailDto }> {
    return this.prisma.$transaction(async (tx) => {
      const bill = await tx.bill.findUnique({
        where: { id: billId },
        include: BILL_INCLUDE,
      });

      if (!bill) {
        throw new NotFoundException('Tagihan tidak ditemukan.');
      }

      if (bill.status !== BillStatus.open) {
        throw new ConflictException('Tagihan sudah ditutup atau dibatalkan.');
      }

      const detail = mapBillDetail(bill);
      if (detail.hasPendingOrders) {
        throw new ConflictException(
          'Masih ada pesanan baru yang belum diproses untuk tagihan ini.',
        );
      }

      if (detail.remainingAmount > 0) {
        throw new ConflictException(
          `Sisa tagihan masih Rp${detail.remainingAmount}. Catat pembayaran terlebih dahulu.`,
        );
      }

      const updated = await tx.bill.updateMany({
        where: { id: billId, status: BillStatus.open },
        data: {
          status: BillStatus.closed,
          closedAt: new Date(),
        },
      });

      if (updated.count !== 1) {
        throw new ConflictException('Tagihan sudah ditutup atau dibatalkan.');
      }

      const refreshed = await tx.bill.findUniqueOrThrow({
        where: { id: billId },
        include: BILL_INCLUDE,
      });

      return { bill: mapBillDetail(refreshed) };
    });
  }
}
