import { QRCodeCanvas } from 'qrcode.react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CustomerHeader } from '../../components/CustomerHeader'
import { useWarungStore } from '../../context/WarungStoreContext'
import type {
  CustomerBill,
  PublicBillResponse,
  PublicMenuResponse,
  TableRecord,
  WarungSettings,
} from '../../types/warung'
import { ApiError, apiRequest, resolveApiUrl } from '../../utils/api'
import {
  getBillTotal,
  getOrderItemSubtotal,
  getOrderSubtotal,
} from '../../utils/billing'
import { formatRupiah } from '../../utils/format'

type BillViewTab = 'status' | 'bill'
const POLL_INTERVAL_MS = 7000

interface BillLoadState {
  token: string
  bill: CustomerBill | null
  table: TableRecord | null
  warung: WarungSettings | null
  tableInvalid: boolean
  networkError: boolean
}

async function resolveBillLoadState(qrToken: string): Promise<BillLoadState> {
  try {
    const res = await apiRequest<PublicBillResponse>(
      `/public/m/${encodeURIComponent(qrToken)}/bill`,
    )
    return {
      token: qrToken,
      bill: res.bill,
      table: res.table,
      warung: res.warung,
      tableInvalid: false,
      networkError: false,
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      try {
        const menuRes = await apiRequest<PublicMenuResponse>(
          `/public/m/${encodeURIComponent(qrToken)}`,
        )
        return {
          token: qrToken,
          bill: null,
          table: menuRes.table,
          warung: menuRes.warung,
          tableInvalid: false,
          networkError: false,
        }
      } catch (menuErr) {
        const isTableNotFound = menuErr instanceof ApiError && menuErr.status === 404
        return {
          token: qrToken,
          bill: null,
          table: null,
          warung: null,
          tableInvalid: isTableNotFound,
          networkError: !isTableNotFound,
        }
      }
    }
    return {
      token: qrToken,
      bill: null,
      table: null,
      warung: null,
      tableInvalid: false,
      networkError: true,
    }
  }
}

export function CustomerBillPage() {
  const { qrToken = 'MDW-M04-9X1Q' } = useParams()
  const navigate = useNavigate()
  const qrisCanvasWrapRef = useRef<HTMLDivElement>(null)
  const { settings: fallbackSettings } = useWarungStore()

  const [activeTab, setActiveTab] = useState<BillViewTab>('status')
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  )

  const [billState, setBillState] = useState<BillLoadState | null>(null)

  const fetchBill = useCallback(async () => {
    const next = await resolveBillLoadState(qrToken)
    setBillState((prev) =>
      next.networkError
        ? {
            ...next,
            bill: prev?.token === qrToken ? prev.bill : null,
            table: prev?.token === qrToken ? prev.table : null,
            warung: prev?.token === qrToken ? prev.warung : null,
          }
        : next,
    )
  }, [qrToken])

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false)
      void fetchBill()
    }
    const handleOffline = () => setIsOffline(true)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [fetchBill])

  useEffect(() => {
    let active = true
    void resolveBillLoadState(qrToken).then((next) => {
      if (!active) return
      setBillState((prev) =>
        next.networkError
          ? {
              ...next,
              bill: prev?.token === qrToken ? prev.bill : null,
              table: prev?.token === qrToken ? prev.table : null,
              warung: prev?.token === qrToken ? prev.warung : null,
            }
          : next,
      )
    })
    return () => {
      active = false
    }
  }, [qrToken])

  const currentData = billState?.token === qrToken ? billState : null
  const billStatus = currentData?.bill?.status

  useEffect(() => {
    if (isOffline || billStatus !== 'open') return
    const timer = window.setInterval(() => {
      void fetchBill()
    }, POLL_INTERVAL_MS)
    return () => {
      window.clearInterval(timer)
    }
  }, [fetchBill, isOffline, billStatus])

  const isLoading = currentData === null
  const table = currentData?.table ?? null
  const warung = currentData?.warung ?? fallbackSettings
  const bill = currentData?.bill ?? null
  const tableInvalid = currentData?.tableInvalid ?? false
  const hasNetworkError = currentData?.networkError ?? false

  const handleSaveQris = () => {
    if (warung.qrisImageUrl) {
      const link = document.createElement('a')
      link.href = resolveApiUrl(warung.qrisImageUrl)
      link.download = 'QRIS-Warung-Mak-Dewa.png'
      link.click()
      return
    }
    const canvas = qrisCanvasWrapRef.current?.querySelector('canvas')
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `QRIS-Warung-Mak-Dewa-Meja-${table?.number ?? bill?.tableNumber ?? ''}.png`
    link.click()
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-page-margin">
        <p className="font-body text-body-md text-on-surface-muted">
          Memuat status pesanan &amp; tagihan...
        </p>
      </div>
    )
  }

  if (tableInvalid) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-page-margin">
        <div className="max-w-sm w-full bg-surface-card rounded-md p-gutter-lg border border-outline-variant shadow-[0_4px_16px_rgba(43,33,28,0.06)] text-center flex flex-col items-center gap-gutter-md">
          <div className="w-16 h-16 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
            <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
              qr_code_scanner
            </span>
          </div>
          <h1 className="font-headline text-headline-md text-on-surface">
            Meja tidak aktif atau QR tidak valid
          </h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Silakan scan ulang QR di meja yang tersedia atau hubungi penjual.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full min-h-touch-min px-gutter-lg bg-primary text-on-primary rounded-md font-label text-label-lg cursor-pointer"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    )
  }

  if (!bill && !isOffline && !hasNetworkError) {
    return (
      <div className="min-h-screen bg-surface flex flex-col">
        <CustomerHeader warungName={warung.warungName} tableNumber={table?.number ?? 0} />
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-page-margin md:px-gutter-lg py-gutter-xl flex items-center justify-center">
          <div className="max-w-md w-full bg-surface-card rounded-md p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] text-center flex flex-col items-center gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">Belum ada pesanan</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Silakan pilih menu terlebih dahulu untuk mulai memesan di Meja {table?.number ?? ''}.
            </p>
            <button
              type="button"
              onClick={() => navigate(`/m/${encodeURIComponent(qrToken)}`)}
              className="min-h-touch-min px-gutter-lg bg-primary text-on-primary rounded-md font-label text-label-lg cursor-pointer"
            >
              Buka Menu
            </button>
          </div>
        </main>
      </div>
    )
  }

  const latestOrder = bill?.orders[bill.orders.length - 1]
  const totalBill = bill ? getBillTotal(bill) : 0
  const paidAmount = bill?.paidAmount ?? 0
  const remaining = bill?.remainingAmount ?? totalBill - paidAmount
  const hasAcceptedOrDelivered = Boolean(
    bill?.orders.some((o) => o.status === 'accepted' || o.status === 'delivered'),
  )

  const renderOrderStepStatus = () => {
    if (!bill || !latestOrder) {
      return (
        <div className="bg-surface-card rounded-md p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] text-center flex flex-col items-center gap-gutter-md">
          <h2 className="font-headline text-headline-md text-on-surface">Belum ada pesanan</h2>
          <p className="font-body text-body-md text-on-surface-muted">
            Silakan pilih menu terlebih dahulu untuk mulai memesan di Meja {table?.number ?? ''}.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/m/${encodeURIComponent(qrToken)}`)}
            className="min-h-touch-min px-gutter-lg bg-primary text-on-primary rounded-md font-label text-label-lg cursor-pointer"
          >
            Buka Menu
          </button>
        </div>
      )
    }

    if (latestOrder.status === 'rejected') {
      return (
        <div className="flex-1 flex items-center justify-center py-gutter-lg">
          <section className="w-full max-w-md bg-surface-card text-on-surface-card rounded-md p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex flex-col items-center text-center gap-gutter-md">
            <div className="w-16 h-16 rounded-full bg-primary-container text-on-primary-container inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
                info
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-on-surface text-balance">
                Pesanan tidak bisa diproses
              </h2>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                {latestOrder.rejectionReason ??
                  'Maaf, stok bahan di dapur baru saja habis. Silakan pilih menu lain yang masih tersedia.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/m/${encodeURIComponent(qrToken)}`)}
              className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center shadow-[0_4px_12px_rgba(200,64,47,0.22)] hover:opacity-95 cursor-pointer"
            >
              Kembali ke Menu
            </button>
            {hasAcceptedOrDelivered ? (
              <button
                type="button"
                onClick={() => setActiveTab('bill')}
                className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-surface text-on-surface border border-outline rounded-md font-label text-label-lg inline-flex items-center justify-center hover:bg-surface-muted cursor-pointer"
              >
                Lihat Tagihan Sebelumnya
              </button>
            ) : null}
          </section>
        </div>
      )
    }

    const isPending = latestOrder.status === 'pending'
    const isAccepted = latestOrder.status === 'accepted'
    const isDelivered = latestOrder.status === 'delivered'
    const orderSubtotal = getOrderSubtotal(latestOrder)
    const displayCustomerName = latestOrder.customerName ?? bill.customerName

    const statusDescription = isPending
      ? `Pesanan atas nama ${displayCustomerName} sedang menunggu diterima penjual.`
      : isAccepted
        ? `Pesanan atas nama ${displayCustomerName} sedang disiapkan di dapur.`
        : `Pesanan atas nama ${displayCustomerName} sudah diantar ke meja. Selamat menikmati!`

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <section className="bg-surface-card text-on-surface-card rounded-md p-gutter-md md:p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-lg text-on-surface">Status Pesanan</h2>
              <span className="px-gutter-sm py-gutter-xs bg-accent-container text-on-accent-container rounded-full font-label text-label-md tabular-nums">
                Pesanan #{latestOrder.orderNumber}
              </span>
            </div>

            <ol
              aria-label="Progres pesanan"
              className="grid grid-cols-3 items-start gap-gutter-xs pt-gutter-xs"
            >
              <li className="flex flex-col items-center text-center gap-gutter-xs">
                <div
                  className={`w-10 h-10 rounded-full inline-flex items-center justify-center ${
                    isPending
                      ? 'bg-primary text-on-primary shadow-[0_2px_8px_rgba(200,64,47,0.28)]'
                      : 'bg-success text-on-success'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {isPending ? 'schedule' : 'check'}
                  </span>
                </div>
                <span
                  className={`font-label text-label-md ${
                    isPending ? 'text-primary' : 'text-on-surface'
                  }`}
                >
                  Menunggu
                </span>
              </li>

              <li className="flex flex-col items-center text-center gap-gutter-xs">
                <div
                  className={`w-10 h-10 rounded-full inline-flex items-center justify-center ${
                    isAccepted
                      ? 'bg-primary text-on-primary shadow-[0_2px_8px_rgba(200,64,47,0.28)]'
                      : isDelivered
                        ? 'bg-success text-on-success'
                        : 'bg-surface-disabled text-on-surface-disabled'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {isDelivered ? 'check' : 'skillet'}
                  </span>
                </div>
                <span
                  className={`font-label text-label-md ${
                    isAccepted
                      ? 'text-primary'
                      : isDelivered
                        ? 'text-on-surface'
                        : 'text-on-surface-muted'
                  }`}
                >
                  Diproses
                </span>
              </li>

              <li className="flex flex-col items-center text-center gap-gutter-xs">
                <div
                  className={`w-10 h-10 rounded-full inline-flex items-center justify-center ${
                    isDelivered
                      ? 'bg-success text-on-success shadow-[0_2px_8px_rgba(46,125,79,0.28)]'
                      : 'bg-surface-disabled text-on-surface-disabled'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    room_service
                  </span>
                </div>
                <span
                  className={`font-label text-label-md ${
                    isDelivered ? 'text-success' : 'text-on-surface-muted'
                  }`}
                >
                  Diantar
                </span>
              </li>
            </ol>

            <p className="font-body text-body-md text-on-surface-muted bg-surface px-gutter-md py-gutter-sm rounded-sm text-pretty">
              {statusDescription}
            </p>
          </section>

          <section className="bg-surface-card text-on-surface-card rounded-md p-gutter-md md:p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">Daftar Pesanan</h2>
            <ul className="divide-y divide-outline-variant">
              {latestOrder.items.map((item) => {
                const sub = getOrderItemSubtotal(item)
                const activeToppings = item.toppings.filter((t) => !t.isCancelled)
                const meta = [
                  ...activeToppings.map((t) => `+ ${t.qty}x ${t.nameSnapshot}`),
                  item.note ?? '',
                ]
                  .filter(Boolean)
                  .join(' · ')

                return (
                  <li
                    key={item.id}
                    className={`py-gutter-sm flex items-start justify-between gap-gutter-sm ${
                      item.isCancelled ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`font-title text-title-md text-on-surface ${
                          item.isCancelled ? 'line-through' : ''
                        }`}
                      >
                        {item.qty}x {item.nameSnapshot}
                        {item.isCancelled ? ' (Dibatalkan)' : ''}
                      </p>
                      {meta ? (
                        <p className="font-body text-body-md text-on-surface-muted">{meta}</p>
                      ) : null}
                    </div>
                    <span className="font-title text-title-md text-on-surface tabular-nums shrink-0">
                      {formatRupiah(sub)}
                    </span>
                  </li>
                )
              })}
            </ul>

            <div className="lg:hidden pt-gutter-sm border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
              <span className="font-title text-title-md text-on-surface">
                Subtotal Pesanan #{latestOrder.orderNumber}
              </span>
              <span className="font-title text-title-lg text-on-surface tabular-nums">
                {formatRupiah(orderSubtotal)}
              </span>
            </div>
          </section>
        </div>

        <aside className="hidden lg:flex lg:col-span-5 bg-surface-card rounded-md p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex-col gap-gutter-md">
          <div className="flex items-center justify-between pb-gutter-sm border-b border-outline-variant">
            <span className="font-title text-title-lg text-on-surface">
              Subtotal Pesanan #{latestOrder.orderNumber}
            </span>
            <span className="font-headline text-headline-md text-on-surface tabular-nums">
              {formatRupiah(orderSubtotal)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('bill')}
            className="w-full min-h-touch-min px-gutter-lg bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center hover:opacity-95 cursor-pointer"
          >
            Lihat Tagihan
          </button>

          <button
            type="button"
            onClick={() => navigate(`/m/${encodeURIComponent(qrToken)}`)}
            className="w-full min-h-touch-min px-gutter-lg bg-surface text-on-surface border border-outline rounded-md font-label text-label-lg inline-flex items-center justify-center hover:bg-surface-muted cursor-pointer"
          >
            Pesan Tambahan
          </button>
        </aside>
      </div>
    )
  }

  const renderBillAndQris = () => {
    if (!bill) return null

    if (bill.status === 'closed') {
      return (
        <div className="flex-1 flex items-center justify-center py-gutter-lg">
          <section className="w-full max-w-md bg-surface-card text-on-surface-card rounded-md p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex flex-col items-center text-center gap-gutter-md">
            <div className="w-20 h-20 rounded-full bg-success text-on-success inline-flex items-center justify-center shadow-[0_4px_14px_rgba(46,125,79,0.28)]">
              <span className="material-symbols-outlined text-[42px]" aria-hidden="true">
                check_circle
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg text-on-surface text-balance">
                Lunas, terima kasih!
              </h2>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                Pembayaran untuk Meja {bill.tableNumber} sudah diterima. Sampai jumpa lagi di{' '}
                {warung.warungName}.
              </p>
            </div>
            <div className="w-full bg-surface rounded-sm p-gutter-md flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-on-surface-muted">Total dibayar</span>
              <span className="font-title text-title-lg text-success tabular-nums">
                {formatRupiah(bill.paidAmount)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/m/${encodeURIComponent(qrToken)}`)}
              className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center shadow-[0_4px_12px_rgba(200,64,47,0.22)] hover:opacity-95 cursor-pointer"
            >
              Pesan Lagi
            </button>
          </section>
        </div>
      )
    }

    if (bill.status === 'void') {
      return (
        <div className="flex-1 flex items-center justify-center py-gutter-lg">
          <section className="w-full max-w-md bg-surface-card text-on-surface-card rounded-md p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex flex-col items-center text-center gap-gutter-md">
            <div className="w-16 h-16 rounded-full bg-primary-container text-on-primary-container inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
                receipt_long
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-on-surface text-balance">
                Tagihan dibatalkan
              </h2>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                Semua pesanan pada tagihan ini telah dibatalkan. Silakan pesan kembali dari menu.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/m/${encodeURIComponent(qrToken)}`)}
              className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center cursor-pointer"
            >
              Pesan Lagi
            </button>
          </section>
        </div>
      )
    }

    const nonRejectedOrders = bill.orders.filter((o) => o.status !== 'rejected')
    const hasPendingOrder = nonRejectedOrders.some((o) => o.status === 'pending')

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section className="lg:col-span-7 bg-surface-card text-on-surface-card rounded-md p-gutter-md md:p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">Rincian Tagihan</h2>
            <span className="font-label text-label-md text-on-surface-muted">
              Atas nama {bill.customerName}
            </span>
          </div>

          {nonRejectedOrders.map((order, idx) => (
            <div
              key={order.id}
              className={`flex flex-col gap-gutter-xs ${
                idx > 0 ? 'pt-gutter-sm border-t border-outline-variant' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface-muted">
                  Pesanan #{order.orderNumber} · {order.createdAtLabel}
                </span>
                {order.status === 'pending' ? (
                  <span className="px-gutter-sm py-0.5 bg-surface-muted text-on-surface-muted rounded-full font-label text-label-md">
                    Menunggu konfirmasi
                  </span>
                ) : null}
              </div>
              <ul className="divide-y divide-outline-variant">
                {order.items
                  .filter((i) => !i.isCancelled)
                  .map((item) => {
                    const sub = getOrderItemSubtotal(item)
                    const toppingNames = item.toppings
                      .filter((t) => !t.isCancelled)
                      .map((t) => `+${t.qty}x ${t.nameSnapshot}`)
                      .join(', ')
                    return (
                      <li
                        key={item.id}
                        className="py-gutter-xs flex items-start justify-between gap-gutter-sm"
                      >
                        <span className="font-body text-body-md text-on-surface">
                          {item.qty}x {item.nameSnapshot}
                          {toppingNames ? ` (${toppingNames})` : ''}
                        </span>
                        <span className="font-title text-title-md text-on-surface tabular-nums shrink-0">
                          {formatRupiah(sub)}
                        </span>
                      </li>
                    )
                  })}
              </ul>
            </div>
          ))}

          {hasPendingOrder ? (
            <p className="font-body text-body-md text-on-surface-muted bg-surface px-gutter-md py-gutter-sm rounded-sm">
              Pesanan yang masih menunggu konfirmasi belum dihitung ke dalam total tagihan.
            </p>
          ) : null}

          <div className="lg:hidden pt-gutter-sm border-t border-outline flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-on-surface-muted">Total</span>
              <span className="font-title text-title-md text-on-surface tabular-nums">
                {formatRupiah(totalBill)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-on-surface-muted">Sudah dibayar</span>
              <span className="font-title text-title-md text-success tabular-nums">
                {formatRupiah(-paidAmount)}
              </span>
            </div>
            <div className="pt-gutter-sm mt-gutter-xs border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
              <span className="font-title text-title-lg text-on-surface">
                {remaining < 0 ? 'Kembalian' : 'Sisa tagihan'}
              </span>
              <span
                className={`font-headline text-headline-lg tabular-nums ${
                  remaining < 0 ? 'text-success' : 'text-primary'
                }`}
              >
                {formatRupiah(Math.abs(remaining))}
              </span>
            </div>
          </div>
        </section>

        <aside className="lg:col-span-5 bg-surface-card text-on-surface-card rounded-md p-gutter-md md:p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex flex-col gap-gutter-md">
          <div className="hidden lg:flex flex-col gap-gutter-xs pb-gutter-md border-b border-outline-variant">
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-on-surface-muted">Total</span>
              <span className="font-title text-title-md text-on-surface tabular-nums">
                {formatRupiah(totalBill)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-on-surface-muted">Sudah dibayar</span>
              <span className="font-title text-title-md text-success tabular-nums">
                {formatRupiah(-paidAmount)}
              </span>
            </div>
            <div className="pt-gutter-sm mt-gutter-xs border-t border-outline-variant flex items-center justify-between">
              <span className="font-title text-title-lg text-on-surface">
                {remaining < 0 ? 'Kembalian' : 'Sisa tagihan'}
              </span>
              <span
                className={`font-headline text-headline-lg tabular-nums ${
                  remaining < 0 ? 'text-success' : 'text-primary'
                }`}
              >
                {formatRupiah(Math.abs(remaining))}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center text-center gap-gutter-md">
            <p className="font-title text-title-md text-on-surface text-balance">
              Bayar tunai ke penjual, atau scan QRIS
            </p>

            <div
              ref={qrisCanvasWrapRef}
              aria-label="Kode QRIS Warung Mak Dewa"
              className="w-56 rounded-md bg-surface border-2 border-dashed border-outline flex flex-col items-center justify-center gap-gutter-xs p-gutter-md"
            >
              {warung.qrisImageUrl ? (
                <img
                  src={resolveApiUrl(warung.qrisImageUrl)}
                  alt="QRIS Warung Mak Dewa"
                  className="w-40 h-40 object-contain rounded-sm"
                />
              ) : (
                <QRCodeCanvas
                  value={`00020101021126570011ID.CO.QRIS.WWW011893600000${warung.qrisNmid}`}
                  size={140}
                  bgColor="#FBF7F0"
                  fgColor="#2B211C"
                />
              )}
              <span className="font-title text-title-md text-on-surface mt-1">
                {warung.qrisMerchantName}
              </span>
              <span className="font-label text-label-md text-on-surface-muted">
                NMID: {warung.qrisNmid}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSaveQris}
              className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm shadow-[0_4px_12px_rgba(200,64,47,0.22)] hover:opacity-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                download
              </span>
              <span>Simpan Gambar QRIS</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(`/m/${encodeURIComponent(qrToken)}`)}
              className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-surface text-on-surface border border-outline rounded-md font-label text-label-lg inline-flex items-center justify-center hover:bg-surface-muted cursor-pointer"
            >
              Pesan Tambahan
            </button>

            <p className="font-body text-body-md text-on-surface-muted flex items-center justify-center gap-gutter-xs">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                receipt_long
              </span>
              <span>Tunjukkan bukti bayar ke penjual</span>
            </p>
          </div>
        </aside>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <CustomerHeader
        warungName={warung.warungName}
        tableNumber={table?.number ?? bill?.tableNumber ?? 0}
      />

      {isOffline || (hasNetworkError && !bill) ? (
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-page-margin py-gutter-xl flex items-center justify-center">
          <section className="w-full max-w-sm bg-surface-card rounded-md p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex flex-col items-center text-center gap-gutter-md">
            <div className="w-20 h-20 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
                wifi_off
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-on-surface">Koneksi terputus</h2>
              <p className="font-body text-body-md text-on-surface-muted">
                Tidak dapat memperbarui status pesanan. Periksa koneksi internet Anda lalu coba lagi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsOffline(typeof navigator !== 'undefined' ? !navigator.onLine : false)
                void fetchBill()
              }}
              className="w-full min-h-touch-min px-gutter-lg bg-primary text-on-primary rounded-md font-label text-label-lg cursor-pointer"
            >
              Coba Lagi
            </button>
          </section>
        </main>
      ) : (
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-page-margin md:px-gutter-lg pt-gutter-md pb-36 lg:pb-gutter-xl flex flex-col gap-gutter-md">
          {bill && bill.status === 'open' ? (
            <div className="max-w-md w-full grid grid-cols-2 bg-surface-muted p-1 rounded-md gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('status')}
                className={`min-h-touch-min rounded-sm font-title text-title-md transition-colors cursor-pointer ${
                  activeTab === 'status'
                    ? 'bg-surface-card text-on-surface shadow-[0_2px_6px_rgba(43,33,28,0.08)]'
                    : 'text-on-surface-muted'
                }`}
              >
                Status Pesanan
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('bill')}
                className={`min-h-touch-min rounded-sm font-title text-title-md transition-colors cursor-pointer ${
                  activeTab === 'bill'
                    ? 'bg-surface-card text-on-surface shadow-[0_2px_6px_rgba(43,33,28,0.08)]'
                    : 'text-on-surface-muted'
                }`}
              >
                Tagihan &amp; QRIS
              </button>
            </div>
          ) : null}

          {bill && (bill.status !== 'open' || activeTab === 'bill')
            ? renderBillAndQris()
            : renderOrderStepStatus()}
        </main>
      )}

      {!isOffline &&
      bill &&
      bill.status === 'open' &&
      activeTab === 'status' &&
      latestOrder &&
      latestOrder.status !== 'rejected' ? (
        <footer className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface-card border-t border-outline-variant px-page-margin py-gutter-md shadow-[0_-4px_20px_rgba(43,33,28,0.08)]">
          <div className="max-w-md mx-auto flex flex-col gap-gutter-sm">
            <button
              type="button"
              onClick={() => setActiveTab('bill')}
              className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center shadow-[0_4px_12px_rgba(200,64,47,0.22)] cursor-pointer"
            >
              Lihat Tagihan
            </button>
            <button
              type="button"
              onClick={() => navigate(`/m/${encodeURIComponent(qrToken)}`)}
              className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-surface text-on-surface border border-outline rounded-md font-label text-label-lg inline-flex items-center justify-center cursor-pointer"
            >
              Pesan Tambahan
            </button>
          </div>
        </footer>
      ) : null}
    </div>
  )
}
