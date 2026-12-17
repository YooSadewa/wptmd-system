import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

export type ImageExt = 'png' | 'jpg' | 'webp';

export function detectImageExtension(buffer: Buffer): ImageExt | null {
  if (buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

export async function saveImageFile(
  uploadRootDir: string,
  subDir: string,
  filePrefix: string,
  buffer: Buffer,
): Promise<string> {
  if (buffer.length === 0) {
    throw new BadRequestException('File gambar kosong.');
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new BadRequestException('Ukuran gambar maksimal 2 MB.');
  }

  const ext = detectImageExtension(buffer);
  if (!ext) {
    throw new BadRequestException('Format gambar harus PNG, JPG, atau WEBP.');
  }

  const targetDir = resolve(uploadRootDir, subDir);
  await mkdir(targetDir, { recursive: true });

  const fileName = `${filePrefix}-${randomUUID()}.${ext}`;
  const fullPath = join(targetDir, fileName);
  await writeFile(fullPath, buffer);

  return `/uploads/${subDir}/${fileName}`;
}

export async function saveQrisImageFile(
  uploadRootDir: string,
  buffer: Buffer,
): Promise<string> {
  return saveImageFile(uploadRootDir, 'qris', 'qris', buffer);
}

export async function saveMenuImageFile(
  uploadRootDir: string,
  buffer: Buffer,
): Promise<string> {
  return saveImageFile(uploadRootDir, 'menus', 'menu', buffer);
}

export async function removeLocalUploadIfExists(
  uploadRootDir: string,
  publicPath: string | null | undefined,
): Promise<void> {
  if (!publicPath || !publicPath.startsWith('/uploads/')) return;
  const relativePath = publicPath.slice('/uploads/'.length);
  if (!relativePath || relativePath.includes('..')) return;
  const fullPath = resolve(uploadRootDir, relativePath);
  const rootResolved = resolve(uploadRootDir);
  if (!fullPath.startsWith(rootResolved)) return;
  try {
    await unlink(fullPath);
  } catch {
    // Ignore missing files during cleanup
  }
}
