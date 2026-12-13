import type { CartItem, CustomerBill, CustomerOrder } from '../types/warung'

export function getCartItemUnitTotal(item: CartItem): number {
  const toppingsTotal = item.toppings.reduce((sum, t) => sum + t.price * t.qty, 0)
  return item.basePrice + toppingsTotal
}

export function getOrderSubtotal(order: CustomerOrder): number {
  if (order.status === 'rejected') return 0
  return order.items.reduce((sum, item) => {
    if (item.isCancelled) return sum
    const toppingSum = item.toppings.reduce((ts, t) => ts + t.priceSnapshot * t.qty, 0)
    return sum + (item.priceSnapshot + toppingSum) * item.qty
  }, 0)
}

export function getBillTotal(bill: CustomerBill): number {
  return bill.orders.reduce((sum, order) => {
    if (order.status === 'rejected') return sum
    return sum + getOrderSubtotal(order)
  }, 0)
}
