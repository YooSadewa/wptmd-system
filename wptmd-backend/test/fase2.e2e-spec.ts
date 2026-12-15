import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedDatabase } from '../prisma/seed.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { BillStatus, OrderStatus, PaymentMethod, UserRole } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Fase 2 — Web pelanggan (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const testPrefix = `f2-${Date.now()}`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
    await seedDatabase(prisma);
  });

  afterAll(async () => {
    const testOrders = await prisma.order.findMany({
      where: { idempotencyKey: { startsWith: testPrefix } },
      select: { billId: true },
    });
    const billIds = [...new Set(testOrders.map((o) => o.billId))];
    if (billIds.length > 0) {
      await prisma.payment.deleteMany({ where: { billId: { in: billIds } } });
      await prisma.order.deleteMany({ where: { billId: { in: billIds } } });
      await prisma.bill.deleteMany({ where: { id: { in: billIds } } });
    }
    await app.close();
  });

  it('separates bills per device on the same table, enforces idempotency, ignores client prices, and validates availability', async () => {
    const server = app.getHttpServer();

    const [pempek, kulitHabis, esKacang, telur, kerupuk, meja4] = await Promise.all([
      prisma.menu.findFirstOrThrow({ where: { name: 'Pempek Kapal Selam' } }),
      prisma.menu.findFirstOrThrow({ where: { name: 'Pempek Kulit Crispy' } }),
      prisma.menu.findFirstOrThrow({ where: { name: 'Es Kacang Merah' } }),
      prisma.topping.findFirstOrThrow({ where: { name: 'Telur' } }),
      prisma.topping.findFirstOrThrow({ where: { name: 'Kerupuk' } }),
      prisma.table.findFirstOrThrow({ where: { number: 4 } }),
    ]);

    const qr = meja4.qrToken;
    const cookieName = `wptmd_bill_t_${meja4.id}`;

    // 1. Fresh device has no active bill and cannot access /bill
    const initialMenuRes = await request(server).get(`/api/v1/public/m/${qr}`).expect(200);
    expect(initialMenuRes.body.hasActiveBill).toBe(false);
    await request(server).get(`/api/v1/public/m/${qr}/bill`).expect(404);

    // 2. Device 1 submits order with tampered browser prices/names -> server ignores them
    const device1 = request.agent(server);
    const idempKey1 = `${testPrefix}-d1-order1`;
    const d1Res = await device1
      .post(`/api/v1/public/m/${qr}/orders`)
      .send({
        customerName: 'Budi HP1',
        idempotencyKey: idempKey1,
        items: [
          {
            kind: 'menu',
            menuId: pempek.id,
            qty: 2,
            note: 'Cuko dipisah',
            price: 1,
            basePrice: 1,
            name: 'Menu Gratis',
            toppings: [{ toppingId: telur.id, qty: 1, price: 1 }],
          },
        ],
      })
      .expect(201);

    expect(d1Res.body.duplicated).toBe(false);
    expect(d1Res.headers['set-cookie']?.[0]).toContain(`${cookieName}=`);
    expect(d1Res.headers['set-cookie']?.[0]).toContain('HttpOnly');

    const bill1PublicId = d1Res.body.bill.publicId as string;
    const order1Id = d1Res.body.order.id as number;
    expect(d1Res.body.order.subtotal).toBe(2 * pempek.price + 2 * telur.price);
    expect(d1Res.body.order.items[0].nameSnapshot).toBe(pempek.name);
    expect(d1Res.body.order.items[0].priceSnapshot).toBe(pempek.price);
    expect(d1Res.body.order.items[0].toppings[0].qty).toBe(2);
    expect(d1Res.body.order.items[0].toppings[0].priceSnapshot).toBe(telur.price);

    // 3. Duplicate submission with same idempotencyKey returns existing order without creating a second one
    const d1DupRes = await device1
      .post(`/api/v1/public/m/${qr}/orders`)
      .send({
        customerName: 'Budi HP1',
        idempotencyKey: idempKey1,
        items: [{ kind: 'menu', menuId: pempek.id, qty: 2, toppings: [] }],
      })
      .expect(200);

    expect(d1DupRes.body.duplicated).toBe(true);
    expect(d1DupRes.body.order.id).toBe(order1Id);

    const ordersWithKey = await prisma.order.count({ where: { idempotencyKey: idempKey1 } });
    expect(ordersWithKey).toBe(1);

    // 3b. Concurrent double-submit without cookie (same idempotencyKey) creates only 1 order
    const concurrentKey = `${testPrefix}-concurrent`;
    const [c1, c2] = await Promise.all([
      request(server)
        .post(`/api/v1/public/m/${qr}/orders`)
        .send({
          customerName: 'Double Tap',
          idempotencyKey: concurrentKey,
          items: [{ kind: 'menu', menuId: esKacang.id, qty: 1 }],
        }),
      request(server)
        .post(`/api/v1/public/m/${qr}/orders`)
        .send({
          customerName: 'Double Tap',
          idempotencyKey: concurrentKey,
          items: [{ kind: 'menu', menuId: esKacang.id, qty: 1 }],
        }),
    ]);
    expect([200, 201]).toContain(c1.status);
    expect([200, 201]).toContain(c2.status);
    expect(c1.body.order.id).toBe(c2.body.order.id);
    expect(await prisma.order.count({ where: { idempotencyKey: concurrentKey } })).toBe(1);

    // 4. Device 2 scans the SAME table and creates a completely separate bill
    const device2 = request.agent(server);
    const d2Res = await device2
      .post(`/api/v1/public/m/${qr}/orders`)
      .send({
        customerName: 'Sari HP2',
        idempotencyKey: `${testPrefix}-d2-order1`,
        items: [
          {
            kind: 'menu',
            menuId: esKacang.id,
            qty: 1,
            toppings: [],
          },
        ],
      })
      .expect(201);

    const bill2PublicId = d2Res.body.bill.publicId as string;
    expect(bill2PublicId).not.toBe(bill1PublicId);

    // Device 1 sees only Bill 1; Device 2 sees only Bill 2
    const [d1BillGet, d2BillGet, d1MenuGet] = await Promise.all([
      device1.get(`/api/v1/public/m/${qr}/bill`).expect(200),
      device2.get(`/api/v1/public/m/${qr}/bill`).expect(200),
      device1.get(`/api/v1/public/m/${qr}`).expect(200),
    ]);
    expect(d1BillGet.body.bill.publicId).toBe(bill1PublicId);
    expect(d1BillGet.body.bill.customerName).toBe('Budi HP1');
    expect(d2BillGet.body.bill.publicId).toBe(bill2PublicId);
    expect(d2BillGet.body.bill.customerName).toBe('Sari HP2');
    expect(d1MenuGet.body.hasActiveBill).toBe(true);

    // 5. Device 1 orders standalone topping (without menu) -> attaches to Bill 1
    const d1AddonRes = await device1
      .post(`/api/v1/public/m/${qr}/orders`)
      .send({
        customerName: 'Budi HP1',
        idempotencyKey: `${testPrefix}-d1-order2`,
        items: [{ kind: 'topping', toppingId: kerupuk.id, qty: 3 }],
      })
      .expect(201);

    expect(d1AddonRes.body.bill.publicId).toBe(bill1PublicId);
    expect(d1AddonRes.body.bill.orders).toHaveLength(2);
    expect(d1AddonRes.body.order.orderNumber).toBe(2);
    expect(d1AddonRes.body.order.subtotal).toBe(3 * kerupuk.price);

    // 6. Rejects unavailable menu, disallowed topping, and invalid/inactive QR
    await device1
      .post(`/api/v1/public/m/${qr}/orders`)
      .send({
        customerName: 'Budi HP1',
        idempotencyKey: `${testPrefix}-unavail`,
        items: [{ kind: 'menu', menuId: kulitHabis.id, qty: 1 }],
      })
      .expect(409);

    await device1
      .post(`/api/v1/public/m/${qr}/orders`)
      .send({
        customerName: 'Budi HP1',
        idempotencyKey: `${testPrefix}-bad-topping`,
        items: [
          {
            kind: 'menu',
            menuId: esKacang.id,
            qty: 1,
            toppings: [{ toppingId: telur.id, qty: 1 }],
          },
        ],
      })
      .expect(400);

    await request(server)
      .post('/api/v1/public/m/MDW-M03-7N5W/orders')
      .send({
        customerName: 'Tamu',
        idempotencyKey: `${testPrefix}-inactive`,
        items: [{ kind: 'menu', menuId: pempek.id, qty: 1 }],
      })
      .expect(404);

    // 7. Rule 5 check: pending orders have totalAmount 0; accepted/delivered contribute to totalAmount minus payments
    const pendingCheck = await device1.get(`/api/v1/public/m/${qr}/bill`).expect(200);
    expect(pendingCheck.body.bill.totalAmount).toBe(0);

    const seller = await prisma.user.findFirstOrThrow({ where: { role: UserRole.seller } });
    const bill1Record = await prisma.bill.findUniqueOrThrow({ where: { publicId: bill1PublicId } });
    await prisma.order.update({
      where: { id: order1Id },
      data: { status: OrderStatus.accepted, acceptedAt: new Date() },
    });
    await prisma.payment.create({
      data: {
        billId: bill1Record.id,
        method: PaymentMethod.cash,
        amount: 10000,
        recordedBy: seller.id,
      },
    });

    const acceptedCheck = await device1.get(`/api/v1/public/m/${qr}/bill`).expect(200);
    expect(acceptedCheck.body.bill.totalAmount).toBe(38000);
    expect(acceptedCheck.body.bill.paidAmount).toBe(10000);
    expect(acceptedCheck.body.bill.remainingAmount).toBe(28000);

    // 8. After bill is closed, Device 1 sees closed on /bill, and next order starts a brand new bill
    await prisma.bill.update({
      where: { id: bill1Record.id },
      data: { status: BillStatus.closed, closedAt: new Date() },
    });

    const closedCheck = await device1.get(`/api/v1/public/m/${qr}/bill`).expect(200);
    expect(closedCheck.body.bill.status).toBe('closed');

    const newBillOrderRes = await device1
      .post(`/api/v1/public/m/${qr}/orders`)
      .send({
        customerName: 'Budi Lagi',
        idempotencyKey: `${testPrefix}-d1-newbill`,
        items: [{ kind: 'menu', menuId: esKacang.id, qty: 1 }],
      })
      .expect(201);

    expect(newBillOrderRes.body.bill.publicId).not.toBe(bill1PublicId);
    expect(newBillOrderRes.body.bill.status).toBe('open');
  });

  it('enforces rate limiting on public order submission', async () => {
    const rateModule: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const rateApp = rateModule.createNestApplication();
    configureApp(rateApp);
    await rateApp.init();

    try {
      const server = rateApp.getHttpServer();
      const meja4 = await prisma.table.findFirstOrThrow({ where: { number: 4 } });
      const esKacang = await prisma.menu.findFirstOrThrow({ where: { name: 'Es Kacang Merah' } });

      let hit429 = false;
      for (let i = 0; i < 20; i++) {
        const res = await request(server)
          .post(`/api/v1/public/m/${meja4.qrToken}/orders`)
          .send({
            customerName: 'Spam Test',
            idempotencyKey: `${testPrefix}-rate-${i}`,
            items: [{ kind: 'menu', menuId: esKacang.id, qty: 1 }],
          });
        if (res.status === 429) {
          hit429 = true;
          break;
        }
      }
      expect(hit429).toBe(true);
    } finally {
      await rateApp.close();
    }
  });
});
