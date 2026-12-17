import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedDatabase } from '../prisma/seed.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { getJakartaTodayDateString } from '../src/common/order-bill.utils.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Fase 3 — API penjual (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let tempUploadDir: string;

  const testPrefix = `f3-${Date.now()}`;
  const createdCategoryIds: number[] = [];
  const createdToppingIds: number[] = [];
  const createdMenuIds: number[] = [];
  const createdDeviceTokens: string[] = [];
  const createdAuthTokens: number[] = [];

  beforeAll(async () => {
    tempUploadDir = await mkdtemp(join(tmpdir(), 'wptmd-f3-uploads-'));
    process.env.UPLOAD_DIR = tempUploadDir;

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

    if (createdDeviceTokens.length > 0) {
      await prisma.deviceToken.deleteMany({
        where: { fcmToken: { in: createdDeviceTokens } },
      });
    }
    if (createdMenuIds.length > 0) {
      await prisma.menu.deleteMany({ where: { id: { in: createdMenuIds } } });
    }
    if (createdToppingIds.length > 0) {
      await prisma.topping.deleteMany({
        where: { id: { in: createdToppingIds } },
      });
    }
    if (createdCategoryIds.length > 0) {
      await prisma.category.deleteMany({
        where: { id: { in: createdCategoryIds } },
      });
    }
    if (createdAuthTokens.length > 0) {
      await prisma.authToken.deleteMany({
        where: { id: { in: createdAuthTokens } },
      });
    }

    await app.close();
    await rm(tempUploadDir, { recursive: true, force: true });
  });

  it('enforces seller PIN auth, device tokens, app version, order transitions, item cancellation, pay-early then add-order, close guards, menu CRUD with snapshots, and daily report', async () => {
    const server = app.getHttpServer();

    // 1. Auth checks: /app-version is public; protected routes require Bearer token
    const versionRes = await request(server)
      .get('/api/v1/app-version')
      .expect(200);
    expect(versionRes.body.latestVersion).toBe('1.0.0');

    await request(server).get('/api/v1/orders').expect(401);
    await request(server).get('/api/v1/bills').expect(401);
    await request(server).get('/api/v1/menus').expect(401);
    await request(server).get('/api/v1/reports/daily').expect(401);

    // Wrong PIN -> 401
    await request(server)
      .post('/api/v1/auth/pin')
      .send({ pin: '9999' })
      .expect(401);

    // Valid PIN -> returns Bearer token
    const pin = process.env.SELLER_DEFAULT_PIN ?? '1234';
    const loginRes = await request(server)
      .post('/api/v1/auth/pin')
      .send({ pin })
      .expect(200);

    const sellerToken = loginRes.body.token as string;
    expect(typeof sellerToken).toBe('string');
    expect(sellerToken.length).toBeGreaterThan(20);
    expect(loginRes.body.user.role).toBe('seller');

    const authHeader = { Authorization: `Bearer ${sellerToken}` };
    const meRes = await request(server)
      .get('/api/v1/auth/me')
      .set(authHeader)
      .expect(200);
    expect(meRes.body.user.id).toBe(loginRes.body.user.id);

    // Register & upsert FCM device token
    const fcmToken = `${testPrefix}-fcm-token`;
    createdDeviceTokens.push(fcmToken);
    await request(server)
      .post('/api/v1/device-tokens')
      .set(authHeader)
      .send({ fcmToken })
      .expect(200);
    await request(server)
      .post('/api/v1/device-tokens')
      .set(authHeader)
      .send({ fcmToken })
      .expect(200);

    // Load seeded tables & menu items
    const [meja4, pempek, tekwan, esKacang, telur, kerupuk] = await Promise.all(
      [
        prisma.table.findFirstOrThrow({ where: { number: 4 } }),
        prisma.menu.findFirstOrThrow({ where: { name: 'Pempek Kapal Selam' } }),
        prisma.menu.findFirstOrThrow({ where: { name: 'Tekwan Palembang' } }),
        prisma.menu.findFirstOrThrow({ where: { name: 'Es Kacang Merah' } }),
        prisma.topping.findFirstOrThrow({ where: { name: 'Telur' } }),
        prisma.topping.findFirstOrThrow({ where: { name: 'Kerupuk' } }),
      ],
    );

    // 2. Order lifecycle & invalid transitions (Rule 3 & Section 8: 409 on invalid transitions)
    // Also tests Rule 4: rejecting only order on unpaid bill sets bill status to void
    const deviceReject = request.agent(server);
    const rejectOrderRes = await deviceReject
      .post(`/api/v1/public/m/${meja4.qrToken}/orders`)
      .send({
        customerName: 'Pelanggan Tolak',
        idempotencyKey: `${testPrefix}-reject-1`,
        items: [{ kind: 'menu', menuId: esKacang.id, qty: 1 }],
      })
      .expect(201);

    const rejectedOrderId = rejectOrderRes.body.order.id as number;
    const rejectedBillPublicId = rejectOrderRes.body.bill.publicId as string;

    // Cannot deliver a pending order -> 409
    await request(server)
      .patch(`/api/v1/orders/${rejectedOrderId}`)
      .set(authHeader)
      .send({ action: 'deliver' })
      .expect(409);

    // Reject pending order -> bill becomes void (no payment recorded)
    const rejectActionRes = await request(server)
      .patch(`/api/v1/orders/${rejectedOrderId}`)
      .set(authHeader)
      .send({ action: 'reject' })
      .expect(200);
    expect(rejectActionRes.body.order.status).toBe('rejected');
    expect(rejectActionRes.body.billStatus).toBe('void');

    // Cannot accept an already rejected order -> 409
    await request(server)
      .patch(`/api/v1/orders/${rejectedOrderId}`)
      .set(authHeader)
      .send({ action: 'accept' })
      .expect(409);

    const voidBillView = await deviceReject
      .get(`/api/v1/public/m/${meja4.qrToken}/bill`)
      .expect(200);
    expect(voidBillView.body.bill.status).toBe('void');

    // 3. Main scenario: accept, cancel parent item (+ child toppings), pay early, add order, close guard, overpayment change
    const deviceMain = request.agent(server);
    const firstOrderRes = await deviceMain
      .post(`/api/v1/public/m/${meja4.qrToken}/orders`)
      .send({
        customerName: 'Budi Awal',
        idempotencyKey: `${testPrefix}-main-1`,
        items: [
          {
            kind: 'menu',
            menuId: pempek.id,
            qty: 2,
            toppings: [{ toppingId: telur.id, qty: 1 }],
          },
          {
            kind: 'menu',
            menuId: tekwan.id,
            qty: 1,
            toppings: [{ toppingId: kerupuk.id, qty: 1 }],
          },
        ],
      })
      .expect(201);

    const order1Id = firstOrderRes.body.order.id as number;
    const billPublicId = firstOrderRes.body.bill.publicId as string;
    const tekwanItemId = firstOrderRes.body.order.items[1].id as number;

    const billRecord = await prisma.bill.findUniqueOrThrow({
      where: { publicId: billPublicId },
    });
    const billId = billRecord.id;

    // GET /orders?status=pending,accepted returns oldest first
    const activeOrdersRes = await request(server)
      .get('/api/v1/orders?status=pending,accepted')
      .set(authHeader)
      .expect(200);
    const foundInActive = (
      activeOrdersRes.body.orders as Array<{ id: number }>
    ).some((o) => o.id === order1Id);
    expect(foundInActive).toBe(true);

    // Accept order 1
    await request(server)
      .patch(`/api/v1/orders/${order1Id}`)
      .set(authHeader)
      .send({ action: 'accept' })
      .expect(200);

    // Cannot reject an accepted order -> 409
    await request(server)
      .patch(`/api/v1/orders/${order1Id}`)
      .set(authHeader)
      .send({ action: 'reject' })
      .expect(409);

    // Cancel Tekwan item -> also cancels child Kerupuk topping (Section 6)
    const cancelRes = await request(server)
      .post(`/api/v1/order-items/${tekwanItemId}/cancel`)
      .set(authHeader)
      .expect(200);

    const cancelledTekwan = cancelRes.body.order.items.find(
      (i: { id: number }) => i.id === tekwanItemId,
    );
    expect(cancelledTekwan.isCancelled).toBe(true);
    expect(cancelledTekwan.subtotal).toBe(0);
    expect(cancelledTekwan.toppings[0].isCancelled).toBe(true);
    expect(cancelledTekwan.toppings[0].subtotal).toBe(0);

    // Cannot cancel same item twice -> 409
    await request(server)
      .post(`/api/v1/order-items/${tekwanItemId}/cancel`)
      .set(authHeader)
      .expect(409);

    // Deliver order 1
    await request(server)
      .patch(`/api/v1/orders/${order1Id}`)
      .set(authHeader)
      .send({ action: 'deliver' })
      .expect(200);

    // Remaining bill total is 2 * Pempek (15000) + 2 * Telur (4000) = 38000
    const billDetail1 = await request(server)
      .get(`/api/v1/bills/${billId}`)
      .set(authHeader)
      .expect(200);
    expect(billDetail1.body.bill.totalAmount).toBe(38000);
    expect(billDetail1.body.bill.remainingAmount).toBe(38000);

    // Rule 6: Pay in full early (QRIS) -> bill MUST stay open!
    const pay1Res = await request(server)
      .post(`/api/v1/bills/${billId}/payments`)
      .set(authHeader)
      .send({ method: 'qris_static', amount: 38000 })
      .expect(201);
    expect(pay1Res.body.bill.status).toBe('open');
    expect(pay1Res.body.bill.paidAmount).toBe(38000);
    expect(pay1Res.body.bill.remainingAmount).toBe(0);

    // Rule 6 & Fase 3 completion: Customer orders additional item (standalone topping) AFTER paying!
    const addonOrderRes = await deviceMain
      .post(`/api/v1/public/m/${meja4.qrToken}/orders`)
      .send({
        customerName: 'Budi Awal',
        idempotencyKey: `${testPrefix}-main-2`,
        items: [{ kind: 'topping', toppingId: kerupuk.id, qty: 2 }],
      })
      .expect(201);

    const order2Id = addonOrderRes.body.order.id as number;
    expect(addonOrderRes.body.bill.publicId).toBe(billPublicId);

    // Rule 7: Cannot close bill while order 2 is pending (even though remaining is currently 0) -> 409
    await request(server)
      .post(`/api/v1/bills/${billId}/close`)
      .set(authHeader)
      .expect(409);

    // Accept order 2 -> total increases by 2 * 2000 = 4000 -> remaining becomes 4000
    await request(server)
      .patch(`/api/v1/orders/${order2Id}`)
      .set(authHeader)
      .send({ action: 'accept' })
      .expect(200);

    const billAfterAddon = await request(server)
      .get(`/api/v1/bills/${billId}`)
      .set(authHeader)
      .expect(200);
    expect(billAfterAddon.body.bill.totalAmount).toBe(42000);
    expect(billAfterAddon.body.bill.paidAmount).toBe(38000);
    expect(billAfterAddon.body.bill.remainingAmount).toBe(4000);

    // Rule 7: Cannot close bill when remainingAmount > 0 -> 409
    await request(server)
      .post(`/api/v1/bills/${billId}/close`)
      .set(authHeader)
      .expect(409);

    // Pay remaining with Rp10.000 cash -> remaining becomes -6000 (changeAmount = 6000)
    const pay2Res = await request(server)
      .post(`/api/v1/bills/${billId}/payments`)
      .set(authHeader)
      .send({ method: 'cash', amount: 10000 })
      .expect(201);
    expect(pay2Res.body.bill.remainingAmount).toBe(-6000);
    expect(pay2Res.body.bill.changeAmount).toBe(6000);

    // Close bill succeeds now -> status becomes closed
    const closeRes = await request(server)
      .post(`/api/v1/bills/${billId}/close`)
      .set(authHeader)
      .expect(200);
    expect(closeRes.body.bill.status).toBe('closed');
    expect(closeRes.body.bill.changeAmount).toBe(6000);

    // Cannot record payment or close an already closed bill -> 409
    await request(server)
      .post(`/api/v1/bills/${billId}/payments`)
      .set(authHeader)
      .send({ method: 'cash', amount: 1000 })
      .expect(409);
    await request(server)
      .post(`/api/v1/bills/${billId}/close`)
      .set(authHeader)
      .expect(409);

    // Rule 4 edge case: Paid bill whose items are ALL cancelled stays OPEN (NOT void) so seller can refund/close
    const devicePaidCancel = request.agent(server);
    const paidCancelOrderRes = await devicePaidCancel
      .post(`/api/v1/public/m/${meja4.qrToken}/orders`)
      .send({
        customerName: 'Budi Batal Setelah Bayar',
        idempotencyKey: `${testPrefix}-paid-cancel`,
        items: [{ kind: 'menu', menuId: esKacang.id, qty: 1 }],
      })
      .expect(201);
    const paidCancelOrderId = paidCancelOrderRes.body.order.id as number;
    const paidCancelItemId = paidCancelOrderRes.body.order.items[0].id as number;
    const paidCancelBill = await prisma.bill.findUniqueOrThrow({
      where: { publicId: paidCancelOrderRes.body.bill.publicId as string },
    });

    await request(server)
      .patch(`/api/v1/orders/${paidCancelOrderId}`)
      .set(authHeader)
      .send({ action: 'accept' })
      .expect(200);

    await request(server)
      .post(`/api/v1/bills/${paidCancelBill.id}/payments`)
      .set(authHeader)
      .send({ method: 'cash', amount: 12000 })
      .expect(201);

    const cancelledPaidRes = await request(server)
      .post(`/api/v1/order-items/${paidCancelItemId}/cancel`)
      .set(authHeader)
      .expect(200);
    expect(cancelledPaidRes.body.billStatus).toBe('open');

    const paidCancelBillCheck = await request(server)
      .get(`/api/v1/bills/${paidCancelBill.id}`)
      .set(authHeader)
      .expect(200);
    expect(paidCancelBillCheck.body.bill.totalAmount).toBe(0);
    expect(paidCancelBillCheck.body.bill.paidAmount).toBe(12000);
    expect(paidCancelBillCheck.body.bill.remainingAmount).toBe(-12000);
    expect(paidCancelBillCheck.body.bill.changeAmount).toBe(12000);

    await request(server)
      .post(`/api/v1/bills/${paidCancelBill.id}/close`)
      .set(authHeader)
      .expect(200);

    // 4. Catalog CRUD + photo upload + Rule 9 price snapshot preservation
    const catRes = await request(server)
      .post('/api/v1/categories')
      .set(authHeader)
      .send({ name: `${testPrefix}-Kategori`, sortOrder: 99 })
      .expect(201);
    const catId = catRes.body.category.id as number;
    createdCategoryIds.push(catId);

    const topRes = await request(server)
      .post('/api/v1/toppings')
      .set(authHeader)
      .send({ name: `${testPrefix}-Keju`, price: 3000 })
      .expect(201);
    const topId = topRes.body.topping.id as number;
    createdToppingIds.push(topId);

    const tinyPng = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex',
    );

    const menuRes = await request(server)
      .post('/api/v1/menus')
      .set(authHeader)
      .field('categoryId', String(catId))
      .field('name', `${testPrefix}-Pempek Spesial`)
      .field('price', '20000')
      .field('toppingIds', JSON.stringify([topId]))
      .attach('photo', tinyPng, 'spesial.png')
      .expect(201);

    const menuId = menuRes.body.menu.id as number;
    createdMenuIds.push(menuId);
    expect(menuRes.body.menu.photoPath).toMatch(/^\/uploads\/menus\/menu-.*\.png$/);
    await request(server).get(menuRes.body.menu.photoPath as string).expect(200);

    // Order at price 20000
    const deviceSnap = request.agent(server);
    const snapOrder1Res = await deviceSnap
      .post(`/api/v1/public/m/${meja4.qrToken}/orders`)
      .send({
        customerName: 'Snapshot User',
        idempotencyKey: `${testPrefix}-snap-1`,
        items: [{ kind: 'menu', menuId, qty: 1 }],
      })
      .expect(201);
    expect(snapOrder1Res.body.order.items[0].priceSnapshot).toBe(20000);

    // Seller updates menu price to 25000 and name -> old order keeps 20000, new order gets 25000
    await request(server)
      .patch(`/api/v1/menus/${menuId}`)
      .set(authHeader)
      .send({ name: `${testPrefix}-Pempek Baru`, price: 25000 })
      .expect(200);

    const snapOrder2Res = await deviceSnap
      .post(`/api/v1/public/m/${meja4.qrToken}/orders`)
      .send({
        customerName: 'Snapshot User',
        idempotencyKey: `${testPrefix}-snap-2`,
        items: [{ kind: 'menu', menuId, qty: 1 }],
      })
      .expect(201);
    expect(snapOrder2Res.body.order.items[0].priceSnapshot).toBe(25000);
    expect(snapOrder2Res.body.order.items[0].nameSnapshot).toBe(
      `${testPrefix}-Pempek Baru`,
    );

    const snapBillCheck = await deviceSnap
      .get(`/api/v1/public/m/${meja4.qrToken}/bill`)
      .expect(200);
    expect(snapBillCheck.body.bill.orders[0].items[0].priceSnapshot).toBe(
      20000,
    );
    expect(snapBillCheck.body.bill.orders[1].items[0].priceSnapshot).toBe(
      25000,
    );

    // Hide menu -> excluded from public menu, still returned in seller /menus
    await request(server)
      .patch(`/api/v1/menus/${menuId}`)
      .set(authHeader)
      .send({ isHidden: true })
      .expect(200);

    const publicAfterHide = await request(server)
      .get(`/api/v1/public/m/${meja4.qrToken}`)
      .expect(200);
    expect(
      (publicAfterHide.body.menus as Array<{ id: number }>).some(
        (m) => m.id === menuId,
      ),
    ).toBe(false);

    const sellerMenus = await request(server)
      .get('/api/v1/menus')
      .set(authHeader)
      .expect(200);
    expect(
      (sellerMenus.body.menus as Array<{ id: number; isHidden: boolean }>).find(
        (m) => m.id === menuId,
      )?.isHidden,
    ).toBe(true);

    // 5. Daily report separated by cash and qris_static for today in Asia/Jakarta
    const todayJakarta = getJakartaTodayDateString();
    const reportRes = await request(server)
      .get(`/api/v1/reports/daily?date=${todayJakarta}`)
      .set(authHeader)
      .expect(200);

    expect(reportRes.body.date).toBe(todayJakarta);
    expect(reportRes.body.byMethod.qris_static.totalAmount).toBeGreaterThanOrEqual(
      38000,
    );
    expect(reportRes.body.byMethod.cash.totalAmount).toBeGreaterThanOrEqual(
      22000,
    );
    expect(reportRes.body.totalAmount).toBe(
      reportRes.body.byMethod.cash.totalAmount +
        reportRes.body.byMethod.qris_static.totalAmount,
    );

    // Invalid date returns 400
    await request(server)
      .get('/api/v1/reports/daily?date=2026-02-30')
      .set(authHeader)
      .expect(400);

    // Logout revokes bearer token
    await request(server)
      .post('/api/v1/auth/logout')
      .set(authHeader)
      .expect(200);
    await request(server).get('/api/v1/orders').set(authHeader).expect(401);

    // Unused variable check
    expect(rejectedBillPublicId).toBeTruthy();
  });

  it('enforces rate limiting on seller PIN login attempts', async () => {
    const rateModule: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const rateApp = rateModule.createNestApplication();
    configureApp(rateApp);
    await rateApp.init();

    try {
      const server = rateApp.getHttpServer();
      let hit429 = false;
      for (let i = 0; i < 15; i++) {
        const res = await request(server)
          .post('/api/v1/auth/pin')
          .send({ pin: '0000' });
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
