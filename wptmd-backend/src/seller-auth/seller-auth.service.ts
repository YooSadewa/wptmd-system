import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthTokenType, UserRole } from '../generated/prisma/client.js';
import { generateOpaqueToken, sha256Hex, verifySecret } from '../common/crypto.js';
import { PrismaService } from '../prisma/prisma.service.js';

export const SELLER_TOKEN_TTL_MS = 90 * 24 * 60 * 60 * 1000;

export interface AuthenticatedSeller {
  id: number;
  name: string;
  role: UserRole;
}

function extractBearerToken(authHeader: string | undefined): string | undefined {
  if (!authHeader) return undefined;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const token = match?.[1]?.trim();
  return token && token.length > 0 ? token : undefined;
}

@Injectable()
export class SellerAuthService {
  constructor(private readonly prisma: PrismaService) {}

  async loginWithPin(
    pin: string,
  ): Promise<{ token: string; user: AuthenticatedSeller }> {
    const sellers = await this.prisma.user.findMany({
      where: {
        role: UserRole.seller,
        pinHash: { not: null },
      },
      orderBy: { id: 'asc' },
    });

    let matchedSeller: (typeof sellers)[number] | null = null;
    for (const seller of sellers) {
      if (await verifySecret(pin, seller.pinHash)) {
        matchedSeller = seller;
        break;
      }
    }

    if (!matchedSeller) {
      throw new UnauthorizedException('PIN salah.');
    }

    const rawToken = generateOpaqueToken(32);
    const tokenHash = sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + SELLER_TOKEN_TTL_MS);

    await this.prisma.authToken.create({
      data: {
        userId: matchedSeller.id,
        tokenHash,
        tokenType: AuthTokenType.seller_bearer,
        expiresAt,
      },
    });

    return {
      token: rawToken,
      user: {
        id: matchedSeller.id,
        name: matchedSeller.name,
        role: matchedSeller.role,
      },
    };
  }

  async validateBearerToken(
    authHeader: string | undefined,
  ): Promise<AuthenticatedSeller> {
    const rawToken = extractBearerToken(authHeader);
    if (!rawToken) {
      throw new UnauthorizedException(
        'Token penjual tidak ditemukan. Silakan masuk kembali.',
      );
    }

    const tokenHash = sha256Hex(rawToken);
    const record = await this.prisma.authToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (
      !record ||
      record.tokenType !== AuthTokenType.seller_bearer ||
      record.revokedAt !== null ||
      record.expiresAt <= new Date() ||
      record.user.role !== UserRole.seller
    ) {
      throw new UnauthorizedException(
        'Token penjual tidak valid atau sudah berakhir.',
      );
    }

    return {
      id: record.user.id,
      name: record.user.name,
      role: record.user.role,
    };
  }

  async logoutBearerToken(authHeader: string | undefined): Promise<void> {
    const rawToken = extractBearerToken(authHeader);
    if (!rawToken) return;

    const tokenHash = sha256Hex(rawToken);
    await this.prisma.authToken.updateMany({
      where: {
        tokenHash,
        tokenType: AuthTokenType.seller_bearer,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  async registerDeviceToken(userId: number, fcmToken: string) {
    const record = await this.prisma.deviceToken.upsert({
      where: { fcmToken },
      update: { userId },
      create: { userId, fcmToken },
    });

    return {
      ok: true,
      id: record.id,
      fcmToken: record.fcmToken,
    };
  }

  async getAppVersion() {
    const rows = await this.prisma.setting.findMany({
      where: {
        key: { in: ['app_latest_version', 'app_download_url'] },
      },
    });
    const map = new Map(rows.map((r) => [r.key, r.value]));
    const rawDownloadUrl = (map.get('app_download_url') ?? '').trim();

    return {
      latestVersion: map.get('app_latest_version') ?? '1.0.0',
      downloadUrl: rawDownloadUrl.length > 0 ? rawDownloadUrl : null,
    };
  }
}
