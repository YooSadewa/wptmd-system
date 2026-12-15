import type {
  Category,
  CustomerBill,
  MenuItem,
  TableRecord,
  Topping,
  WarungSettings,
} from '../types/warung'

export const INITIAL_CATEGORIES: Category[] = [
  { id: 1, name: 'Makanan', slug: 'makanan', sortOrder: 1, isHidden: false },
  { id: 2, name: 'Minuman', slug: 'minuman', sortOrder: 2, isHidden: false },
  { id: 3, name: 'Topping', slug: 'topping', sortOrder: 3, isHidden: false },
]

export const INITIAL_TOPPINGS: Topping[] = [
  {
    id: 101,
    name: 'Telur',
    description: 'Tambahan telur ayam utuh',
    price: 4000,
    isAvailable: true,
    isHidden: false,
  },
  {
    id: 102,
    name: 'Kerupuk',
    description: 'Kerupuk kemplang renyah',
    price: 2000,
    isAvailable: true,
    isHidden: false,
  },
]

export const INITIAL_MENUS: MenuItem[] = [
  {
    id: 1,
    categoryId: 1,
    categorySlug: 'makanan',
    name: 'Pempek Kapal Selam',
    description: 'Isi telur utuh, cuko kental, timun segar',
    price: 15000,
    photoUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrCvKLPAQ50dX6Zk05sCVGeYw9PB0Ua-UPw4RZRl0wffMcYZYmntpiLVChIgbc4eG1oglsE8jfXO0hwvD4BCwpD14IXkntdHO396y7f07XlDlZFRMzTMB_CYVhfIEyS73hwqFrxWiFRu1hvqnZS7QM2eGybBPlOYtrzINdxSv4PYPOgZ_eslN4h3yXMPhlflU2186vHVxLB7Ftb9J0VTbBRIdB55OvrZ9deg317u8Z2EbPC1VMtld5IgocaTaA',
    isAvailable: true,
    isHidden: false,
    allowedToppingIds: [101, 102],
  },
  {
    id: 2,
    categoryId: 1,
    categorySlug: 'makanan',
    name: 'Tekwan Palembang',
    description: 'Kaldu udang hangat, jamur kuping, soun',
    price: 12000,
    photoUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrAlzsmbVV_nPM4HDu7SzZdMvw25XkA_MX5ElhhX4y2tKsK22Zd-Io5dB8bdesbsOWMe6f1QZOAmCYYZT0Sz3k_BmJPylIn3u3YlWRlqj6lZZFlu-M6rHPU8FvySVvAG-ADLWS0VZzOOlREjpD4I7ITHulJx16P-tQylxWdb-korzhY_WVf_euYFMakosXS5GPMsl4QjmThZTc10MGvgMhc5U2W0WCb9yg9dJY2wnYSr9VujW2rgLZlJ5dY',
    isAvailable: true,
    isHidden: false,
    allowedToppingIds: [101, 102],
  },
  {
    id: 3,
    categoryId: 1,
    categorySlug: 'makanan',
    name: 'Pempek Lenjer & Adaan',
    description: 'Ikan tenggiri asli, digoreng renyah',
    price: 14000,
    photoUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrAsEw1RLk6vB9gnTus52_pDT9USKVYEDoycMnOthJfti6JyWf6cOsOkqhv0b54qfQdaeve412B306N1xyHFjlh5cOwYkhJ5QYwBS7kF2nHF3BvPzxQ13GBER9M2hqrO1eZM60o3MeGW29DGwSQFakVXj4ad7olKcuhimf2daij0bT2VuG2ijaCc1YXgurPPCrdO-6aNiInrbdO3U3dbMHQNDu6n4F9PbD1vp-Z5FwV_JgdYY7V6kg',
    isAvailable: true,
    isHidden: false,
    allowedToppingIds: [101, 102],
  },
  {
    id: 4,
    categoryId: 1,
    categorySlug: 'makanan',
    name: 'Pempek Kulit Crispy',
    description: 'Kulit ikan tenggiri gurih renyah',
    price: 14000,
    photoUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrAsEw1RLk6vB9gnTus52_pDT9USKVYEDoycMnOthJfti6JyWf6cOsOkqhv0b54qfQdaeve412B306N1xyHFjlh5cOwYkhJ5QYwBS7kF2nHF3BvPzxQ13GBER9M2hqrO1eZM60o3MeGW29DGwSQFakVXj4ad7olKcuhimf2daij0bT2VuG2ijaCc1YXgurPPCrdO-6aNiInrbdO3U3dbMHQNDu6n4F9PbD1vp-Z5FwV_JgdYY7V6kg',
    isAvailable: false,
    isHidden: false,
    allowedToppingIds: [101, 102],
  },
  {
    id: 5,
    categoryId: 2,
    categorySlug: 'minuman',
    name: 'Es Kacang Merah',
    description: 'Kacang merah empuk, gula aren, es serut',
    price: 12000,
    photoUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrAPij1nPOuwMXBmwH-xfGhEfQGtGoOe3CnUGF5DvJ8MY8Gc6SAaUHblkDoaf3I4jv1N_pzUaaKqkHQCgLIboYuU0II4NydJ08osRLnRz1wm5RPMp9lt3tUsywvxchEfwSRg-FBg4IHRmU7UYMkKsu_FKl1s7t8OCCbYbVZnuPZmh1WTlfUvN9PH1hAaC5kYlX7GQVw12oRMxKG5BR2cMCkoNZ_skED7uSWmX9HzX3RvrB3KA9xcgtebhQ',
    isAvailable: true,
    isHidden: false,
    allowedToppingIds: [],
  },
  {
    id: 6,
    categoryId: 2,
    categorySlug: 'minuman',
    name: 'Es Jeruk Peras',
    description: 'Jeruk peras segar dengan es batu',
    price: 8000,
    photoUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrAE8jiGBMO_CE60Gdlz4DMFR9LTL-KZqpfJjaDomqk3LV1n_tEQcjAGIEgPN27UBPp2tUK0x216nyFFZpuqXe_jNg0v4llRg6oRb-WxsW-kxXfOLi4Z8PKOvIadBvLyvPLEGVzxfyb18tH6Te-ULk6iz-s-Vj_05kraNhIvLFdeWidOubPSkEJ6xoJvta2egFWuMTYAnmWBj9wTgjgsGgwt2Nx8Kd8-NIUoEm_faehPpPg',
    isAvailable: true,
    isHidden: false,
    allowedToppingIds: [],
  },
]

export const INITIAL_TABLES: TableRecord[] = [
  { id: 1, number: 1, qrToken: 'MDW-M01-8K2P', isActive: true },
  { id: 2, number: 2, qrToken: 'MDW-M02-4R9L', isActive: true },
  { id: 3, number: 3, qrToken: 'MDW-M03-7N5W', isActive: false },
  { id: 4, number: 4, qrToken: 'MDW-M04-9X1Q', isActive: true },
  { id: 5, number: 5, qrToken: 'MDW-M05-2P8K', isActive: true },
  { id: 6, number: 6, qrToken: 'MDW-M06-5T3M', isActive: true },
]

export const INITIAL_SETTINGS: WarungSettings = {
  warungName: 'Warung Pempek dan Tekwan Mak Dewa',
  qrisMerchantName: 'QRIS Mak Dewa',
  qrisNmid: 'ID1020304050',
  qrisImageUrl: null,
  hasSellerPin: true,
}

export const INITIAL_CUSTOMER_BILL: CustomerBill = {
  publicId: 'bill-meja4-001',
  tableNumber: 4,
  customerName: 'Budi',
  status: 'open',
  paidAmount: 12000,
  orders: [
    {
      id: 1,
      orderNumber: 1,
      status: 'accepted',
      customerName: 'Budi',
      createdAtLabel: '12:15',
      items: [
        {
          id: 11,
          nameSnapshot: 'Pempek Kapal Selam',
          priceSnapshot: 15000,
          qty: 1,
          note: 'Tidak pedas, cuko dipisah',
          toppings: [{ nameSnapshot: 'Telur', priceSnapshot: 4000, qty: 1 }],
          isCancelled: false,
        },
        {
          id: 12,
          nameSnapshot: 'Tekwan Palembang',
          priceSnapshot: 12000,
          qty: 1,
          note: 'Banyakin bawang goreng',
          toppings: [{ nameSnapshot: 'Kerupuk', priceSnapshot: 2000, qty: 1 }],
          isCancelled: false,
        },
      ],
    },
    {
      id: 2,
      orderNumber: 2,
      status: 'delivered',
      customerName: 'Budi',
      createdAtLabel: '12:28',
      items: [
        {
          id: 21,
          nameSnapshot: 'Es Kacang Merah',
          priceSnapshot: 12000,
          qty: 1,
          toppings: [],
          isCancelled: false,
        },
      ],
    },
  ],
}
