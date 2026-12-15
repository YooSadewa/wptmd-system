import { BillStatus, OrderStatus } from '../generated/prisma/client.js';
import type {
  PublicBillDto,
  PublicBillOrderDto,
  PublicBillOrderItemDto,
  PublicBillToppingDto,
} from './public-tables.dto.js';

export interface BillOrderItemRecord {
  id: number;
  parentItemId: number | null;
  menuId: number | null;
  toppingId: number | null;
  nameSnapshot: string;
  priceSnapshot: number;
  qty: number;
  note: string | null;
  cancelledAt: Date | null;
}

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

const jakartaTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function getTableBillCookieName(tableId: number): string {
  return `wptmd_bill_t_${tableId}`;
}

export function formatJakartaTime(date: Date): string {
  return jakartaTimeFormatter.format(date);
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
    const sortedItems = [...order.items].sort((a, b) => a.id - b.id);
    const childrenByParent = new Map<number, BillOrderItemRecord[]>();

    for (const item of sortedItems) {
      if (item.parentItemId !== null) {
        const list = childrenByParent.get(item.parentItemId) ?? [];
        list.push(item);
        childrenByParent.set(item.parentItemId, list);
      }
    }

    const topLevelItems = sortedItems.filter((item) => item.parentItemId === null);

    const itemDtos: PublicBillOrderItemDto[] = topLevelItems.map((item) => {
      const parentCancelled = item.cancelledAt !== null;
      const children = childrenByParent.get(item.id) ?? [];

      const toppingDtos: PublicBillToppingDto[] = children.map((child) => {
        const childCancelled = parentCancelled || child.cancelledAt !== null;
        return {
          id: child.id,
          nameSnapshot: child.nameSnapshot,
          priceSnapshot: child.priceSnapshot,
          qty: child.qty,
          isCancelled: childCancelled,
          subtotal: childCancelled ? 0 : child.priceSnapshot * child.qty,
        };
      });

      const baseSubtotal = parentCancelled ? 0 : item.priceSnapshot * item.qty;
      const toppingsSubtotal = toppingDtos.reduce((sum, t) => sum + t.subtotal, 0);

      return {
        id: item.id,
        kind: item.menuId !== null ? 'menu' : 'topping',
        nameSnapshot: item.nameSnapshot,
        priceSnapshot: item.priceSnapshot,
        qty: item.qty,
        note: item.note,
        isCancelled: parentCancelled,
        subtotal: baseSubtotal + toppingsSubtotal,
        toppings: toppingDtos,
      };
    });

    const orderSubtotal =
      order.status === OrderStatus.rejected
        ? 0
        : itemDtos.reduce((sum, item) => sum + item.subtotal, 0);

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

  // Rule 5: Total tagihan = jumlah item yang tidak dibatalkan pada pesanan accepted dan delivered.
  const totalAmount = orderDtos.reduce((sum, order) => {
    if (order.status === OrderStatus.accepted || order.status === OrderStatus.delivered) {
      return sum + order.subtotal;
    }
    return sum;
  }, 0);

  const paidAmount = bill.payments.reduce((sum, payment) => sum + payment.amount, 0);
  const remainingAmount = totalAmount - paidAmount;

  return {
    publicId: bill.publicId,
    tableId: bill.tableId,
    tableNumber: bill.table.number,
    customerName: bill.customerName,
    status: bill.status,
    totalAmount,
    paidAmount,
    remainingAmount,
    orders: orderDtos,
  };
}
