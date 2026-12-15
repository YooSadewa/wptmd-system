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

export interface OrderToppingSummary {
  id?: number
  nameSnapshot: string
  priceSnapshot: number
  qty: number
  isCancelled?: boolean
  subtotal?: number
}

export interface OrderItemSummary {
  id: number
  kind?: 'menu' | 'topping'
  nameSnapshot: string
  priceSnapshot: number
  qty: number
  note?: string | null
  toppings: OrderToppingSummary[]
  isCancelled: boolean
  subtotal?: number
}

export interface CustomerOrder {
  id: number
  orderNumber: number
  status: OrderStatus
  note?: string | null
  customerName?: string
  createdAt?: string
  createdAtLabel: string
  subtotal?: number
  items: OrderItemSummary[]
  rejectionReason?: string
}

export interface CustomerBill {
  publicId: string
  tableId?: number
  tableNumber: number
  customerName: string
  status: BillStatus
  totalAmount?: number
  paidAmount: number
  remainingAmount?: number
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

export interface PublicMenuResponse {
  table: TableRecord
  warung: WarungSettings
  hasActiveBill?: boolean
  categories: Array<{ id: number; name: string; sortOrder: number }>
  menus: Array<{
    id: number
    categoryId: number
    name: string
    price: number
    photoPath: string | null
    isAvailable: boolean
    allowedToppingIds: number[]
  }>
  toppings: Array<{
    id: number
    name: string
    price: number
    isAvailable: boolean
  }>
}

export interface PublicBillResponse {
  table: TableRecord
  warung: WarungSettings
  bill: CustomerBill
}

export interface CreatePublicOrderResponse {
  duplicated: boolean
  order: CustomerOrder
  bill: CustomerBill
}

export interface AdminUser {
  id: number
  name: string
  email: string
  role: 'admin' | 'seller'
}
