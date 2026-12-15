import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  INITIAL_CATEGORIES,
  INITIAL_CUSTOMER_BILL,
  INITIAL_MENUS,
  INITIAL_SETTINGS,
  INITIAL_TOPPINGS,
} from '../data/mockData'
import type {
  AdminUser,
  CartItem,
  Category,
  CustomerBill,
  CustomerOrder,
  MenuItem,
  TableRecord,
  Topping,
  WarungSettings,
} from '../types/warung'
import { ApiError, apiRequest } from '../utils/api'

interface ActionResult {
  ok: boolean
  error?: string
}

interface SettingsUpdatePayload {
  warungName?: string
  qrisMerchantName?: string
  qrisNmid?: string
  qrisFile?: File | null
  removeQrisImage?: boolean
  oldPin?: string
  newPin?: string
  confirmPin?: string
}

interface WarungStoreContextValue {
  categories: Category[]
  toppings: Topping[]
  menus: MenuItem[]
  tables: TableRecord[]
  tablesLoading: boolean
  tablesError: string | null
  settings: WarungSettings
  adminUser: AdminUser | null
  isAdminLoggedIn: boolean
  isAdminChecking: boolean
  loginAdmin: (email: string, password: string) => Promise<ActionResult>
  logoutAdmin: () => Promise<void>
  refreshAdminData: () => Promise<void>
  getTableByToken: (qrToken?: string) => TableRecord | undefined
  getCartForTable: (qrToken: string) => CartItem[]
  getCustomerName: (qrToken: string) => string
  setCustomerName: (qrToken: string, name: string) => void
  addToCart: (qrToken: string, item: Omit<CartItem, 'id'>) => void
  updateCartItemQty: (qrToken: string, cartItemId: string, nextQty: number) => void
  getBillForTable: (qrToken: string) => CustomerBill
  submitOrder: (qrToken: string) => CustomerOrder | null
  resetBillForNewOrder: (qrToken: string) => void
  addTable: (tableNumber: number) => Promise<ActionResult>
  toggleTableActive: (tableId: number, nextActive: boolean) => Promise<ActionResult>
  regenerateTableToken: (tableId: number) => Promise<ActionResult>
  deleteTable: (tableId: number) => Promise<ActionResult>
  updateSettings: (payload: SettingsUpdatePayload) => Promise<ActionResult>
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

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message
  if (err instanceof Error && err.message) return err.message
  return fallback
}

export function WarungStoreProvider({ children }: { children: React.ReactNode }) {
  const [categories] = useState<Category[]>(INITIAL_CATEGORIES)
  const [toppings] = useState<Topping[]>(INITIAL_TOPPINGS)
  const [menus] = useState<MenuItem[]>(INITIAL_MENUS)

  const [tables, setTables] = useState<TableRecord[]>([])
  const [tablesLoading, setTablesLoading] = useState(false)
  const [tablesError, setTablesError] = useState<string | null>(null)

  const [settings, setSettings] = useState<WarungSettings>(INITIAL_SETTINGS)
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null)
  const [isAdminChecking, setIsAdminChecking] = useState(true)

  const [cartsByToken, setCartsByToken] = useState<Record<string, CartItem[]>>({
    'MDW-M04-9X1Q': INITIAL_CART_MEJA4,
  })
  const [namesByToken, setNamesByToken] = useState<Record<string, string>>({
    'MDW-M04-9X1Q': 'Budi',
  })
  const [billsByToken, setBillsByToken] = useState<Record<string, CustomerBill>>({
    'MDW-M04-9X1Q': INITIAL_CUSTOMER_BILL,
  })

  const refreshAdminData = useCallback(async () => {
    setTablesLoading(true)
    setTablesError(null)
    try {
      const [tablesRes, settingsRes] = await Promise.all([
        apiRequest<{ tables: TableRecord[] }>('/admin/tables'),
        apiRequest<WarungSettings>('/admin/settings'),
      ])
      setTables(tablesRes.tables)
      setSettings(settingsRes)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAdminUser(null)
        setTables([])
      } else {
        setTablesError(extractErrorMessage(err, 'Gagal memuat data admin.'))
      }
    } finally {
      setTablesLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    const checkSession = async () => {
      try {
        const res = await apiRequest<{ user: AdminUser }>('/admin/me')
        if (!active) return
        setAdminUser(res.user)
        await refreshAdminData()
      } catch {
        if (!active) return
        setAdminUser(null)
      } finally {
        if (active) setIsAdminChecking(false)
      }
    }
    void checkSession()
    return () => {
      active = false
    }
  }, [refreshAdminData])

  const loginAdmin = useCallback(
    async (email: string, password: string): Promise<ActionResult> => {
      try {
        const res = await apiRequest<{ user: AdminUser }>('/admin/login', {
          method: 'POST',
          body: { email, password },
        })
        setAdminUser(res.user)
        await refreshAdminData()
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: extractErrorMessage(err, 'Gagal masuk ke sistem.'),
        }
      }
    },
    [refreshAdminData],
  )

  const logoutAdmin = useCallback(async () => {
    try {
      await apiRequest<{ ok: boolean }>('/admin/logout', { method: 'POST' })
    } finally {
      setAdminUser(null)
      setTables([])
    }
  }, [])

  const addTable = useCallback(async (tableNumber: number): Promise<ActionResult> => {
    if (!Number.isInteger(tableNumber) || tableNumber <= 0) {
      return { ok: false, error: 'Nomor meja harus berupa angka positif.' }
    }
    try {
      const res = await apiRequest<{ table: TableRecord }>('/admin/tables', {
        method: 'POST',
        body: { number: tableNumber },
      })
      setTables((prev) => [...prev, res.table].sort((a, b) => a.number - b.number))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: extractErrorMessage(err, 'Gagal menambahkan meja.') }
    }
  }, [])

  const toggleTableActive = useCallback(
    async (tableId: number, nextActive: boolean): Promise<ActionResult> => {
      try {
        const res = await apiRequest<{ table: TableRecord }>(`/admin/tables/${tableId}`, {
          method: 'PATCH',
          body: { isActive: nextActive },
        })
        setTables((prev) => prev.map((t) => (t.id === tableId ? res.table : t)))
        return { ok: true }
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Gagal mengubah status meja.') }
      }
    },
    [],
  )

  const regenerateTableToken = useCallback(async (tableId: number): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ table: TableRecord }>(`/admin/tables/${tableId}`, {
        method: 'PATCH',
        body: { regenerateToken: true },
      })
      setTables((prev) => prev.map((t) => (t.id === tableId ? res.table : t)))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: extractErrorMessage(err, 'Gagal membuat ulang token QR.') }
    }
  }, [])

  const deleteTable = useCallback(async (tableId: number): Promise<ActionResult> => {
    try {
      await apiRequest<{ ok: boolean }>(`/admin/tables/${tableId}`, {
        method: 'DELETE',
      })
      setTables((prev) => prev.filter((t) => t.id !== tableId))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: extractErrorMessage(err, 'Gagal menghapus meja.') }
    }
  }, [])

  const updateSettings = useCallback(
    async (payload: SettingsUpdatePayload): Promise<ActionResult> => {
      try {
        let body: unknown
        if (payload.qrisFile) {
          const formData = new FormData()
          formData.append('qrisImage', payload.qrisFile)
          if (payload.warungName !== undefined) formData.append('warungName', payload.warungName)
          if (payload.qrisMerchantName !== undefined) {
            formData.append('qrisMerchantName', payload.qrisMerchantName)
          }
          if (payload.qrisNmid !== undefined) formData.append('qrisNmid', payload.qrisNmid)
          body = formData
        } else {
          body = {
            warungName: payload.warungName,
            qrisMerchantName: payload.qrisMerchantName,
            qrisNmid: payload.qrisNmid,
            removeQrisImage: payload.removeQrisImage,
            oldPin: payload.oldPin,
            newPin: payload.newPin,
            confirmPin: payload.confirmPin,
          }
        }

        const updated = await apiRequest<WarungSettings>('/admin/settings', {
          method: 'PUT',
          body,
        })
        setSettings(updated)
        return { ok: true }
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Gagal menyimpan pengaturan.') }
      }
    },
    [],
  )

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

    return {
      categories,
      toppings,
      menus,
      tables,
      tablesLoading,
      tablesError,
      settings,
      adminUser,
      isAdminLoggedIn: Boolean(adminUser),
      isAdminChecking,
      loginAdmin,
      logoutAdmin,
      refreshAdminData,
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
      deleteTable,
      updateSettings,
    }
  }, [
    categories,
    toppings,
    menus,
    tables,
    tablesLoading,
    tablesError,
    settings,
    adminUser,
    isAdminChecking,
    loginAdmin,
    logoutAdmin,
    refreshAdminData,
    cartsByToken,
    namesByToken,
    billsByToken,
    addTable,
    toggleTableActive,
    regenerateTableToken,
    deleteTable,
    updateSettings,
  ])

  return <WarungStoreContext.Provider value={value}>{children}</WarungStoreContext.Provider>
}

export function useWarungStore() {
  const ctx = useContext(WarungStoreContext)
  if (!ctx) throw new Error('useWarungStore must be used inside WarungStoreProvider')
  return ctx
}
