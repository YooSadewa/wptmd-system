export type OrderStatus = 'pending' | 'accepted' | 'delivered' | 'rejected'
export type BillStatus = 'open' | 'closed' | 'void'

export interface Category {
  id: number
  name: string
  slug: string
  sortOrder: number
  isHidden: boolean
}

export interface Topping {
  id: number
  name: string
  description: string
  price: number
  isAvailable: boolean
  isHidden: boolean
}

export interface MenuItem {
  id: number
  categoryId: number
  categorySlug: string
  name: string
  description: string
  price: number
  photoUrl?: string
  isAvailable: boolean
  isHidden: boolean
  allowedToppingIds: number[]
}

export interface CartItemTopping {
  toppingId: number
  name: string
  price: number
  qty: number
}

export interface CartItem {
  id: string
  kind: 'menu' | 'topping'
  menuId?: number
  toppingId?: number
  name: string
  photoUrl?: string
  basePrice: number
  qty: number
  note: string
  toppings: CartItemTopping[]
}

export interface OrderItemSummary {
  id: number
  nameSnapshot: string
  priceSnapshot: number
  qty: number
  note?: string
  toppings: Array<{ nameSnapshot: string; priceSnapshot: number; qty: number }>
  isCancelled: boolean
}

export interface CustomerOrder {
  id: number
  orderNumber: number
  status: OrderStatus
  customerName: string
  createdAtLabel: string
  items: OrderItemSummary[]
  rejectionReason?: string
}

export interface CustomerBill {
  publicId: string
  tableNumber: number
  customerName: string
  status: BillStatus
  paidAmount: number
  orders: CustomerOrder[]
}

export interface TableRecord {
  id: number
  number: number
  qrToken: string
  isActive: boolean
  billCount?: number
}

export interface WarungSettings {
  warungName: string
  qrisMerchantName: string
  qrisNmid: string
  qrisImageUrl?: string | null
  hasSellerPin?: boolean
}

export interface AdminUser {
  id: number
  name: string
  email: string
  role: 'admin' | 'seller'
}
