import { QRCodeSVG } from 'qrcode.react'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { useWarungStore } from '../../context/WarungStoreContext'

export function AdminPrintQrPage() {
  const { tables, settings } = useWarungStore()

  return (
    <AdminLayout pageTitle="Cetak QR">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md no-print">
        <div className="min-w-0">
          <h1 className="font-headline text-headline-lg text-on-surface">Cetak QR Meja</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Tata letak kertas A4 siap cetak untuk semua meja aktif.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="w-full sm:w-auto min-h-touch-min px-gutter-lg bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs shrink-0 hover:opacity-95 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            print
          </span>
          <span>Cetak</span>
        </button>
      </header>

      <section
        aria-label="Pratinjau A4"
        className="bg-surface-card rounded-md border border-outline-variant shadow-[0_4px_20px_rgba(43,33,28,0.06)] p-gutter-md md:p-gutter-lg print:border-0 print:shadow-none print:p-0"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {tables.map((table) => (
            <article
              key={table.id}
              className={`border-2 border-dashed border-outline rounded-md p-gutter-md flex flex-col items-center text-center gap-gutter-sm break-inside-avoid ${
                !table.isActive ? 'opacity-60' : ''
              }`}
            >
              <span className="font-label text-label-md text-on-surface-muted">
                {settings.warungName}
              </span>
              <div className="p-2 bg-surface-card rounded-sm">
                <QRCodeSVG
                  value={`${window.location.origin}/m/${table.qrToken}`}
                  size={112}
                  bgColor="#FFFFFF"
                  fgColor="#2B211C"
                />
              </div>
              <h2 className="font-headline text-headline-md text-on-surface">
                Meja {table.number}
              </h2>
              <p className="font-title text-title-md text-on-surface">Scan untuk pesan</p>
              <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                {table.qrToken}
                {!table.isActive ? ' (Nonaktif)' : ''}
              </span>
            </article>
          ))}
        </div>
      </section>
    </AdminLayout>
  )
}
