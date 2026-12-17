import { describe, expect, it } from 'vitest';
import { OrderStatus } from '../generated/prisma/client.js';
import {
  computeBillTotals,
  getJakartaTodayDateString,
  parseJakartaDateRangeUtc,
  shouldVoidBill,
} from './order-bill.utils.js';

describe('order-bill utils', () => {
  it('computes Jakarta date strings and UTC day boundaries accurately', () => {
    // 2026-12-17T18:00:00Z is 2026-12-18 01:00:00 in Asia/Jakarta (UTC+7)
    expect(getJakartaTodayDateString(new Date('2026-12-17T18:00:00Z'))).toBe(
      '2026-12-18',
    );

    const range = parseJakartaDateRangeUtc('2026-12-18');
    expect(range).not.toBeNull();
    expect(range!.startUtc.toISOString()).toBe('2026-12-17T17:00:00.000Z');
    expect(range!.endUtc.toISOString()).toBe('2026-12-18T17:00:00.000Z');

    expect(parseJakartaDateRangeUtc('2026-02-30')).toBeNull();
    expect(parseJakartaDateRangeUtc('18-12-2026')).toBeNull();
  });

  it('calculates overpayment changeAmount when paidAmount exceeds totalAmount', () => {
    const totals = computeBillTotals(
      [{ status: OrderStatus.delivered, subtotal: 30000 }],
      [{ amount: 50000 }],
    );

    expect(totals.totalAmount).toBe(30000);
    expect(totals.paidAmount).toBe(50000);
    expect(totals.remainingAmount).toBe(-20000);
    expect(totals.changeAmount).toBe(20000);
  });

  it('determines void eligibility strictly according to Rule 4', () => {
    const now = new Date();

    expect(
      shouldVoidBill(
        [
          { status: OrderStatus.rejected, items: [] },
          {
            status: OrderStatus.accepted,
            items: [{ parentItemId: null, cancelledAt: now }],
          },
        ],
        0,
      ),
    ).toBe(true);

    // Still has an uncancelled item
    expect(
      shouldVoidBill(
        [
          {
            status: OrderStatus.accepted,
            items: [
              { parentItemId: null, cancelledAt: now },
              { parentItemId: null, cancelledAt: null },
            ],
          },
        ],
        0,
      ),
    ).toBe(false);

    // Payment already recorded -> never void
    expect(
      shouldVoidBill([{ status: OrderStatus.rejected, items: [] }], 1),
    ).toBe(false);
  });
});
