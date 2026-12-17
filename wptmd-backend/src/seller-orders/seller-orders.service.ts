import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BillStatus, OrderStatus } from '../generated/prisma/client.js';
import {
  computeOrderSubtotal,
  formatJakartaTime,
  mapOrderItemsHierarchy,
  shouldVoidBill,
  type BillOrderItemRecord,
  type MappedOrderItem,
} from '../common/order-bill.utils.js';
import { PrismaService } from '../prisma/prisma.service.js';

export type SellerOrderAction = 'accept' | 'reject' | 'deliver';

export interface SellerOrderDto {
  id: number;
  billId: number;
  billPublicId: string;
  billStatus: BillStatus;
  tableId: number;
  tableNumber: number;
  customerName: string;
  status: OrderStatus;
  note: string | null;
  subtotal: number;
  createdAt: string;
  createdAtLabel: string;
  acceptedAt: string | null;
  deliveredAt: string | null;
  items: MappedOrderItem[];
}

const ORDER_INCLUDE = {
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
  items: {
    orderBy: { id: 'asc' as const },
  },
};

type OrderWithRelations = {
  id: number;
  billId: number;
  status: OrderStatus;
  note: string | null;
  createdAt: Date;
  acceptedAt: Date | null;
  deliveredAt: Date | null;
  bill: {
    id: number;
    publicId: string;
    tableId: number;
    customerName: string;
    status: BillStatus;
    table: { number: number };
  };
  items: BillOrderItemRecord[];
};

const VALID_ORDER_STATUSES = new Set<string>(Object.values(OrderStatus));

export function mapSellerOrderToDto(order: OrderWithRelations): SellerOrderDto {
  const mappedItems = mapOrderItemsHierarchy(order.items);
  const subtotal = computeOrderSubtotal(order.status, mappedItems);

  return {
    id: order.id,
    billId: order.billId,
    billPublicId: order.bill.publicId,
    billStatus: order.bill.status,
    tableId: order.bill.tableId,
    tableNumber: order.bill.table.number,
    customerName: order.bill.customerName,
    status: order.status,
    note: order.note,
    subtotal,
    createdAt: order.createdAt.toISOString(),
    createdAtLabel: formatJakartaTime(order.createdAt),
    acceptedAt: order.acceptedAt ? order.acceptedAt.toISOString() : null,
    deliveredAt: order.deliveredAt ? order.deliveredAt.toISOString() : null,
    items: mappedItems,
  };
}

@Injectable()
export class SellerOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  private parseStatusFilter(statusParam?: string): OrderStatus[] {
    if (!statusParam || statusParam.trim().length === 0) {
      return [OrderStatus.pending, OrderStatus.accepted];
    }

    const tokens = statusParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (tokens.length === 0) {
      return [OrderStatus.pending, OrderStatus.accepted];
    }

    for (const token of tokens) {
      if (!VALID_ORDER_STATUSES.has(token)) {
        throw new BadRequestException(
          `Status pesanan "${token}" tidak valid.`,
        );
      }
    }

    return [...new Set(tokens)] as OrderStatus[];
  }

  async findOrders(statusParam?: string): Promise<SellerOrderDto[]> {
    const statuses = this.parseStatusFilter(statusParam);

    const orders = await this.prisma.order.findMany({
      where: { status: { in: statuses } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      include: ORDER_INCLUDE,
    });

    return orders.map((order) => mapSellerOrderToDto(order));
  }

  async updateOrderStatus(
    orderId: number,
    action: SellerOrderAction,
  ): Promise<{ order: SellerOrderDto; billStatus: BillStatus }> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          bill: {
            include: {
              payments: { select: { id: true } },
            },
          },
        },
      });

      if (!existing) {
        throw new NotFoundException('Pesanan tidak ditemukan.');
      }

      if (existing.bill.status !== BillStatus.open) {
        throw new ConflictException(
          'Status pesanan pada tagihan yang sudah ditutup atau dibatalkan tidak dapat diubah.',
        );
      }

      const expectedStatus =
        action === 'deliver' ? OrderStatus.accepted : OrderStatus.pending;

      if (existing.status !== expectedStatus) {
        throw new ConflictException(
          `Pesanan dengan status "${existing.status}" tidak dapat dilakukan aksi "${action}".`,
        );
      }

      const now = new Date();
      const nextStatus =
        action === 'accept'
          ? OrderStatus.accepted
          : action === 'deliver'
            ? OrderStatus.delivered
            : OrderStatus.rejected;

      const updated = await tx.order.updateMany({
        where: { id: orderId, status: expectedStatus },
        data: {
          status: nextStatus,
          ...(action === 'accept' ? { acceptedAt: now } : {}),
          ...(action === 'deliver' ? { deliveredAt: now } : {}),
        },
      });

      if (updated.count !== 1) {
        throw new ConflictException('Perubahan status pesanan tidak sah.');
      }

      let finalBillStatus: BillStatus = existing.bill.status;
      if (action === 'reject') {
        const billOrders = await tx.order.findMany({
          where: { billId: existing.billId },
          select: {
            status: true,
            items: {
              where: { parentItemId: null },
              select: { parentItemId: true, cancelledAt: true },
            },
          },
        });

        if (shouldVoidBill(billOrders, existing.bill.payments.length)) {
          await tx.bill.updateMany({
            where: { id: existing.billId, status: BillStatus.open },
            data: { status: BillStatus.void },
          });
          finalBillStatus = BillStatus.void;
        }
      }

      const refreshed = await tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: ORDER_INCLUDE,
      });

      return {
        order: mapSellerOrderToDto(refreshed),
        billStatus: finalBillStatus,
      };
    });
  }

  async cancelOrderItem(
    orderItemId: number,
  ): Promise<{ order: SellerOrderDto; billStatus: BillStatus }> {
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.orderItem.findUnique({
        where: { id: orderItemId },
        include: {
          parentItem: { select: { id: true, cancelledAt: true } },
          order: {
            include: {
              bill: {
                include: {
                  payments: { select: { id: true } },
                },
              },
            },
          },
        },
      });

      if (!item) {
        throw new NotFoundException('Item pesanan tidak ditemukan.');
      }

      if (item.order.bill.status !== BillStatus.open) {
        throw new ConflictException(
          'Item pada tagihan yang sudah ditutup atau dibatalkan tidak dapat dibatalkan.',
        );
      }

      if (item.order.status === OrderStatus.rejected) {
        throw new ConflictException(
          'Item pada pesanan yang sudah ditolak tidak dapat dibatalkan.',
        );
      }

      if (
        item.cancelledAt !== null ||
        (item.parentItem !== null && item.parentItem.cancelledAt !== null)
      ) {
        throw new ConflictException('Item ini sudah dibatalkan.');
      }

      const now = new Date();
      const cancelled = await tx.orderItem.updateMany({
        where: { id: orderItemId, cancelledAt: null },
        data: { cancelledAt: now },
      });

      if (cancelled.count !== 1) {
        throw new ConflictException('Item ini sudah dibatalkan.');
      }

      if (item.parentItemId === null) {
        await tx.orderItem.updateMany({
          where: { parentItemId: item.id, cancelledAt: null },
          data: { cancelledAt: now },
        });
      }

      const activeTopLevelCount = await tx.orderItem.count({
        where: {
          orderId: item.orderId,
          parentItemId: null,
          cancelledAt: null,
        },
      });

      if (
        activeTopLevelCount === 0 &&
        item.order.status === OrderStatus.pending
      ) {
        await tx.order.updateMany({
          where: { id: item.orderId, status: OrderStatus.pending },
          data: { status: OrderStatus.rejected },
        });
      }

      let finalBillStatus: BillStatus = item.order.bill.status;
      const billOrders = await tx.order.findMany({
        where: { billId: item.order.billId },
        select: {
          status: true,
          items: {
            where: { parentItemId: null },
            select: { parentItemId: true, cancelledAt: true },
          },
        },
      });

      if (shouldVoidBill(billOrders, item.order.bill.payments.length)) {
        await tx.bill.updateMany({
          where: { id: item.order.billId, status: BillStatus.open },
          data: { status: BillStatus.void },
        });
        finalBillStatus = BillStatus.void;
      }

      const refreshed = await tx.order.findUniqueOrThrow({
        where: { id: item.orderId },
        include: ORDER_INCLUDE,
      });

      return {
        order: mapSellerOrderToDto(refreshed),
        billStatus: finalBillStatus,
      };
    });
  }
}
