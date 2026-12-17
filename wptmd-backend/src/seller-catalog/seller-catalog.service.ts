import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  removeLocalUploadIfExists,
  saveMenuImageFile,
} from '../common/upload.utils.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateCategoryDto,
  CreateMenuDto,
  CreateToppingDto,
  UpdateCategoryDto,
  UpdateMenuDto,
  UpdateToppingDto,
} from './seller-catalog.dto.js';

export interface UploadedMenuPhoto {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

export interface SellerCategoryDto {
  id: number;
  name: string;
  sortOrder: number;
  isHidden: boolean;
}

export interface SellerToppingDto {
  id: number;
  name: string;
  price: number;
  isAvailable: boolean;
  isHidden: boolean;
}

export interface SellerMenuDto {
  id: number;
  categoryId: number;
  name: string;
  price: number;
  photoPath: string | null;
  isAvailable: boolean;
  isHidden: boolean;
  allowedToppingIds: number[];
}

function mapMenuDto(menu: {
  id: number;
  categoryId: number;
  name: string;
  price: number;
  photoPath: string | null;
  isAvailable: boolean;
  isHidden: boolean;
  menuToppings: Array<{ toppingId: number }>;
}): SellerMenuDto {
  return {
    id: menu.id,
    categoryId: menu.categoryId,
    name: menu.name,
    price: menu.price,
    photoPath: menu.photoPath,
    isAvailable: menu.isAvailable,
    isHidden: menu.isHidden,
    allowedToppingIds: menu.menuToppings.map((mt) => mt.toppingId),
  };
}

@Injectable()
export class SellerCatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  private getUploadDir(): string {
    return this.configService.get<string>('UPLOAD_DIR') ?? './uploads';
  }

  // ==================== Categories ====================

  async findCategories(): Promise<SellerCategoryDto[]> {
    const categories = await this.prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    });
    return categories.map((c) => ({
      id: c.id,
      name: c.name,
      sortOrder: c.sortOrder,
      isHidden: c.isHidden,
    }));
  }

  async createCategory(input: CreateCategoryDto): Promise<SellerCategoryDto> {
    let sortOrder = input.sortOrder;
    if (sortOrder === undefined) {
      const agg = await this.prisma.category.aggregate({
        _max: { sortOrder: true },
      });
      sortOrder = (agg._max.sortOrder ?? 0) + 1;
    }

    const created = await this.prisma.category.create({
      data: {
        name: input.name,
        sortOrder,
        isHidden: input.isHidden ?? false,
      },
    });

    return {
      id: created.id,
      name: created.name,
      sortOrder: created.sortOrder,
      isHidden: created.isHidden,
    };
  }

  async updateCategory(
    id: number,
    input: UpdateCategoryDto,
  ): Promise<SellerCategoryDto> {
    const existing = await this.prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Kategori tidak ditemukan.');
    }

    const updated = await this.prisma.category.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        ...(input.isHidden !== undefined ? { isHidden: input.isHidden } : {}),
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      sortOrder: updated.sortOrder,
      isHidden: updated.isHidden,
    };
  }

  // ==================== Toppings ====================

  async findToppings(): Promise<SellerToppingDto[]> {
    const toppings = await this.prisma.topping.findMany({
      orderBy: { id: 'asc' },
    });
    return toppings.map((t) => ({
      id: t.id,
      name: t.name,
      price: t.price,
      isAvailable: t.isAvailable,
      isHidden: t.isHidden,
    }));
  }

  async createTopping(input: CreateToppingDto): Promise<SellerToppingDto> {
    const created = await this.prisma.topping.create({
      data: {
        name: input.name,
        price: input.price,
        isAvailable: input.isAvailable ?? true,
        isHidden: input.isHidden ?? false,
      },
    });

    return {
      id: created.id,
      name: created.name,
      price: created.price,
      isAvailable: created.isAvailable,
      isHidden: created.isHidden,
    };
  }

  async updateTopping(
    id: number,
    input: UpdateToppingDto,
  ): Promise<SellerToppingDto> {
    const existing = await this.prisma.topping.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Topping tidak ditemukan.');
    }

    const updated = await this.prisma.topping.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.price !== undefined ? { price: input.price } : {}),
        ...(input.isAvailable !== undefined
          ? { isAvailable: input.isAvailable }
          : {}),
        ...(input.isHidden !== undefined ? { isHidden: input.isHidden } : {}),
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      price: updated.price,
      isAvailable: updated.isAvailable,
      isHidden: updated.isHidden,
    };
  }

  // ==================== Menus ====================

  private async ensureCategoryAndToppingsExist(
    categoryId?: number,
    toppingIds?: number[],
  ): Promise<void> {
    if (categoryId !== undefined) {
      const category = await this.prisma.category.findUnique({
        where: { id: categoryId },
        select: { id: true },
      });
      if (!category) {
        throw new BadRequestException('Kategori tidak ditemukan.');
      }
    }

    if (toppingIds !== undefined && toppingIds.length > 0) {
      const foundCount = await this.prisma.topping.count({
        where: { id: { in: toppingIds } },
      });
      if (foundCount !== toppingIds.length) {
        throw new BadRequestException(
          'Satu atau lebih topping tidak ditemukan.',
        );
      }
    }
  }

  async findMenus(): Promise<SellerMenuDto[]> {
    const menus = await this.prisma.menu.findMany({
      orderBy: { id: 'asc' },
      include: {
        menuToppings: {
          orderBy: { toppingId: 'asc' },
          select: { toppingId: true },
        },
      },
    });
    return menus.map(mapMenuDto);
  }

  async createMenu(
    input: CreateMenuDto,
    photoFile?: UploadedMenuPhoto,
  ): Promise<SellerMenuDto> {
    const toppingIds = input.toppingIds ?? [];
    await this.ensureCategoryAndToppingsExist(input.categoryId, toppingIds);

    const uploadDir = this.getUploadDir();
    let savedPhotoPath: string | null = null;
    if (photoFile) {
      savedPhotoPath = await saveMenuImageFile(uploadDir, photoFile.buffer);
    }

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const menu = await tx.menu.create({
          data: {
            categoryId: input.categoryId,
            name: input.name,
            price: input.price,
            photoPath: savedPhotoPath,
            isAvailable: input.isAvailable ?? true,
            isHidden: input.isHidden ?? false,
          },
        });

        if (toppingIds.length > 0) {
          await tx.menuTopping.createMany({
            data: toppingIds.map((toppingId) => ({
              menuId: menu.id,
              toppingId,
            })),
          });
        }

        return tx.menu.findUniqueOrThrow({
          where: { id: menu.id },
          include: {
            menuToppings: {
              orderBy: { toppingId: 'asc' },
              select: { toppingId: true },
            },
          },
        });
      });

      return mapMenuDto(created);
    } catch (error) {
      if (savedPhotoPath) {
        await removeLocalUploadIfExists(uploadDir, savedPhotoPath);
      }
      throw error;
    }
  }

  async updateMenu(
    id: number,
    input: UpdateMenuDto,
    photoFile?: UploadedMenuPhoto,
  ): Promise<SellerMenuDto> {
    const hasAnyField =
      input.categoryId !== undefined ||
      input.name !== undefined ||
      input.price !== undefined ||
      input.isAvailable !== undefined ||
      input.isHidden !== undefined ||
      input.removePhoto === true ||
      input.toppingIds !== undefined ||
      photoFile !== undefined;

    if (!hasAnyField) {
      throw new BadRequestException('Tidak ada perubahan yang dikirim.');
    }

    const existing = await this.prisma.menu.findUnique({
      where: { id },
      select: { id: true, photoPath: true },
    });
    if (!existing) {
      throw new NotFoundException('Menu tidak ditemukan.');
    }

    await this.ensureCategoryAndToppingsExist(
      input.categoryId,
      input.toppingIds,
    );

    const uploadDir = this.getUploadDir();
    let newPhotoPath: string | null | undefined;
    if (photoFile) {
      newPhotoPath = await saveMenuImageFile(uploadDir, photoFile.buffer);
    } else if (input.removePhoto) {
      newPhotoPath = null;
    }

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        await tx.menu.update({
          where: { id },
          data: {
            ...(input.categoryId !== undefined
              ? { categoryId: input.categoryId }
              : {}),
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.price !== undefined ? { price: input.price } : {}),
            ...(input.isAvailable !== undefined
              ? { isAvailable: input.isAvailable }
              : {}),
            ...(input.isHidden !== undefined
              ? { isHidden: input.isHidden }
              : {}),
            ...(newPhotoPath !== undefined ? { photoPath: newPhotoPath } : {}),
          },
        });

        if (input.toppingIds !== undefined) {
          await tx.menuTopping.deleteMany({ where: { menuId: id } });
          if (input.toppingIds.length > 0) {
            await tx.menuTopping.createMany({
              data: input.toppingIds.map((toppingId) => ({
                menuId: id,
                toppingId,
              })),
            });
          }
        }

        return tx.menu.findUniqueOrThrow({
          where: { id },
          include: {
            menuToppings: {
              orderBy: { toppingId: 'asc' },
              select: { toppingId: true },
            },
          },
        });
      });

      if (newPhotoPath !== undefined && existing.photoPath) {
        await removeLocalUploadIfExists(uploadDir, existing.photoPath);
      }

      return mapMenuDto(updated);
    } catch (error) {
      if (typeof newPhotoPath === 'string') {
        await removeLocalUploadIfExists(uploadDir, newPhotoPath);
      }
      throw error;
    }
  }
}
