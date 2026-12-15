import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, UserRole } from '../src/generated/prisma/client.js';
import { hashSecret } from '../src/common/crypto.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

export async function seedDatabase(client: PrismaClient = prisma) {
  const adminEmail = process.env.ADMIN_DEFAULT_EMAIL ?? 'admin@makdewa.id';
  const adminPassword = process.env.ADMIN_DEFAULT_PASSWORD ?? 'makdewa123';
  const sellerPin = process.env.SELLER_DEFAULT_PIN ?? '1234';

  const adminPasswordHash = await hashSecret(adminPassword);
  const sellerPinHash = await hashSecret(sellerPin);

  await client.user.upsert({
    where: { email: adminEmail },
    update: {
      name: 'Admin Warung',
      password: adminPasswordHash,
      role: UserRole.admin,
    },
    create: {
      name: 'Admin Warung',
      email: adminEmail,
      password: adminPasswordHash,
      role: UserRole.admin,
    },
  });

  const existingSeller = await client.user.findFirst({
    where: { role: UserRole.seller },
  });
  if (existingSeller) {
    await client.user.update({
      where: { id: existingSeller.id },
      data: {
        name: 'Penjual Mak Dewa',
        pinHash: sellerPinHash,
      },
    });
  } else {
    await client.user.create({
      data: {
        name: 'Penjual Mak Dewa',
        pinHash: sellerPinHash,
        role: UserRole.seller,
      },
    });
  }

  const sampleTables = [
    { number: 1, qrToken: 'MDW-M01-8K2P', isActive: true },
    { number: 2, qrToken: 'MDW-M02-4R9L', isActive: true },
    { number: 3, qrToken: 'MDW-M03-7N5W', isActive: false },
    { number: 4, qrToken: 'MDW-M04-9X1Q', isActive: true },
    { number: 5, qrToken: 'MDW-M05-2P8K', isActive: true },
    { number: 6, qrToken: 'MDW-M06-5T3M', isActive: true },
  ];

  for (const t of sampleTables) {
    await client.table.upsert({
      where: { number: t.number },
      update: { qrToken: t.qrToken, isActive: t.isActive },
      create: t,
    });
  }

  const categoryDefs = [
    { name: 'Makanan', sortOrder: 1, isHidden: false },
    { name: 'Minuman', sortOrder: 2, isHidden: false },
    { name: 'Topping', sortOrder: 3, isHidden: false },
  ];

  const categoriesByName = new Map<string, number>();
  for (const cat of categoryDefs) {
    const existing = await client.category.findFirst({ where: { name: cat.name } });
    if (existing) {
      await client.category.update({
        where: { id: existing.id },
        data: { sortOrder: cat.sortOrder, isHidden: cat.isHidden },
      });
      categoriesByName.set(cat.name, existing.id);
    } else {
      const created = await client.category.create({ data: cat });
      categoriesByName.set(cat.name, created.id);
    }
  }

  const toppingDefs = [
    { name: 'Telur', price: 4000, isAvailable: true, isHidden: false },
    { name: 'Kerupuk', price: 2000, isAvailable: true, isHidden: false },
  ];

  const toppingsByName = new Map<string, number>();
  for (const top of toppingDefs) {
    const existing = await client.topping.findFirst({ where: { name: top.name } });
    if (existing) {
      await client.topping.update({
        where: { id: existing.id },
        data: top,
      });
      toppingsByName.set(top.name, existing.id);
    } else {
      const created = await client.topping.create({ data: top });
      toppingsByName.set(top.name, created.id);
    }
  }

  const makananId = categoriesByName.get('Makanan')!;
  const minumanId = categoriesByName.get('Minuman')!;
  const telurId = toppingsByName.get('Telur')!;
  const kerupukId = toppingsByName.get('Kerupuk')!;

  const menuDefs = [
    {
      categoryId: makananId,
      name: 'Pempek Kapal Selam',
      price: 15000,
      isAvailable: true,
      isHidden: false,
      toppingIds: [telurId, kerupukId],
    },
    {
      categoryId: makananId,
      name: 'Tekwan Palembang',
      price: 12000,
      isAvailable: true,
      isHidden: false,
      toppingIds: [telurId, kerupukId],
    },
    {
      categoryId: makananId,
      name: 'Pempek Lenjer & Adaan',
      price: 14000,
      isAvailable: true,
      isHidden: false,
      toppingIds: [telurId, kerupukId],
    },
    {
      categoryId: makananId,
      name: 'Pempek Kulit Crispy',
      price: 14000,
      isAvailable: false,
      isHidden: false,
      toppingIds: [telurId, kerupukId],
    },
    {
      categoryId: minumanId,
      name: 'Es Kacang Merah',
      price: 12000,
      isAvailable: true,
      isHidden: false,
      toppingIds: [],
    },
    {
      categoryId: minumanId,
      name: 'Es Jeruk Peras',
      price: 8000,
      isAvailable: true,
      isHidden: false,
      toppingIds: [],
    },
  ];

  for (const item of menuDefs) {
    const existing = await client.menu.findFirst({ where: { name: item.name } });
    const menu = existing
      ? await client.menu.update({
          where: { id: existing.id },
          data: {
            categoryId: item.categoryId,
            price: item.price,
            isAvailable: item.isAvailable,
            isHidden: item.isHidden,
          },
        })
      : await client.menu.create({
          data: {
            categoryId: item.categoryId,
            name: item.name,
            price: item.price,
            isAvailable: item.isAvailable,
            isHidden: item.isHidden,
          },
        });

    for (const toppingId of item.toppingIds) {
      await client.menuTopping.upsert({
        where: { menuId_toppingId: { menuId: menu.id, toppingId } },
        update: {},
        create: { menuId: menu.id, toppingId },
      });
    }
  }

  const settingDefs = [
    { key: 'warung_name', value: 'Warung Pempek dan Tekwan Mak Dewa' },
    { key: 'qris_merchant_name', value: 'QRIS Mak Dewa' },
    { key: 'qris_nmid', value: 'ID1020304050' },
    { key: 'qris_image_path', value: '' },
    { key: 'app_latest_version', value: '1.0.0' },
    { key: 'app_download_url', value: '' },
  ];

  for (const setting of settingDefs) {
    await client.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }
}

const isMain = import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('seed.ts');
if (isMain) {
  seedDatabase()
    .then(async () => {
      await prisma.$disconnect();
      console.log('Seed completed successfully.');
    })
    .catch(async (error) => {
      console.error('Seed failed:', error);
      await prisma.$disconnect();
      process.exit(1);
    });
}
