import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '../generated/prisma/client.js';
import { hashSecret, verifySecret } from '../common/crypto.js';
import {
  removeLocalUploadIfExists,
  saveQrisImageFile,
} from '../common/upload.utils.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface AdminSettingsDto {
  warungName: string;
  qrisMerchantName: string;
  qrisNmid: string;
  qrisImageUrl: string | null;
  hasSellerPin: boolean;
}

export interface UploadedImageFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

export interface UpdateAdminSettingsInput {
  warungName?: string;
  qrisMerchantName?: string;
  qrisNmid?: string;
  removeQrisImage?: boolean;
  oldPin?: string;
  newPin?: string;
  confirmPin?: string;
}

const DEFAULT_SETTINGS = {
  warung_name: 'Warung Pempek dan Tekwan Mak Dewa',
  qris_merchant_name: 'QRIS Mak Dewa',
  qris_nmid: 'ID1020304050',
  qris_image_path: '',
};

@Injectable()
export class AdminSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  private getUploadDir(): string {
    return this.configService.get<string>('UPLOAD_DIR') ?? './uploads';
  }

  async getSettings(): Promise<AdminSettingsDto> {
    const [rows, seller] = await Promise.all([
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
      this.prisma.user.findFirst({
        where: { role: UserRole.seller },
        select: { pinHash: true },
      }),
    ]);

    const map = new Map(rows.map((r) => [r.key, r.value]));
    const imagePath = map.get('qris_image_path') ?? '';

    return {
      warungName: map.get('warung_name') ?? DEFAULT_SETTINGS.warung_name,
      qrisMerchantName:
        map.get('qris_merchant_name') ?? DEFAULT_SETTINGS.qris_merchant_name,
      qrisNmid: map.get('qris_nmid') ?? DEFAULT_SETTINGS.qris_nmid,
      qrisImageUrl: imagePath.length > 0 ? imagePath : null,
      hasSellerPin: Boolean(seller?.pinHash),
    };
  }

  async updateSettings(
    input: UpdateAdminSettingsInput,
    qrisFile?: UploadedImageFile,
  ): Promise<AdminSettingsDto & { pinUpdated: boolean }> {
    let pinUpdated = false;

    if (input.newPin !== undefined && input.newPin !== '') {
      if (!/^\d{4}$/.test(input.newPin)) {
        throw new BadRequestException('PIN baru harus tepat 4 angka.');
      }
      if (input.newPin !== input.confirmPin) {
        throw new BadRequestException('Konfirmasi PIN baru tidak sama.');
      }

      const seller = await this.prisma.user.findFirst({
        where: { role: UserRole.seller },
      });

      if (seller?.pinHash) {
        if (!input.oldPin) {
          throw new BadRequestException('PIN lama wajib diisi.');
        }
        const matches = await verifySecret(input.oldPin, seller.pinHash);
        if (!matches) {
          throw new BadRequestException('PIN lama tidak sesuai.');
        }
      }

      const nextPinHash = await hashSecret(input.newPin);
      if (seller) {
        await this.prisma.user.update({
          where: { id: seller.id },
          data: { pinHash: nextPinHash },
        });
      } else {
        await this.prisma.user.create({
          data: {
            name: 'Penjual Mak Dewa',
            pinHash: nextPinHash,
            role: UserRole.seller,
          },
        });
      }
      pinUpdated = true;
    }

    const uploadDir = this.getUploadDir();
    let nextQrisImagePath: string | undefined;

    if (qrisFile) {
      const currentSetting = await this.prisma.setting.findUnique({
        where: { key: 'qris_image_path' },
      });
      nextQrisImagePath = await saveQrisImageFile(uploadDir, qrisFile.buffer);
      await removeLocalUploadIfExists(uploadDir, currentSetting?.value);
    } else if (input.removeQrisImage) {
      const currentSetting = await this.prisma.setting.findUnique({
        where: { key: 'qris_image_path' },
      });
      await removeLocalUploadIfExists(uploadDir, currentSetting?.value);
      nextQrisImagePath = '';
    }

    const updates: Array<{ key: string; value: string }> = [];
    if (input.warungName !== undefined) {
      updates.push({ key: 'warung_name', value: input.warungName.trim() });
    }
    if (input.qrisMerchantName !== undefined) {
      updates.push({
        key: 'qris_merchant_name',
        value: input.qrisMerchantName.trim(),
      });
    }
    if (input.qrisNmid !== undefined) {
      updates.push({ key: 'qris_nmid', value: input.qrisNmid.trim() });
    }
    if (nextQrisImagePath !== undefined) {
      updates.push({ key: 'qris_image_path', value: nextQrisImagePath });
    }

    if (updates.length > 0) {
      await this.prisma.$transaction(
        updates.map((u) =>
          this.prisma.setting.upsert({
            where: { key: u.key },
            update: { value: u.value },
            create: { key: u.key, value: u.value },
          }),
        ),
      );
    }

    const latest = await this.getSettings();
    return {
      ...latest,
      pinUpdated,
    };
  }
}
