import { QRCodeCanvas } from 'qrcode.react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CustomerHeader } from '../../components/CustomerHeader'
import { useWarungStore } from '../../context/WarungStoreContext'
import { getBillTotal, getOrderSubtotal } from '../../utils/billing'
import { resolveApiUrl } from '../../utils/api'
import { formatRupiah } from '../../utils/format'

type BillViewTab = 'status' | 'bill'

export function CustomerBillPage() {
  const { qrToken = 'MDW-M04-9X1Q' } = useParams()
  const navigate = useNavigate()
  const qrisCanvasWrapRef = useRef<HTMLDivElement>(null)
  const [activeTab, setActiveTab] = useState<BillViewTab>('status')
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  )

  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const { settings, getTableByToken, getBillForTable, resetBillForNewOrder } =
    useWarungStore()

  const table = getTableByToken(qrToken)
  const bill = getBillForTable(qrToken)
  const latestOrder = bill.orders[bill.orders.length - 1]
  const totalBill = getBillTotal(bill)
  const remaining = totalBill - bill.paidAmount

  const handleSaveQris = () => {
    if (settings.qrisImageUrl) {
      const link = document.createElement('a')
      link.href = resolveApiUrl(settings.qrisImageUrl)
      link.download = 'QRIS-Warung-Mak-Dewa.png'
      link.click()
      return
    }
    const canvas = qrisCanvasWrapRef.current?.querySelector('canvas')
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `QRIS-Warung-Mak-Dewa-Meja-${table?.number ?? 4}.png`
    link.click()
  }

  const renderOrderStepStatus = () => {
    if (!latestOrder) {
      return (
        <div className="bg-surface-card rounded-md p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] text-center flex flex-col items-center gap-gutter-md">
          <h2 className="font-headline text-headline-md text-on-surface">Belum ada pesanan</h2>
          <p className="font-body text-body-md text-on-surface-muted">
            Silakan pilih menu terlebih dahulu untuk mulai memesan di Meja {table?.number ?? 4}.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/m/${qrToken}`)}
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
              onClick={() => navigate(`/m/${qrToken}`)}
              className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center shadow-[0_4px_12px_rgba(200,64,47,0.22)] hover:opacity-95 cursor-pointer"
            >
              Kembali ke Menu
            </button>
          </section>
        </div>
      )
    }

    const isPending = latestOrder.status === 'pending'
    const isAccepted = latestOrder.status === 'accepted'
    const isDelivered = latestOrder.status === 'delivered'
    const orderSubtotal = getOrderSubtotal(latestOrder)

    const statusDescription = isPending
      ? `Pesanan atas nama ${latestOrder.customerName} sedang menunggu diterima penjual.`
      : isAccepted
        ? `Pesanan atas nama ${latestOrder.customerName} sedang disiapkan di dapur Mak Dewa.`
        : `Pesanan atas nama ${latestOrder.customerName} sudah diantar ke meja. Selamat menikmati!`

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
                const toppingSum = item.toppings.reduce(
                  (sum, t) => sum + t.priceSnapshot * t.qty,
                  0,
                )
                const sub = (item.priceSnapshot + toppingSum) * item.qty
                const meta = [
                  ...item.toppings.map((t) => `+ ${t.qty}x ${t.nameSnapshot}`),
                  item.note ?? '',
                ]
                  .filter(Boolean)
                  .join(' · ')

                return (
                  <li
                    key={item.id}
                    className="py-gutter-sm flex items-start justify-between gap-gutter-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface">
                        {item.qty}x {item.nameSnapshot}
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
            onClick={() => navigate(`/m/${qrToken}`)}
            className="w-full min-h-touch-min px-gutter-lg bg-surface text-on-surface border border-outline rounded-md font-label text-label-lg inline-flex items-center justify-center hover:bg-surface-muted cursor-pointer"
          >
            Pesan Tambahan
          </button>
        </aside>
      </div>
    )
  }

  const renderBillAndQris = () => {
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
                Pembayaran untuk Meja {bill.tableNumber} sudah diterima. Sampai jumpa lagi di Warung
                Mak Dewa.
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
              onClick={() => {
                resetBillForNewOrder(qrToken)
                navigate(`/m/${qrToken}`)
              }}
              className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center shadow-[0_4px_12px_rgba(200,64,47,0.22)] hover:opacity-95 cursor-pointer"
            >
              Pesan Lagi
            </button>
          </section>
        </div>
      )
    }

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section className="lg:col-span-7 bg-surface-card text-on-surface-card rounded-md p-gutter-md md:p-gutter-lg shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-on-surface">Rincian Tagihan</h2>

          {bill.orders
            .filter((o) => o.status !== 'rejected')
            .map((order, idx) => (
              <div
                key={order.id}
                className={`flex flex-col gap-gutter-xs ${
                  idx > 0 ? 'pt-gutter-sm border-t border-outline-variant' : ''
                }`}
              >
                <span className="font-label text-label-md text-on-surface-muted">
                  Pesanan #{order.orderNumber} · {order.createdAtLabel}
                </span>
                <ul className="divide-y divide-outline-variant">
                  {order.items
                    .filter((i) => !i.isCancelled)
                    .map((item) => {
                      const toppingSum = item.toppings.reduce(
                        (s, t) => s + t.priceSnapshot * t.qty,
                        0,
                      )
                      const sub = (item.priceSnapshot + toppingSum) * item.qty
                      const toppingNames = item.toppings
                        .map((t) => `+${t.nameSnapshot}`)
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
                {formatRupiah(-bill.paidAmount)}
              </span>
            </div>
            <div className="pt-gutter-sm mt-gutter-xs border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
              <span className="font-title text-title-lg text-on-surface">Sisa tagihan</span>
              <span className="font-headline text-headline-lg text-primary tabular-nums">
                {formatRupiah(remaining)}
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
                {formatRupiah(-bill.paidAmount)}
              </span>
            </div>
            <div className="pt-gutter-sm mt-gutter-xs border-t border-outline-variant flex items-center justify-between">
              <span className="font-title text-title-lg text-on-surface">Sisa tagihan</span>
              <span className="font-headline text-headline-lg text-primary tabular-nums">
                {formatRupiah(remaining)}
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
              {settings.qrisImageUrl ? (
                <img
                  src={resolveApiUrl(settings.qrisImageUrl)}
                  alt="QRIS Warung Mak Dewa"
                  className="w-40 h-40 object-contain rounded-sm"
                />
              ) : (
                <QRCodeCanvas
                  value={`00020101021126570011ID.CO.QRIS.WWW011893600000${settings.qrisNmid}`}
                  size={140}
                  bgColor="#FBF7F0"
                  fgColor="#2B211C"
                />
              )}
              <span className="font-title text-title-md text-on-surface mt-1">
                {settings.qrisMerchantName}
              </span>
              <span className="font-label text-label-md text-on-surface-muted">
                NMID: {settings.qrisNmid}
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
              onClick={() => navigate(`/m/${qrToken}`)}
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
        warungName={settings.warungName}
        tableNumber={table?.number ?? bill.tableNumber}
      />

      {isOffline ? (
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
              onClick={() => setIsOffline(!navigator.onLine)}
              className="w-full min-h-touch-min px-gutter-lg bg-primary text-on-primary rounded-md font-label text-label-lg cursor-pointer"
            >
              Coba Lagi
            </button>
          </section>
        </main>
      ) : (
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-page-margin md:px-gutter-lg pt-gutter-md pb-36 lg:pb-gutter-xl flex flex-col gap-gutter-md">
          {bill.status !== 'closed' ? (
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

          {bill.status === 'closed' || activeTab === 'bill'
            ? renderBillAndQris()
            : renderOrderStepStatus()}
        </main>
      )}

      {!isOffline &&
      bill.status !== 'closed' &&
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
              onClick={() => navigate(`/m/${qrToken}`)}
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
