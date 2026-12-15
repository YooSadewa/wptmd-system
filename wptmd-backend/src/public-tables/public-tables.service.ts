import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PublicTablesService {
  constructor(private readonly prisma: PrismaService) {}

  async getMenuByQrToken(qrToken: string) {
    const table = await this.prisma.table.findUnique({
      where: { qrToken },
    });

    if (!table || !table.isActive) {
      throw new NotFoundException('Meja tidak aktif atau QR tidak valid.');
    }

    const [categories, menus, toppings, settingsRows] = await Promise.all([
      this.prisma.category.findMany({
        where: { isHidden: false },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.menu.findMany({
        where: { isHidden: false, category: { isHidden: false } },
        orderBy: { id: 'asc' },
        include: {
          menuToppings: {
            where: { topping: { isHidden: false } },
            select: { toppingId: true },
          },
        },
      }),
      this.prisma.topping.findMany({
        where: { isHidden: false },
        orderBy: { id: 'asc' },
      }),
      this.prisma.setting.findMany({
        where: {
          key: {
            in: [
              'warung_name',
              'qris_merchant_name',
              'qris_nmid',
              'qris_image_path',
            ],
          },
        },
      }),
    ]);

    const settingsMap = new Map(settingsRows.map((s) => [s.key, s.value]));
    const qrisImagePath = settingsMap.get('qris_image_path') ?? '';

    return {
      table: {
        id: table.id,
        number: table.number,
        qrToken: table.qrToken,
        isActive: table.isActive,
      },
      warung: {
        warungName:
          settingsMap.get('warung_name') ??
          'Warung Pempek dan Tekwan Mak Dewa',
        qrisMerchantName:
          settingsMap.get('qris_merchant_name') ?? 'QRIS Mak Dewa',
        qrisNmid: settingsMap.get('qris_nmid') ?? 'ID1020304050',
        qrisImageUrl: qrisImagePath.length > 0 ? qrisImagePath : null,
      },
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        sortOrder: c.sortOrder,
      })),
      menus: menus.map((m) => ({
        id: m.id,
        categoryId: m.categoryId,
        name: m.name,
        price: m.price,
        photoPath: m.photoPath,
        isAvailable: m.isAvailable,
        allowedToppingIds: m.menuToppings.map((mt) => mt.toppingId),
      })),
      toppings: toppings.map((t) => ({
        id: t.id,
        name: t.name,
        price: t.price,
        isAvailable: t.isAvailable,
      })),
    };
  }
}
