import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthTokenType, UserRole } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { generateOpaqueToken, sha256Hex, verifySecret } from '../common/crypto.js';

export const ADMIN_SESSION_COOKIE = 'wptmd_admin_session';
export const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface AuthenticatedAdmin {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

@Injectable()
export class AdminAuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(
    email: string,
    password: string,
  ): Promise<{ rawToken: string; user: AuthenticatedAdmin }> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user || user.role !== UserRole.admin) {
      throw new UnauthorizedException('Email atau kata sandi salah.');
    }

    const passwordValid = await verifySecret(password, user.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Email atau kata sandi salah.');
    }

    const rawToken = generateOpaqueToken(32);
    const tokenHash = sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + ADMIN_SESSION_TTL_MS);

    await this.prisma.authToken.create({
      data: {
        userId: user.id,
        tokenHash,
        tokenType: AuthTokenType.admin_session,
        expiresAt,
      },
    });

    return {
      rawToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email ?? normalizedEmail,
        role: user.role,
      },
    };
  }

  async validateSession(rawToken: string | undefined): Promise<AuthenticatedAdmin> {
    if (!rawToken) {
      throw new UnauthorizedException('Sesi admin tidak ditemukan. Silakan masuk kembali.');
    }

    const tokenHash = sha256Hex(rawToken);
    const record = await this.prisma.authToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (
      !record ||
      record.tokenType !== AuthTokenType.admin_session ||
      record.revokedAt !== null ||
      record.expiresAt <= new Date() ||
      record.user.role !== UserRole.admin
    ) {
      throw new UnauthorizedException('Sesi admin tidak valid atau sudah berakhir.');
    }

    return {
      id: record.user.id,
      name: record.user.name,
      email: record.user.email ?? '',
      role: record.user.role,
    };
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const tokenHash = sha256Hex(rawToken);
    await this.prisma.authToken.updateMany({
      where: {
        tokenHash,
        tokenType: AuthTokenType.admin_session,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }
}
