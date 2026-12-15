import { z } from 'zod';

export const orderToppingInputSchema = z.object({
  toppingId: z.number().int().positive('toppingId harus bilangan bulat positif.'),
  qty: z.number().int().min(1, 'Jumlah topping minimal 1.').max(20, 'Jumlah topping maksimal 20.'),
});

export const orderItemInputSchema = z
  .object({
    kind: z.enum(['menu', 'topping']),
    menuId: z.number().int().positive('menuId harus bilangan bulat positif.').optional(),
    toppingId: z.number().int().positive('toppingId harus bilangan bulat positif.').optional(),
    qty: z.number().int().min(1, 'Jumlah item minimal 1.').max(50, 'Jumlah item maksimal 50.'),
    note: z.string().trim().max(250, 'Catatan item maksimal 250 karakter.').optional().default(''),
    toppings: z.array(orderToppingInputSchema).max(20).optional().default([]),
  })
  .superRefine((item, ctx) => {
    if (item.kind === 'menu' && !item.menuId) {
      ctx.addIssue({
        code: 'custom',
        message: 'menuId wajib diisi untuk item menu.',
      });
    }
    if (item.kind === 'topping' && !item.toppingId) {
      ctx.addIssue({
        code: 'custom',
        message: 'toppingId wajib diisi untuk item topping.',
      });
    }
    if (item.kind === 'topping' && item.toppings.length > 0) {
      ctx.addIssue({
        code: 'custom',
        message: 'Item topping tidak boleh memiliki topping tambahan.',
      });
    }
  });

export const createPublicOrderSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(1, 'Nama pelanggan wajib diisi.')
    .max(100, 'Nama pelanggan maksimal 100 karakter.'),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, 'Idempotency key tidak valid.')
    .max(120, 'Idempotency key terlalu panjang.'),
  note: z.string().trim().max(300, 'Catatan pesanan maksimal 300 karakter.').optional(),
  items: z
    .array(orderItemInputSchema)
    .min(1, 'Pesanan minimal memiliki 1 item.')
    .max(50, 'Pesanan maksimal memiliki 50 baris item.'),
});

export type CreatePublicOrderDto = z.infer<typeof createPublicOrderSchema>;
export type OrderItemInputDto = z.infer<typeof orderItemInputSchema>;

export interface PublicBillToppingDto {
  id: number;
  nameSnapshot: string;
  priceSnapshot: number;
  qty: number;
  isCancelled: boolean;
  subtotal: number;
}

export interface PublicBillOrderItemDto {
  id: number;
  kind: 'menu' | 'topping';
  nameSnapshot: string;
  priceSnapshot: number;
  qty: number;
  note: string | null;
  isCancelled: boolean;
  subtotal: number;
  toppings: PublicBillToppingDto[];
}

export interface PublicBillOrderDto {
  id: number;
  orderNumber: number;
  status: 'pending' | 'accepted' | 'delivered' | 'rejected';
  note: string | null;
  createdAt: string;
  createdAtLabel: string;
  subtotal: number;
  items: PublicBillOrderItemDto[];
}

export interface PublicBillDto {
  publicId: string;
  tableId: number;
  tableNumber: number;
  customerName: string;
  status: 'open' | 'closed' | 'void';
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  orders: PublicBillOrderDto[];
}
