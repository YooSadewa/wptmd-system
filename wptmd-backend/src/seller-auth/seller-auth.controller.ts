import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { z } from 'zod';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { SellerAuthGuard, type SellerRequest } from './seller-auth.guard.js';
import { SellerAuthService } from './seller-auth.service.js';

const pinLoginSchema = z.object({
  pin: z
    .string({ message: 'PIN wajib diisi.' })
    .trim()
    .regex(/^\d{4}$/, 'PIN harus tepat 4 angka.'),
});

const deviceTokenSchema = z.object({
  fcmToken: z
    .string({ message: 'FCM token wajib diisi.' })
    .trim()
    .min(1, 'FCM token wajib diisi.')
    .max(512, 'FCM token terlalu panjang.'),
});

type PinLoginDto = z.infer<typeof pinLoginSchema>;
type DeviceTokenDto = z.infer<typeof deviceTokenSchema>;

@Controller()
export class SellerAuthController {
  constructor(private readonly sellerAuthService: SellerAuthService) {}

  @Post('auth/pin')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async loginWithPin(
    @Body(new ZodValidationPipe(pinLoginSchema)) body: PinLoginDto,
  ) {
    return this.sellerAuthService.loginWithPin(body.pin);
  }

  @Get('auth/me')
  @UseGuards(SellerAuthGuard)
  me(@Req() req: SellerRequest) {
    return { user: req.sellerUser };
  }

  @Post('auth/logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SellerAuthGuard)
  async logout(@Req() req: SellerRequest) {
    await this.sellerAuthService.logoutBearerToken(req.headers.authorization);
    return { ok: true };
  }

  @Get('app-version')
  async getAppVersion() {
    return this.sellerAuthService.getAppVersion();
  }

  @Post('device-tokens')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SellerAuthGuard)
  async registerDeviceToken(
    @Req() req: SellerRequest,
    @Body(new ZodValidationPipe(deviceTokenSchema)) body: DeviceTokenDto,
  ) {
    return this.sellerAuthService.registerDeviceToken(
      req.sellerUser!.id,
      body.fcmToken,
    );
  }
}
