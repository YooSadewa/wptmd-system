import { describe, expect, it } from 'vitest';
import { BillStatus, OrderStatus } from '../generated/prisma/client.js';
import { formatJakartaTime, mapBillToDto } from './public-bill.utils.js';

describe('public-bill utils', () => {
  it('computes bill totals from accepted/delivered non-cancelled items only and subtracts payments', () => {
    const bill = mapBillToDto({
      publicId: '11111111-1111-1111-1111-111111111111',
      tableId: 4,
      customerName: 'Budi',
      status: BillStatus.open,
      table: { number: 4 },
      payments: [{ amount: 15000 }],
      orders: [
        {
          id: 1,
          status: OrderStatus.accepted,
          note: null,
          createdAt: new Date('2026-12-15T05:15:00Z'),
          items: [
            {
              id: 10,
              parentItemId: null,
              menuId: 1,
              toppingId: null,
              nameSnapshot: 'Pempek Kapal Selam',
              priceSnapshot: 15000,
              qty: 2,
              note: null,
              cancelledAt: null,
            },
            {
              id: 11,
              parentItemId: 10,
              menuId: null,
              toppingId: 101,
              nameSnapshot: 'Telur',
              priceSnapshot: 4000,
              qty: 2,
              note: null,
              cancelledAt: null,
            },
            {
              id: 12,
              parentItemId: null,
              menuId: 2,
              toppingId: null,
              nameSnapshot: 'Tekwan Palembang',
              priceSnapshot: 12000,
              qty: 1,
              note: null,
              cancelledAt: new Date('2026-12-15T05:16:00Z'),
            },
            {
              id: 13,
              parentItemId: 12,
              menuId: null,
              toppingId: 102,
              nameSnapshot: 'Kerupuk',
              priceSnapshot: 2000,
              qty: 1,
              note: null,
              cancelledAt: null,
            },
          ],
        },
        {
          id: 2,
          status: OrderStatus.pending,
          note: null,
          createdAt: new Date('2026-12-15T05:20:00Z'),
          items: [
            {
              id: 20,
              parentItemId: null,
              menuId: null,
              toppingId: 102,
              nameSnapshot: 'Kerupuk',
              priceSnapshot: 2000,
              qty: 3,
              note: null,
              cancelledAt: null,
            },
          ],
        },
        {
          id: 3,
          status: OrderStatus.rejected,
          note: null,
          createdAt: new Date('2026-12-15T05:25:00Z'),
          items: [
            {
              id: 30,
              parentItemId: null,
              menuId: 5,
              toppingId: null,
              nameSnapshot: 'Es Kacang Merah',
              priceSnapshot: 12000,
              qty: 1,
              note: null,
              cancelledAt: null,
            },
          ],
        },
      ],
    });

    // Order #1: (2 * 15000 + 2 * 4000) = 38000; cancelled parent #12 also zeroes child #13
    expect(bill.orders[0].subtotal).toBe(38000);
    // Order #2 (pending): subtotal calculated for order card, NOT included in bill.totalAmount
    expect(bill.orders[1].subtotal).toBe(6000);
    // Order #3 (rejected): subtotal 0
    expect(bill.orders[2].subtotal).toBe(0);

    expect(bill.totalAmount).toBe(38000);
    expect(bill.paidAmount).toBe(15000);
    expect(bill.remainingAmount).toBe(23000);
  });

  it('formats timestamps in Asia/Jakarta HH:mm', () => {
    expect(formatJakartaTime(new Date('2026-12-15T05:15:00Z'))).toBe('12:15');
  });
});
