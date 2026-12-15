import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  detectImageExtension,
  removeLocalUploadIfExists,
  saveQrisImageFile,
} from './upload.utils.js';

describe('upload utils', () => {
  let tempDir: string | null = null;

  afterEach(async () => {
    if (tempDir) {
      await rm(tempDir, { recursive: true, force: true });
      tempDir = null;
    }
  });

  it('detects png, jpeg, and webp magic bytes and rejects non-images', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const webp = Buffer.from('RIFF1234WEBPVP8 ', 'ascii');
    const txt = Buffer.from('not-an-image-file', 'utf8');

    expect(detectImageExtension(png)).toBe('png');
    expect(detectImageExtension(jpg)).toBe('jpg');
    expect(detectImageExtension(webp)).toBe('webp');
    expect(detectImageExtension(txt)).toBeNull();
  });

  it('saves valid QRIS image and removes it on cleanup', async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'wptmd-upload-test-'));
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

    const savedUrl = await saveQrisImageFile(tempDir, png);
    expect(savedUrl).toMatch(/^\/uploads\/qris\/qris-.*\.png$/);

    await removeLocalUploadIfExists(tempDir, savedUrl);
  });
});
