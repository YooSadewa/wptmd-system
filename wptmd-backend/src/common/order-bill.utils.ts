import { OrderStatus } from '../generated/prisma/client.js';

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

export interface MappedOrderToppingItem {
  id: number;
  toppingId: number | null;
  nameSnapshot: string;
  priceSnapshot: number;
  qty: number;
  isCancelled: boolean;
  cancelledAt: Date | null;
  subtotal: number;
}

export interface MappedOrderItem {
  id: number;
  kind: 'menu' | 'topping';
  menuId: number | null;
  toppingId: number | null;
  nameSnapshot: string;
  priceSnapshot: number;
  qty: number;
  note: string | null;
  isCancelled: boolean;
  cancelledAt: Date | null;
  subtotal: number;
  toppings: MappedOrderToppingItem[];
}

const jakartaTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const jakartaDatePartsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function formatJakartaTime(date: Date): string {
  return jakartaTimeFormatter.format(date);
}

export function getJakartaTodayDateString(now: Date = new Date()): string {
  const parts = jakartaDatePartsFormatter.formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function parseJakartaDateRangeUtc(
  dateStr: string,
): { date: string; startUtc: Date; endUtc: Date } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  const normalized = `${match[1]}-${match[2]}-${match[3]}`;
  const startUtc = new Date(`${normalized}T00:00:00+07:00`);
  const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000);
  return { date: normalized, startUtc, endUtc };
}

export function mapOrderItemsHierarchy(
  items: BillOrderItemRecord[],
): MappedOrderItem[] {
  const sortedItems = [...items].sort((a, b) => a.id - b.id);
  const childrenByParent = new Map<number, BillOrderItemRecord[]>();

  for (const item of sortedItems) {
    if (item.parentItemId !== null) {
      const list = childrenByParent.get(item.parentItemId) ?? [];
      list.push(item);
      childrenByParent.set(item.parentItemId, list);
    }
  }

  const topLevelItems = sortedItems.filter((item) => item.parentItemId === null);

  return topLevelItems.map((item) => {
    const parentCancelled = item.cancelledAt !== null;
    const children = childrenByParent.get(item.id) ?? [];

    const toppings: MappedOrderToppingItem[] = children.map((child) => {
      const effectiveCancelledAt = parentCancelled
        ? (child.cancelledAt ?? item.cancelledAt)
        : child.cancelledAt;
      const childCancelled = effectiveCancelledAt !== null;
      return {
        id: child.id,
        toppingId: child.toppingId,
        nameSnapshot: child.nameSnapshot,
        priceSnapshot: child.priceSnapshot,
        qty: child.qty,
        isCancelled: childCancelled,
        cancelledAt: effectiveCancelledAt,
        subtotal: childCancelled ? 0 : child.priceSnapshot * child.qty,
      };
    });

    const baseSubtotal = parentCancelled ? 0 : item.priceSnapshot * item.qty;
    const toppingsSubtotal = toppings.reduce((sum, t) => sum + t.subtotal, 0);

    return {
      id: item.id,
      kind: item.menuId !== null ? 'menu' : 'topping',
      menuId: item.menuId,
      toppingId: item.toppingId,
      nameSnapshot: item.nameSnapshot,
      priceSnapshot: item.priceSnapshot,
      qty: item.qty,
      note: item.note,
      isCancelled: parentCancelled,
      cancelledAt: item.cancelledAt,
      subtotal: baseSubtotal + toppingsSubtotal,
      toppings,
    };
  });
}

export function computeOrderSubtotal(
  status: OrderStatus,
  mappedItems: MappedOrderItem[],
): number {
  if (status === OrderStatus.rejected) {
    return 0;
  }
  return mappedItems.reduce((sum, item) => sum + item.subtotal, 0);
}

/**
 * Rule 5: Total tagihan = jumlah item yang tidak dibatalkan pada pesanan accepted dan delivered.
 * Sisa = total - jumlah pembayaran. Sisa negatif ditampilkan sebagai kembalian.
 */
export function computeBillTotals(
  orders: Array<{ status: OrderStatus; subtotal: number }>,
  payments: Array<{ amount: number }>,
): {
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  changeAmount: number;
} {
  const totalAmount = orders.reduce((sum, order) => {
    if (
      order.status === OrderStatus.accepted ||
      order.status === OrderStatus.delivered
    ) {
      return sum + order.subtotal;
    }
    return sum;
  }, 0);

  const paidAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const remainingAmount = totalAmount - paidAmount;
  const changeAmount = remainingAmount < 0 ? Math.abs(remainingAmount) : 0;

  return {
    totalAmount,
    paidAmount,
    remainingAmount,
    changeAmount,
  };
}

/**
 * Rule 4: Tagihan menjadi `void` jika semua pesanannya ditolak/dibatalkan dan belum ada pembayaran.
 */
export function shouldVoidBill(
  orders: Array<{
    status: OrderStatus;
    items: Array<{ parentItemId: number | null; cancelledAt: Date | null }>;
  }>,
  paymentCount: number,
): boolean {
  if (paymentCount > 0 || orders.length === 0) {
    return false;
  }

  return orders.every((order) => {
    if (order.status === OrderStatus.rejected) {
      return true;
    }
    const topLevelItems = order.items.filter((i) => i.parentItemId === null);
    return (
      topLevelItems.length > 0 &&
      topLevelItems.every((i) => i.cancelledAt !== null)
    );
  });
}
