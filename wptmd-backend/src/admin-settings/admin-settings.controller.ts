import {
  Body,
  Controller,
  Get,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import { AdminAuthGuard } from '../admin-auth/admin-auth.guard.js';
import { MAX_IMAGE_BYTES } from '../common/upload.utils.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  AdminSettingsService,
  type UploadedImageFile,
} from './admin-settings.service.js';

const updateSettingsSchema = z.object({
  warungName: z
    .string()
    .trim()
    .min(1, 'Nama warung tidak boleh kosong.')
    .max(120, 'Nama warung maksimal 120 karakter.')
    .optional(),
  qrisMerchantName: z
    .string()
    .trim()
    .min(1, 'Nama merchant QRIS tidak boleh kosong.')
    .max(120, 'Nama merchant QRIS maksimal 120 karakter.')
    .optional(),
  qrisNmid: z
    .string()
    .trim()
    .max(64, 'NMID maksimal 64 karakter.')
    .optional(),
  removeQrisImage: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
  oldPin: z.string().optional(),
  newPin: z.string().optional(),
  confirmPin: z.string().optional(),
});

type UpdateSettingsDto = z.infer<typeof updateSettingsSchema>;

@Controller('admin/settings')
@UseGuards(AdminAuthGuard)
export class AdminSettingsController {
  constructor(private readonly settingsService: AdminSettingsService) {}

  @Get()
  async getSettings() {
    return this.settingsService.getSettings();
  }

  @Put()
  @UseInterceptors(
    FileInterceptor('qrisImage', {
      limits: { fileSize: MAX_IMAGE_BYTES },
    }),
  )
  async updateSettings(
    @Body(new ZodValidationPipe(updateSettingsSchema)) body: UpdateSettingsDto,
    @UploadedFile() qrisImage?: UploadedImageFile,
  ) {
    return this.settingsService.updateSettings(body, qrisImage);
  }
}
