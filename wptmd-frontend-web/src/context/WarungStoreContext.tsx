import React, { createContext, useContext, useMemo, useState } from 'react'
import {
  INITIAL_CATEGORIES,
  INITIAL_CUSTOMER_BILL,
  INITIAL_MENUS,
  INITIAL_SETTINGS,
  INITIAL_TABLES,
  INITIAL_TOPPINGS,
} from '../data/mockData'
import type {
  CartItem,
  Category,
  CustomerBill,
  CustomerOrder,
  MenuItem,
  TableRecord,
  Topping,
  WarungSettings,
} from '../types/warung'
import { generateRandomQrToken } from '../utils/format'

interface WarungStoreContextValue {
  categories: Category[]
  toppings: Topping[]
  menus: MenuItem[]
  tables: TableRecord[]
  settings: WarungSettings
  isAdminLoggedIn: boolean
  loginAdmin: () => void
  logoutAdmin: () => void
  getTableByToken: (qrToken?: string) => TableRecord | undefined
  getCartForTable: (qrToken: string) => CartItem[]
  getCustomerName: (qrToken: string) => string
  setCustomerName: (qrToken: string, name: string) => void
  addToCart: (qrToken: string, item: Omit<CartItem, 'id'>) => void
  updateCartItemQty: (qrToken: string, cartItemId: string, nextQty: number) => void
  getBillForTable: (qrToken: string) => CustomerBill
  submitOrder: (qrToken: string) => CustomerOrder | null
  resetBillForNewOrder: (qrToken: string) => void
  addTable: (tableNumber: number) => { ok: boolean; error?: string }
  toggleTableActive: (tableId: number) => void
  regenerateTableToken: (tableId: number) => void
  updateSettings: (next: Partial<WarungSettings>) => void
}

const WarungStoreContext = createContext<WarungStoreContextValue | null>(null)

const INITIAL_CART_MEJA4: CartItem[] = [
  {
    id: 'item-1',
    kind: 'menu',
    menuId: 1,
    name: 'Pempek Kapal Selam',
    photoUrl: INITIAL_MENUS[0].photoUrl,
    basePrice: 15000,
    qty: 1,
    note: 'Tidak pedas, cuko dipisah',
    toppings: [{ toppingId: 101, name: 'Telur', price: 4000, qty: 1 }],
  },
  {
    id: 'item-2',
    kind: 'menu',
    menuId: 2,
    name: 'Tekwan Palembang',
    photoUrl: INITIAL_MENUS[1].photoUrl,
    basePrice: 12000,
    qty: 1,
    note: 'Banyakin bawang goreng',
    toppings: [{ toppingId: 102, name: 'Kerupuk', price: 2000, qty: 1 }],
  },
]

export function WarungStoreProvider({ children }: { children: React.ReactNode }) {
  const [categories] = useState<Category[]>(INITIAL_CATEGORIES)
  const [toppings] = useState<Topping[]>(INITIAL_TOPPINGS)
  const [menus] = useState<MenuItem[]>(INITIAL_MENUS)
  const [tables, setTables] = useState<TableRecord[]>(INITIAL_TABLES)
  const [settings, setSettings] = useState<WarungSettings>(INITIAL_SETTINGS)
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false)

  const [cartsByToken, setCartsByToken] = useState<Record<string, CartItem[]>>({
    'MDW-M04-9X1Q': INITIAL_CART_MEJA4,
  })
  const [namesByToken, setNamesByToken] = useState<Record<string, string>>({
    'MDW-M04-9X1Q': 'Budi',
  })
  const [billsByToken, setBillsByToken] = useState<Record<string, CustomerBill>>({
    'MDW-M04-9X1Q': INITIAL_CUSTOMER_BILL,
  })

  const value = useMemo<WarungStoreContextValue>(() => {
    const getTableByToken = (qrToken?: string) => {
      if (!qrToken) return undefined
      return tables.find((t) => t.qrToken === qrToken)
    }

    const getCartForTable = (qrToken: string) => cartsByToken[qrToken] ?? []
    const getCustomerName = (qrToken: string) => namesByToken[qrToken] ?? ''

    const setCustomerName = (qrToken: string, name: string) => {
      setNamesByToken((prev) => ({ ...prev, [qrToken]: name }))
    }

    const addToCart = (qrToken: string, item: Omit<CartItem, 'id'>) => {
      const id = `cart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setCartsByToken((prev) => ({
        ...prev,
        [qrToken]: [...(prev[qrToken] ?? []), { ...item, id }],
      }))
    }

    const updateCartItemQty = (qrToken: string, cartItemId: string, nextQty: number) => {
      setCartsByToken((prev) => {
        const list = prev[qrToken] ?? []
        const updated =
          nextQty <= 0
            ? list.filter((i) => i.id !== cartItemId)
            : list.map((i) => (i.id === cartItemId ? { ...i, qty: nextQty } : i))
        return { ...prev, [qrToken]: updated }
      })
    }

    const getBillForTable = (qrToken: string): CustomerBill => {
      const existing = billsByToken[qrToken]
      if (existing) return existing
      const table = getTableByToken(qrToken)
      return {
        publicId: `bill-${qrToken}`,
        tableNumber: table?.number ?? 4,
        customerName: namesByToken[qrToken] || 'Pelanggan',
        status: 'open',
        paidAmount: 0,
        orders: [],
      }
    }

    const submitOrder = (qrToken: string): CustomerOrder | null => {
      const cart = cartsByToken[qrToken] ?? []
      const customerName = (namesByToken[qrToken] ?? '').trim()
      if (cart.length === 0 || !customerName) return null

      const currentBill = getBillForTable(qrToken)
      const nextOrderNumber = currentBill.orders.length + 1
      const now = new Date()
      const hh = String(now.getHours()).padStart(2, '0')
      const mm = String(now.getMinutes()).padStart(2, '0')

      const newOrder: CustomerOrder = {
        id: Date.now(),
        orderNumber: nextOrderNumber,
        status: 'pending',
        customerName,
        createdAtLabel: `${hh}:${mm}`,
        items: cart.map((c, idx) => ({
          id: Date.now() + idx,
          nameSnapshot: c.name,
          priceSnapshot: c.basePrice,
          qty: c.qty,
          note: c.note || undefined,
          toppings: c.toppings
            .filter((t) => t.qty > 0)
            .map((t) => ({
              nameSnapshot: t.name,
              priceSnapshot: t.price,
              qty: t.qty,
            })),
          isCancelled: false,
        })),
      }

      const nextBill: CustomerBill = {
        ...currentBill,
        customerName,
        status: 'open',
        orders: [...currentBill.orders, newOrder],
      }

      setBillsByToken((prev) => ({ ...prev, [qrToken]: nextBill }))
      setCartsByToken((prev) => ({ ...prev, [qrToken]: [] }))
      return newOrder
    }

    const resetBillForNewOrder = (qrToken: string) => {
      setBillsByToken((prev) => ({
        ...prev,
        [qrToken]: {
          publicId: `bill-${qrToken}-${Date.now()}`,
          tableNumber: getTableByToken(qrToken)?.number ?? 4,
          customerName: namesByToken[qrToken] || 'Pelanggan',
          status: 'open',
          paidAmount: 0,
          orders: [],
        },
      }))
    }

    const addTable = (tableNumber: number) => {
      if (!Number.isInteger(tableNumber) || tableNumber <= 0) {
        return { ok: false, error: 'Nomor meja harus berupa angka positif.' }
      }
      if (tables.some((t) => t.number === tableNumber)) {
        return { ok: false, error: `Meja ${tableNumber} sudah ada.` }
      }
      const next: TableRecord = {
        id: Date.now(),
        number: tableNumber,
        qrToken: generateRandomQrToken(tableNumber),
        isActive: true,
      }
      setTables((prev) => [...prev, next].sort((a, b) => a.number - b.number))
      return { ok: true }
    }

    const toggleTableActive = (tableId: number) => {
      setTables((prev) =>
        prev.map((t) => (t.id === tableId ? { ...t, isActive: !t.isActive } : t)),
      )
    }

    const regenerateTableToken = (tableId: number) => {
      setTables((prev) =>
        prev.map((t) =>
          t.id === tableId ? { ...t, qrToken: generateRandomQrToken(t.number) } : t,
        ),
      )
    }

    const updateSettings = (next: Partial<WarungSettings>) => {
      setSettings((prev) => ({ ...prev, ...next }))
    }

    return {
      categories,
      toppings,
      menus,
      tables,
      settings,
      isAdminLoggedIn,
      loginAdmin: () => setIsAdminLoggedIn(true),
      logoutAdmin: () => setIsAdminLoggedIn(false),
      getTableByToken,
      getCartForTable,
      getCustomerName,
      setCustomerName,
      addToCart,
      updateCartItemQty,
      getBillForTable,
      submitOrder,
      resetBillForNewOrder,
      addTable,
      toggleTableActive,
      regenerateTableToken,
      updateSettings,
    }
  }, [
    categories,
    toppings,
    menus,
    tables,
    settings,
    isAdminLoggedIn,
    cartsByToken,
    namesByToken,
    billsByToken,
  ])

  return <WarungStoreContext.Provider value={value}>{children}</WarungStoreContext.Provider>
}

export function useWarungStore() {
  const ctx = useContext(WarungStoreContext)
  if (!ctx) throw new Error('useWarungStore must be used inside WarungStoreProvider')
  return ctx
}
