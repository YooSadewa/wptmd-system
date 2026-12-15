import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { INITIAL_SETTINGS } from '../data/mockData'
import type {
  AdminUser,
  CartItem,
  CreatePublicOrderResponse,
  CustomerBill,
  TableRecord,
  WarungSettings,
} from '../types/warung'
import { ApiError, apiRequest } from '../utils/api'

interface ActionResult {
  ok: boolean
  error?: string
}

interface SubmitOrderResult extends ActionResult {
  status?: number
  bill?: CustomerBill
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
  submitCustomerOrder: (qrToken: string) => Promise<SubmitOrderResult>
  addTable: (tableNumber: number) => Promise<ActionResult>
  toggleTableActive: (tableId: number, nextActive: boolean) => Promise<ActionResult>
  regenerateTableToken: (tableId: number) => Promise<ActionResult>
  deleteTable: (tableId: number) => Promise<ActionResult>
  updateSettings: (payload: SettingsUpdatePayload) => Promise<ActionResult>
}

const WarungStoreContext = createContext<WarungStoreContextValue | null>(null)

const CART_STORAGE_PREFIX = 'wptmd_cart_'
const NAME_STORAGE_PREFIX = 'wptmd_name_'

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message
  if (err instanceof Error && err.message) return err.message
  return fallback
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

function readStoredCart(qrToken: string): CartItem[] {
  try {
    const raw = sessionStorage.getItem(`${CART_STORAGE_PREFIX}${qrToken}`)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? (parsed as CartItem[]) : []
  } catch {
    return []
  }
}

function writeStoredCart(qrToken: string, items: CartItem[]): void {
  try {
    if (items.length === 0) {
      sessionStorage.removeItem(`${CART_STORAGE_PREFIX}${qrToken}`)
    } else {
      sessionStorage.setItem(`${CART_STORAGE_PREFIX}${qrToken}`, JSON.stringify(items))
    }
  } catch {
    // Ignore storage errors (e.g., private browsing quota)
  }
}

function readStoredName(qrToken: string): string {
  try {
    return sessionStorage.getItem(`${NAME_STORAGE_PREFIX}${qrToken}`) ?? ''
  } catch {
    return ''
  }
}

function writeStoredName(qrToken: string, name: string): void {
  try {
    sessionStorage.setItem(`${NAME_STORAGE_PREFIX}${qrToken}`, name)
  } catch {
    // Ignore storage errors
  }
}

export function WarungStoreProvider({ children }: { children: React.ReactNode }) {
  const [tables, setTables] = useState<TableRecord[]>([])
  const [tablesLoading, setTablesLoading] = useState(false)
  const [tablesError, setTablesError] = useState<string | null>(null)

  const [settings, setSettings] = useState<WarungSettings>(INITIAL_SETTINGS)
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null)
  const [isAdminChecking, setIsAdminChecking] = useState(true)

  const [cartsByToken, setCartsByToken] = useState<Record<string, CartItem[]>>({})
  const [namesByToken, setNamesByToken] = useState<Record<string, string>>({})
  const [idempotencyKeysByToken, setIdempotencyKeysByToken] = useState<Record<string, string>>({})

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

  const getCartForTable = useCallback(
    (qrToken: string) => cartsByToken[qrToken] ?? readStoredCart(qrToken),
    [cartsByToken],
  )

  const getCustomerName = useCallback(
    (qrToken: string) => namesByToken[qrToken] ?? readStoredName(qrToken),
    [namesByToken],
  )

  const setCustomerName = useCallback((qrToken: string, name: string) => {
    writeStoredName(qrToken, name)
    setNamesByToken((prev) => ({ ...prev, [qrToken]: name }))
  }, [])

  const addToCart = useCallback((qrToken: string, item: Omit<CartItem, 'id'>) => {
    const id = `cart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setCartsByToken((prev) => {
      const current = prev[qrToken] ?? readStoredCart(qrToken)
      const next = [...current, { ...item, id }]
      writeStoredCart(qrToken, next)
      return { ...prev, [qrToken]: next }
    })
    setIdempotencyKeysByToken((prev) => ({
      ...prev,
      [qrToken]: generateIdempotencyKey(),
    }))
  }, [])

  const updateCartItemQty = useCallback((qrToken: string, cartItemId: string, nextQty: number) => {
    setCartsByToken((prev) => {
      const list = prev[qrToken] ?? readStoredCart(qrToken)
      const updated =
        nextQty <= 0
          ? list.filter((i) => i.id !== cartItemId)
          : list.map((i) => (i.id === cartItemId ? { ...i, qty: nextQty } : i))
      writeStoredCart(qrToken, updated)
      return { ...prev, [qrToken]: updated }
    })
    setIdempotencyKeysByToken((prev) => ({
      ...prev,
      [qrToken]: generateIdempotencyKey(),
    }))
  }, [])

  const submitCustomerOrder = useCallback(
    async (qrToken: string): Promise<SubmitOrderResult> => {
      const cart = cartsByToken[qrToken] ?? readStoredCart(qrToken)
      const customerName = (namesByToken[qrToken] ?? readStoredName(qrToken)).trim()

      if (cart.length === 0) {
        return { ok: false, error: 'Keranjang masih kosong.' }
      }
      if (!customerName) {
        return { ok: false, error: 'Mohon isi nama kamu dulu sebelum mengirim pesanan.' }
      }

      let idempotencyKey = idempotencyKeysByToken[qrToken]
      if (!idempotencyKey) {
        idempotencyKey = generateIdempotencyKey()
        setIdempotencyKeysByToken((prev) => ({ ...prev, [qrToken]: idempotencyKey }))
      }

      const items = cart.map((c) =>
        c.kind === 'menu'
          ? {
              kind: 'menu' as const,
              menuId: c.menuId,
              qty: c.qty,
              note: c.note,
              toppings: c.toppings
                .filter((t) => t.qty > 0)
                .map((t) => ({ toppingId: t.toppingId, qty: t.qty })),
            }
          : {
              kind: 'topping' as const,
              toppingId: c.toppingId,
              qty: c.qty,
              note: c.note,
            },
      )

      try {
        const res = await apiRequest<CreatePublicOrderResponse>(
          `/public/m/${encodeURIComponent(qrToken)}/orders`,
          {
            method: 'POST',
            body: {
              customerName,
              idempotencyKey,
              items,
            },
          },
        )
        writeStoredCart(qrToken, [])
        setCartsByToken((prev) => ({ ...prev, [qrToken]: [] }))
        setIdempotencyKeysByToken((prev) => ({
          ...prev,
          [qrToken]: generateIdempotencyKey(),
        }))
        return { ok: true, bill: res.bill }
      } catch (err) {
        if (err instanceof ApiError) {
          return { ok: false, error: err.message, status: err.status }
        }
        return {
          ok: false,
          error: 'Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.',
        }
      }
    },
    [cartsByToken, idempotencyKeysByToken, namesByToken],
  )

  const value = useMemo<WarungStoreContextValue>(() => {
    const getTableByToken = (qrToken?: string) => {
      if (!qrToken) return undefined
      return tables.find((t) => t.qrToken === qrToken)
    }

    return {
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
      submitCustomerOrder,
      addTable,
      toggleTableActive,
      regenerateTableToken,
      deleteTable,
      updateSettings,
    }
  }, [
    tables,
    tablesLoading,
    tablesError,
    settings,
    adminUser,
    isAdminChecking,
    loginAdmin,
    logoutAdmin,
    refreshAdminData,
    getCartForTable,
    getCustomerName,
    setCustomerName,
    addToCart,
    updateCartItemQty,
    submitCustomerOrder,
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
