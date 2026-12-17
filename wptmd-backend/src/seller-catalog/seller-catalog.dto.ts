import { z } from 'zod';

const optionalBooleanField = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .transform((v) => v === true || v === 'true')
  .optional();

const optionalPositiveIntArrayField = z
  .unknown()
  .optional()
  .transform((raw, ctx): number[] | undefined => {
    if (raw === undefined || raw === null) {
      return undefined;
    }

    let items: unknown[];
    if (Array.isArray(raw)) {
      items = raw;
    } else if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed.length === 0) {
        return undefined;
      }
      if (trimmed.startsWith('[')) {
        try {
          const parsed: unknown = JSON.parse(trimmed);
          if (!Array.isArray(parsed)) {
            ctx.addIssue({
              code: 'custom',
              message: 'toppingIds harus berupa array ID.',
            });
            return z.NEVER;
          }
          items = parsed;
        } catch {
          ctx.addIssue({
            code: 'custom',
            message: 'Format toppingIds tidak valid.',
          });
          return z.NEVER;
        }
      } else {
        items = trimmed.split(',').map((part) => part.trim());
      }
    } else {
      ctx.addIssue({
        code: 'custom',
        message: 'toppingIds harus berupa array ID.',
      });
      return z.NEVER;
    }

    const result: number[] = [];
    for (const entry of items) {
      const num =
        typeof entry === 'number'
          ? entry
          : typeof entry === 'string' && /^\d+$/.test(entry.trim())
            ? Number(entry.trim())
            : NaN;

      if (!Number.isInteger(num) || num <= 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'Setiap toppingId harus bilangan bulat positif.',
        });
        return z.NEVER;
      }
      result.push(num);
    }

    return [...new Set(result)];
  });

export const createCategorySchema = z.object({
  name: z
    .string({ message: 'Nama kategori wajib diisi.' })
    .trim()
    .min(1, 'Nama kategori tidak boleh kosong.')
    .max(100, 'Nama kategori maksimal 100 karakter.'),
  sortOrder: z
    .number({ message: 'Urutan kategori harus berupa angka.' })
    .int('Urutan kategori harus bilangan bulat.')
    .min(0, 'Urutan kategori minimal 0.')
    .max(9999, 'Urutan kategori maksimal 9999.')
    .optional(),
  isHidden: z.boolean({ message: 'isHidden harus boolean.' }).optional(),
});

export const updateCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Nama kategori tidak boleh kosong.')
      .max(100, 'Nama kategori maksimal 100 karakter.')
      .optional(),
    sortOrder: z
      .number({ message: 'Urutan kategori harus berupa angka.' })
      .int('Urutan kategori harus bilangan bulat.')
      .min(0, 'Urutan kategori minimal 0.')
      .max(9999, 'Urutan kategori maksimal 9999.')
      .optional(),
    isHidden: z.boolean({ message: 'isHidden harus boolean.' }).optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.sortOrder !== undefined ||
      data.isHidden !== undefined,
    { message: 'Tidak ada perubahan yang dikirim.' },
  );

export const createToppingSchema = z.object({
  name: z
    .string({ message: 'Nama topping wajib diisi.' })
    .trim()
    .min(1, 'Nama topping tidak boleh kosong.')
    .max(100, 'Nama topping maksimal 100 karakter.'),
  price: z
    .number({ message: 'Harga topping harus berupa angka.' })
    .int('Harga topping harus bilangan bulat rupiah.')
    .min(0, 'Harga topping tidak boleh negatif.')
    .max(100_000_000, 'Harga topping terlalu besar.'),
  isAvailable: z.boolean({ message: 'isAvailable harus boolean.' }).optional(),
  isHidden: z.boolean({ message: 'isHidden harus boolean.' }).optional(),
});

export const updateToppingSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Nama topping tidak boleh kosong.')
      .max(100, 'Nama topping maksimal 100 karakter.')
      .optional(),
    price: z
      .number({ message: 'Harga topping harus berupa angka.' })
      .int('Harga topping harus bilangan bulat rupiah.')
      .min(0, 'Harga topping tidak boleh negatif.')
      .max(100_000_000, 'Harga topping terlalu besar.')
      .optional(),
    isAvailable: z.boolean({ message: 'isAvailable harus boolean.' }).optional(),
    isHidden: z.boolean({ message: 'isHidden harus boolean.' }).optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.price !== undefined ||
      data.isAvailable !== undefined ||
      data.isHidden !== undefined,
    { message: 'Tidak ada perubahan yang dikirim.' },
  );

export const createMenuSchema = z.object({
  categoryId: z.coerce
    .number({ message: 'categoryId harus berupa angka.' })
    .int('categoryId harus bilangan bulat.')
    .positive('categoryId tidak valid.'),
  name: z
    .string({ message: 'Nama menu wajib diisi.' })
    .trim()
    .min(1, 'Nama menu tidak boleh kosong.')
    .max(120, 'Nama menu maksimal 120 karakter.'),
  price: z.coerce
    .number({ message: 'Harga menu harus berupa angka.' })
    .int('Harga menu harus bilangan bulat rupiah.')
    .min(0, 'Harga menu tidak boleh negatif.')
    .max(100_000_000, 'Harga menu terlalu besar.'),
  isAvailable: optionalBooleanField,
  isHidden: optionalBooleanField,
  toppingIds: optionalPositiveIntArrayField,
});

export const updateMenuSchema = z.object({
  categoryId: z.coerce
    .number({ message: 'categoryId harus berupa angka.' })
    .int('categoryId harus bilangan bulat.')
    .positive('categoryId tidak valid.')
    .optional(),
  name: z
    .string()
    .trim()
    .min(1, 'Nama menu tidak boleh kosong.')
    .max(120, 'Nama menu maksimal 120 karakter.')
    .optional(),
  price: z.coerce
    .number({ message: 'Harga menu harus berupa angka.' })
    .int('Harga menu harus bilangan bulat rupiah.')
    .min(0, 'Harga menu tidak boleh negatif.')
    .max(100_000_000, 'Harga menu terlalu besar.')
    .optional(),
  isAvailable: optionalBooleanField,
  isHidden: optionalBooleanField,
  removePhoto: optionalBooleanField,
  toppingIds: optionalPositiveIntArrayField,
});

export type CreateCategoryDto = z.infer<typeof createCategorySchema>;
export type UpdateCategoryDto = z.infer<typeof updateCategorySchema>;
export type CreateToppingDto = z.infer<typeof createToppingSchema>;
export type UpdateToppingDto = z.infer<typeof updateToppingSchema>;
export type CreateMenuDto = z.infer<typeof createMenuSchema>;
export type UpdateMenuDto = z.infer<typeof updateMenuSchema>;
