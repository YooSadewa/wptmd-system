import { describe, expect, it } from 'vitest';
import {
  generateOpaqueToken,
  generateQrToken,
  hashSecret,
  sha256Hex,
  verifySecret,
} from './crypto.js';

describe('crypto helpers', () => {
  it('hashes and verifies secrets with scrypt', async () => {
    const hash = await hashSecret('makdewa123');
    expect(hash.startsWith('scrypt:')).toBe(true);
    await expect(verifySecret('makdewa123', hash)).resolves.toBe(true);
    await expect(verifySecret('wrong-pass', hash)).resolves.toBe(false);
    await expect(verifySecret('makdewa123', 'invalid-format')).resolves.toBe(false);
    await expect(verifySecret('makdewa123', null)).resolves.toBe(false);
  });

  it('generates opaque tokens and sha256 digests', () => {
    const t1 = generateOpaqueToken();
    const t2 = generateOpaqueToken();
    expect(t1).not.toBe(t2);
    expect(sha256Hex(t1)).toHaveLength(64);
  });

  it('generates formatted random QR tokens', () => {
    const token = generateQrToken(7);
    expect(token).toMatch(/^MDW-M07-[A-Z2-9]{8}$/);
  });
});
