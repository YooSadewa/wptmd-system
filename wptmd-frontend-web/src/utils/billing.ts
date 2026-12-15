import type {
  CartItem,
  CustomerBill,
  CustomerOrder,
  OrderItemSummary,
} from '../types/warung'

export function getCartItemUnitTotal(item: CartItem): number {
  const toppingsTotal = item.toppings.reduce((sum, t) => sum + t.price * t.qty, 0)
  return item.basePrice + toppingsTotal
}

export function getOrderItemSubtotal(item: OrderItemSummary): number {
  if (item.subtotal !== undefined) return item.subtotal
  if (item.isCancelled) return 0
  const toppingSum = item.toppings.reduce((ts, t) => {
    if (t.isCancelled) return ts
    return ts + t.priceSnapshot * t.qty
  }, 0)
  return item.priceSnapshot * item.qty + toppingSum
}

export function getOrderSubtotal(order: CustomerOrder): number {
  if (order.subtotal !== undefined) return order.subtotal
  if (order.status === 'rejected') return 0
  return order.items.reduce((sum, item) => sum + getOrderItemSubtotal(item), 0)
}

export function getBillTotal(bill: CustomerBill): number {
  if (bill.totalAmount !== undefined) return bill.totalAmount
  // Aturan bisnis 5: Total tagihan = item tidak dibatalkan pada pesanan accepted & delivered
  return bill.orders.reduce((sum, order) => {
    if (order.status === 'accepted' || order.status === 'delivered') {
      return sum + getOrderSubtotal(order)
    }
    return sum
  }, 0)
}
