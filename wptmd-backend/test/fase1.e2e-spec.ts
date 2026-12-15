import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedDatabase } from '../prisma/seed.js';
import { verifySecret } from '../src/common/crypto.js';
import { UserRole } from '../src/generated/prisma/client.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Fase 1 — Fondasi (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let tempUploadDir: string;

  beforeAll(async () => {
    tempUploadDir = await mkdtemp(join(tmpdir(), 'wptmd-e2e-uploads-'));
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
    await app.close();
    await rm(tempUploadDir, { recursive: true, force: true });
  });

  it('enforces admin session auth, CRUD tables, QR resolution, QRIS upload, and PIN change', async () => {
    const server = app.getHttpServer();

    // 1. Unauthenticated admin endpoints return 401
    await request(server).get('/api/v1/admin/me').expect(401);
    await request(server).get('/api/v1/admin/tables').expect(401);
    await request(server).get('/api/v1/admin/settings').expect(401);

    // 2. Wrong password returns 401
    await request(server)
      .post('/api/v1/admin/login')
      .send({ email: 'admin@makdewa.id', password: 'wrong-password' })
      .expect(401);

    // 3. Valid login sets HttpOnly cookie
    const agent = request.agent(server);
    const loginRes = await agent
      .post('/api/v1/admin/login')
      .send({ email: 'admin@makdewa.id', password: process.env.ADMIN_DEFAULT_PASSWORD ?? 'makdewa123' })
      .expect(200);

    expect(loginRes.body.user.email).toBe('admin@makdewa.id');
    expect(loginRes.headers['set-cookie']?.[0]).toContain('HttpOnly');

    await agent.get('/api/v1/admin/me').expect(200);

    // 4. Seeded tables & public QR check
    const tablesRes = await agent.get('/api/v1/admin/tables').expect(200);
    expect(tablesRes.body.tables.length).toBeGreaterThanOrEqual(6);

    const meja4Res = await request(server).get('/api/v1/public/m/MDW-M04-9X1Q').expect(200);
    expect(meja4Res.body.table.number).toBe(4);
    expect(meja4Res.body.menus.length).toBeGreaterThan(0);

    // Inactive table (Meja 3) & unknown token return 404
    await request(server).get('/api/v1/public/m/MDW-M03-7N5W').expect(404);
    await request(server).get('/api/v1/public/m/INVALID-TOKEN').expect(404);

    // 5. Create table 99, verify QR opens table 99, regenerate token, toggle, and delete
    const createRes = await agent
      .post('/api/v1/admin/tables')
      .send({ number: 99 })
      .expect(201);
    const table99 = createRes.body.table as { id: number; number: number; qrToken: string; isActive: boolean };
    expect(table99.number).toBe(99);

    // Duplicate table number rejected with 409
    await agent.post('/api/v1/admin/tables').send({ number: 99 }).expect(409);

    const open99 = await request(server).get(`/api/v1/public/m/${table99.qrToken}`).expect(200);
    expect(open99.body.table.number).toBe(99);

    const regenRes = await agent
      .patch(`/api/v1/admin/tables/${table99.id}`)
      .send({ regenerateToken: true })
      .expect(200);
    const newQrToken = regenRes.body.table.qrToken as string;
    expect(newQrToken).not.toBe(table99.qrToken);

    await request(server).get(`/api/v1/public/m/${table99.qrToken}`).expect(404);
    const openNew99 = await request(server).get(`/api/v1/public/m/${newQrToken}`).expect(200);
    expect(openNew99.body.table.number).toBe(99);

    await agent.patch(`/api/v1/admin/tables/${table99.id}`).send({ isActive: false }).expect(200);
    await request(server).get(`/api/v1/public/m/${newQrToken}`).expect(404);

    await agent.delete(`/api/v1/admin/tables/${table99.id}`).expect(200);

    // 6. Settings: upload QRIS PNG image and update seller PIN
    const tinyPng = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex',
    );

    const qrisRes = await agent
      .put('/api/v1/admin/settings')
      .field('qrisMerchantName', 'QRIS Mak Dewa Updated')
      .field('qrisNmid', 'ID99887766')
      .attach('qrisImage', tinyPng, 'qris.png')
      .expect(200);

    expect(qrisRes.body.qrisMerchantName).toBe('QRIS Mak Dewa Updated');
    expect(qrisRes.body.qrisImageUrl).toMatch(/^\/uploads\/qris\/qris-.*\.png$/);

    // Verify uploaded QRIS file is served
    await request(server).get(qrisRes.body.qrisImageUrl as string).expect(200);

    // Reject wrong old PIN
    await agent
      .put('/api/v1/admin/settings')
      .send({ oldPin: '9999', newPin: '5678', confirmPin: '5678' })
      .expect(400);

    // Update PIN from 1234 -> 5678, then restore 1234
    const pinRes = await agent
      .put('/api/v1/admin/settings')
      .send({ oldPin: '1234', newPin: '5678', confirmPin: '5678' })
      .expect(200);
    expect(pinRes.body.pinUpdated).toBe(true);

    const seller = await prisma.user.findFirst({ where: { role: UserRole.seller } });
    expect(await verifySecret('5678', seller?.pinHash)).toBe(true);

    // Restore PIN to 1234 so seeded state remains consistent
    await agent
      .put('/api/v1/admin/settings')
      .send({ oldPin: '5678', newPin: '1234', confirmPin: '1234' })
      .expect(200);

    // 7. Logout revokes session
    await agent.post('/api/v1/admin/logout').expect(200);
    await agent.get('/api/v1/admin/me').expect(401);
  });
});
