import { BillStatus, OrderStatus } from '../generated/prisma/client.js';
import {
  computeBillTotals,
  computeOrderSubtotal,
  formatJakartaTime,
  mapOrderItemsHierarchy,
  type BillOrderItemRecord,
} from '../common/order-bill.utils.js';
import type {
  PublicBillDto,
  PublicBillOrderDto,
  PublicBillOrderItemDto,
  PublicBillToppingDto,
} from './public-tables.dto.js';

export type { BillOrderItemRecord };
export { formatJakartaTime };

export interface BillOrderRecord {
  id: number;
  status: OrderStatus;
  note: string | null;
  createdAt: Date;
  items: BillOrderItemRecord[];
}

export interface BillPaymentRecord {
  amount: number;
}

export interface BillRecordForDto {
  publicId: string;
  tableId: number;
  customerName: string;
  status: BillStatus;
  table: {
    number: number;
  };
  orders: BillOrderRecord[];
  payments: BillPaymentRecord[];
}

export function getTableBillCookieName(tableId: number): string {
  return `wptmd_bill_t_${tableId}`;
}

/**
 * Maps a persisted Bill (with ordered Orders, OrderItems, and Payments) into
 * the public bill DTO, calculating subtotals and totals strictly according to
 * business rules 5 & section 6.
 */
export function mapBillToDto(bill: BillRecordForDto): PublicBillDto {
  const sortedOrders = [...bill.orders].sort((a, b) => {
    const timeDiff = a.createdAt.getTime() - b.createdAt.getTime();
    return timeDiff !== 0 ? timeDiff : a.id - b.id;
  });

  const orderDtos: PublicBillOrderDto[] = sortedOrders.map((order, index) => {
    const mappedItems = mapOrderItemsHierarchy(order.items);

    const itemDtos: PublicBillOrderItemDto[] = mappedItems.map((item) => {
      const toppingDtos: PublicBillToppingDto[] = item.toppings.map((t) => ({
        id: t.id,
        nameSnapshot: t.nameSnapshot,
        priceSnapshot: t.priceSnapshot,
        qty: t.qty,
        isCancelled: t.isCancelled,
        subtotal: t.subtotal,
      }));

      return {
        id: item.id,
        kind: item.kind,
        nameSnapshot: item.nameSnapshot,
        priceSnapshot: item.priceSnapshot,
        qty: item.qty,
        note: item.note,
        isCancelled: item.isCancelled,
        subtotal: item.subtotal,
        toppings: toppingDtos,
      };
    });

    const orderSubtotal = computeOrderSubtotal(order.status, mappedItems);

    return {
      id: order.id,
      orderNumber: index + 1,
      status: order.status,
      note: order.note,
      createdAt: order.createdAt.toISOString(),
      createdAtLabel: formatJakartaTime(order.createdAt),
      subtotal: orderSubtotal,
      items: itemDtos,
    };
  });

  const totals = computeBillTotals(orderDtos, bill.payments);

  return {
    publicId: bill.publicId,
    tableId: bill.tableId,
    tableNumber: bill.table.number,
    customerName: bill.customerName,
    status: bill.status,
    totalAmount: totals.totalAmount,
    paidAmount: totals.paidAmount,
    remainingAmount: totals.remainingAmount,
    orders: orderDtos,
  };
}
