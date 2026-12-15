import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { generateQrToken } from '../common/crypto.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface TableDto {
  id: number;
  number: number;
  qrToken: string;
  isActive: boolean;
  billCount: number;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class AdminTablesService {
  constructor(private readonly prisma: PrismaService) {}

  private toDto(table: {
    id: number;
    number: number;
    qrToken: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    _count: { bills: number };
  }): TableDto {
    return {
      id: table.id,
      number: table.number,
      qrToken: table.qrToken,
      isActive: table.isActive,
      billCount: table._count.bills,
      createdAt: table.createdAt,
      updatedAt: table.updatedAt,
    };
  }

  async findAll(): Promise<TableDto[]> {
    const tables = await this.prisma.table.findMany({
      orderBy: { number: 'asc' },
      include: { _count: { select: { bills: true } } },
    });
    return tables.map((t) => this.toDto(t));
  }

  async create(number: number): Promise<TableDto> {
    const existing = await this.prisma.table.findUnique({ where: { number } });
    if (existing) {
      throw new ConflictException(`Meja ${number} sudah ada.`);
    }

    const qrToken = await this.generateUniqueQrToken(number);
    const created = await this.prisma.table.create({
      data: {
        number,
        qrToken,
        isActive: true,
      },
      include: { _count: { select: { bills: true } } },
    });
    return this.toDto(created);
  }

  async update(
    id: number,
    input: { number?: number; isActive?: boolean; regenerateToken?: boolean },
  ): Promise<TableDto> {
    const existing = await this.prisma.table.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Meja tidak ditemukan.');
    }

    const nextNumber = input.number ?? existing.number;
    if (input.number !== undefined && input.number !== existing.number) {
      const conflict = await this.prisma.table.findUnique({
        where: { number: input.number },
      });
      if (conflict) {
        throw new ConflictException(`Meja ${input.number} sudah ada.`);
      }
    }

    const nextQrToken = input.regenerateToken
      ? await this.generateUniqueQrToken(nextNumber)
      : existing.qrToken;

    const updated = await this.prisma.table.update({
      where: { id },
      data: {
        number: nextNumber,
        isActive: input.isActive ?? existing.isActive,
        qrToken: nextQrToken,
      },
      include: { _count: { select: { bills: true } } },
    });
    return this.toDto(updated);
  }

  async remove(id: number): Promise<void> {
    const existing = await this.prisma.table.findUnique({
      where: { id },
      include: { _count: { select: { bills: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Meja tidak ditemukan.');
    }
    if (existing._count.bills > 0) {
      throw new ConflictException(
        'Meja yang sudah memiliki riwayat tagihan tidak dapat dihapus. Nonaktifkan meja saja.',
      );
    }

    await this.prisma.table.delete({ where: { id } });
  }

  private async generateUniqueQrToken(tableNumber: number): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateQrToken(tableNumber);
      const clash = await this.prisma.table.findUnique({
        where: { qrToken: candidate },
      });
      if (!clash) return candidate;
    }
    throw new ConflictException('Gagal membuat token QR unik. Silakan coba lagi.');
  }
}
