import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BillStatus, OrderStatus } from '../generated/prisma/client.js';
import { generateOpaqueToken, sha256Hex } from '../common/crypto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  getTableBillCookieName,
  mapBillToDto,
  type BillRecordForDto,
} from './public-bill.utils.js';
import type {
  CreatePublicOrderDto,
  PublicBillDto,
  PublicBillOrderDto,
} from './public-tables.dto.js';

interface PreparedChildTopping {
  toppingId: number;
  nameSnapshot: string;
  priceSnapshot: number;
  qty: number;
}

interface PreparedOrderItem {
  menuId: number | null;
  toppingId: number | null;
  nameSnapshot: string;
  priceSnapshot: number;
  qty: number;
  note: string | null;
  childToppings: PreparedChildTopping[];
}

const BILL_INCLUDE = {
  table: { select: { number: true } },
  orders: {
    orderBy: [{ createdAt: 'asc' as const }, { id: 'asc' as const }],
    include: {
      items: {
        orderBy: { id: 'asc' as const },
      },
    },
  },
  payments: {
    select: { amount: true },
  },
};

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

@Injectable()
export class PublicTablesService {
  constructor(private readonly prisma: PrismaService) {}

  private async getActiveTableOrThrow(qrToken: string) {
    const table = await this.prisma.table.findUnique({
      where: { qrToken },
    });

    if (!table || !table.isActive) {
      throw new NotFoundException('Meja tidak aktif atau QR tidak valid.');
    }

    return table;
  }

  private async getWarungSettings() {
    const settingsRows = await this.prisma.setting.findMany({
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
    });

    const settingsMap = new Map(settingsRows.map((s) => [s.key, s.value]));
    const qrisImagePath = settingsMap.get('qris_image_path') ?? '';

    return {
      warungName:
        settingsMap.get('warung_name') ??
        'Warung Pempek dan Tekwan Mak Dewa',
      qrisMerchantName:
        settingsMap.get('qris_merchant_name') ?? 'QRIS Mak Dewa',
      qrisNmid: settingsMap.get('qris_nmid') ?? 'ID1020304050',
      qrisImageUrl: qrisImagePath.length > 0 ? qrisImagePath : null,
    };
  }

  private extractCookieToken(
    cookies: Record<string, unknown> | undefined,
    tableId: number,
  ): string | undefined {
    const cookieName = getTableBillCookieName(tableId);
    const raw = cookies?.[cookieName];
    return typeof raw === 'string' && raw.length > 0 ? raw : undefined;
  }

  async getMenuByQrToken(
    qrToken: string,
    cookies?: Record<string, unknown>,
  ) {
    const table = await this.getActiveTableOrThrow(qrToken);
    const rawCookieToken = this.extractCookieToken(cookies, table.id);

    const openBillPromise = rawCookieToken
      ? this.prisma.bill.findFirst({
          where: {
            tableId: table.id,
            deviceTokenHash: sha256Hex(rawCookieToken),
            status: BillStatus.open,
            orders: { some: {} },
          },
          select: { id: true },
        })
      : Promise.resolve(null);

    const [categories, menus, toppings, warung, openBill] = await Promise.all([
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
      this.getWarungSettings(),
      openBillPromise,
    ]);

    return {
      table: {
        id: table.id,
        number: table.number,
        qrToken: table.qrToken,
        isActive: table.isActive,
      },
      warung,
      hasActiveBill: Boolean(openBill),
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

  private async loadExistingIdempotentResult(
    idempotencyKey: string,
    tableId: number,
    rawCookieToken?: string,
  ): Promise<{
    duplicated: true;
    cookieName: string;
    setCookieToken: null;
    bill: PublicBillDto;
    order: PublicBillOrderDto;
  } | null> {
    const existingOrder = await this.prisma.order.findUnique({
      where: { idempotencyKey },
      include: {
        bill: {
          include: BILL_INCLUDE,
        },
      },
    });

    if (!existingOrder) return null;

    if (existingOrder.bill.tableId !== tableId) {
      throw new ConflictException('Idempotency key sudah digunakan pada meja lain.');
    }

    if (
      rawCookieToken &&
      sha256Hex(rawCookieToken) !== existingOrder.bill.deviceTokenHash
    ) {
      throw new ConflictException(
        'Idempotency key tidak cocok dengan sesi tagihan ini.',
      );
    }

    const billDto = mapBillToDto(existingOrder.bill as BillRecordForDto);
    const orderDto =
      billDto.orders.find((o) => o.id === existingOrder.id) ??
      billDto.orders[billDto.orders.length - 1];

    return {
      duplicated: true,
      cookieName: getTableBillCookieName(tableId),
      setCookieToken: null,
      bill: billDto,
      order: orderDto,
    };
  }

  private async prepareOrderItems(
    dto: CreatePublicOrderDto,
  ): Promise<PreparedOrderItem[]> {
    const menuIds = new Set<number>();
    const toppingIds = new Set<number>();

    for (const item of dto.items) {
      if (item.kind === 'menu' && item.menuId !== undefined) {
        menuIds.add(item.menuId);
        for (const topping of item.toppings) {
          toppingIds.add(topping.toppingId);
        }
      } else if (item.kind === 'topping' && item.toppingId !== undefined) {
        toppingIds.add(item.toppingId);
      }
    }

    const [menus, toppings] = await Promise.all([
      menuIds.size > 0
        ? this.prisma.menu.findMany({
            where: { id: { in: [...menuIds] } },
            include: {
              category: { select: { isHidden: true } },
              menuToppings: { select: { toppingId: true } },
            },
          })
        : Promise.resolve([]),
      toppingIds.size > 0
        ? this.prisma.topping.findMany({
            where: { id: { in: [...toppingIds] } },
          })
        : Promise.resolve([]),
    ]);

    const menuMap = new Map(menus.map((m) => [m.id, m]));
    const toppingMap = new Map(toppings.map((t) => [t.id, t]));

    const preparedItems: PreparedOrderItem[] = [];

    for (const item of dto.items) {
      const cleanNote = item.note.trim();

      if (item.kind === 'menu') {
        const menu = menuMap.get(item.menuId!);
        if (!menu || menu.isHidden || menu.category.isHidden) {
          throw new BadRequestException(
            'Menu tidak ditemukan atau sudah disembunyikan.',
          );
        }
        if (!menu.isAvailable) {
          throw new ConflictException(`Menu "${menu.name}" sedang habis.`);
        }

        const allowedSet = new Set(menu.menuToppings.map((mt) => mt.toppingId));
        const mergedToppings = new Map<number, number>();
        for (const tInput of item.toppings) {
          mergedToppings.set(
            tInput.toppingId,
            (mergedToppings.get(tInput.toppingId) ?? 0) + tInput.qty,
          );
        }

        const childToppings: PreparedChildTopping[] = [];
        for (const [toppingId, perPortionQty] of mergedToppings.entries()) {
          const topping = toppingMap.get(toppingId);
          if (!topping || topping.isHidden) {
            throw new BadRequestException(
              'Topping tidak ditemukan atau sudah disembunyikan.',
            );
          }
          if (!topping.isAvailable) {
            throw new ConflictException(`Topping "${topping.name}" sedang habis.`);
          }
          if (!allowedSet.has(topping.id)) {
            throw new BadRequestException(
              `Topping "${topping.name}" tidak tersedia untuk menu "${menu.name}".`,
            );
          }
          childToppings.push({
            toppingId: topping.id,
            nameSnapshot: topping.name,
            priceSnapshot: topping.price,
            // Section 6: qty adalah jumlah total baris itu (subtotal = qty × price_snapshot).
            qty: perPortionQty * item.qty,
          });
        }

        preparedItems.push({
          menuId: menu.id,
          toppingId: null,
          nameSnapshot: menu.name,
          priceSnapshot: menu.price,
          qty: item.qty,
          note: cleanNote.length > 0 ? cleanNote : null,
          childToppings,
        });
      } else {
        const topping = toppingMap.get(item.toppingId!);
        if (!topping || topping.isHidden) {
          throw new BadRequestException(
            'Topping tidak ditemukan atau sudah disembunyikan.',
          );
        }
        if (!topping.isAvailable) {
          throw new ConflictException(`Topping "${topping.name}" sedang habis.`);
        }

        preparedItems.push({
          menuId: null,
          toppingId: topping.id,
          nameSnapshot: topping.name,
          priceSnapshot: topping.price,
          qty: item.qty,
          note: cleanNote.length > 0 ? cleanNote : null,
          childToppings: [],
        });
      }
    }

    return preparedItems;
  }

  async createOrder(
    qrToken: string,
    dto: CreatePublicOrderDto,
    cookies?: Record<string, unknown>,
  ): Promise<{
    duplicated: boolean;
    cookieName: string;
    setCookieToken: string | null;
    bill: PublicBillDto;
    order: PublicBillOrderDto;
  }> {
    const table = await this.getActiveTableOrThrow(qrToken);
    const rawCookieToken = this.extractCookieToken(cookies, table.id);
    const cookieName = getTableBillCookieName(table.id);

    const existingReplay = await this.loadExistingIdempotentResult(
      dto.idempotencyKey,
      table.id,
      rawCookieToken,
    );
    if (existingReplay) {
      return existingReplay;
    }

    const preparedItems = await this.prepareOrderItems(dto);
    const orderNote = dto.note?.trim() ?? '';

    try {
      const txResult = await this.prisma.$transaction(async (tx) => {
        let billId: number;
        let setCookieToken: string | null = null;

        const existingOpenBill = rawCookieToken
          ? await tx.bill.findFirst({
              where: {
                tableId: table.id,
                deviceTokenHash: sha256Hex(rawCookieToken),
                status: BillStatus.open,
              },
              select: { id: true, customerName: true },
            })
          : null;

        if (existingOpenBill) {
          billId = existingOpenBill.id;
          if (existingOpenBill.customerName !== dto.customerName) {
            await tx.bill.update({
              where: { id: billId },
              data: { customerName: dto.customerName },
            });
          }
        } else {
          const newRawToken = generateOpaqueToken(32);
          const createdBill = await tx.bill.create({
            data: {
              tableId: table.id,
              deviceTokenHash: sha256Hex(newRawToken),
              customerName: dto.customerName,
              status: BillStatus.open,
            },
            select: { id: true },
          });
          billId = createdBill.id;
          setCookieToken = newRawToken;
        }

        const createdOrder = await tx.order.create({
          data: {
            billId,
            status: OrderStatus.pending,
            note: orderNote.length > 0 ? orderNote : null,
            idempotencyKey: dto.idempotencyKey,
          },
          select: { id: true },
        });

        for (const item of preparedItems) {
          const parentItem = await tx.orderItem.create({
            data: {
              orderId: createdOrder.id,
              parentItemId: null,
              menuId: item.menuId,
              toppingId: item.toppingId,
              nameSnapshot: item.nameSnapshot,
              priceSnapshot: item.priceSnapshot,
              qty: item.qty,
              note: item.note,
            },
            select: { id: true },
          });

          if (item.childToppings.length > 0) {
            await tx.orderItem.createMany({
              data: item.childToppings.map((child) => ({
                orderId: createdOrder.id,
                parentItemId: parentItem.id,
                menuId: null,
                toppingId: child.toppingId,
                nameSnapshot: child.nameSnapshot,
                priceSnapshot: child.priceSnapshot,
                qty: child.qty,
                note: null,
              })),
            });
          }
        }

        const fullBill = await tx.bill.findUniqueOrThrow({
          where: { id: billId },
          include: BILL_INCLUDE,
        });

        return {
          createdOrderId: createdOrder.id,
          setCookieToken,
          fullBill,
        };
      });

      const billDto = mapBillToDto(txResult.fullBill as BillRecordForDto);
      const orderDto =
        billDto.orders.find((o) => o.id === txResult.createdOrderId) ??
        billDto.orders[billDto.orders.length - 1];

      return {
        duplicated: false,
        cookieName,
        setCookieToken: txResult.setCookieToken,
        bill: billDto,
        order: orderDto,
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        const concurrentReplay = await this.loadExistingIdempotentResult(
          dto.idempotencyKey,
          table.id,
          rawCookieToken,
        );
        if (concurrentReplay) {
          return concurrentReplay;
        }
      }
      throw error;
    }
  }

  async getBillByQrToken(
    qrToken: string,
    cookies?: Record<string, unknown>,
  ) {
    const table = await this.getActiveTableOrThrow(qrToken);
    const rawCookieToken = this.extractCookieToken(cookies, table.id);

    if (!rawCookieToken) {
      throw new NotFoundException('Tagihan tidak ditemukan untuk perangkat ini.');
    }

    const tokenHash = sha256Hex(rawCookieToken);
    const [bill, warung] = await Promise.all([
      this.prisma.bill.findFirst({
        where: {
          tableId: table.id,
          deviceTokenHash: tokenHash,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: BILL_INCLUDE,
      }),
      this.getWarungSettings(),
    ]);

    if (!bill) {
      throw new NotFoundException('Tagihan tidak ditemukan untuk perangkat ini.');
    }

    return {
      table: {
        id: table.id,
        number: table.number,
        qrToken: table.qrToken,
        isActive: table.isActive,
      },
      warung,
      bill: mapBillToDto(bill as BillRecordForDto),
    };
  }
}
