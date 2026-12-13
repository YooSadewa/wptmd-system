import { Link } from 'react-router-dom'

export function HomeLauncherPage() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-page-margin">
      <main className="max-w-lg w-full bg-surface-card rounded-md p-gutter-lg border border-outline-variant shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex flex-col gap-gutter-lg">
        <header className="flex flex-col gap-gutter-xs">
          <span className="self-start px-gutter-md py-gutter-xs bg-accent text-on-accent rounded-full font-label text-label-md">
            Sistem Pemesanan Meja
          </span>
          <h1 className="font-headline text-headline-lg text-on-surface mt-gutter-xs">
            Warung Pempek dan Tekwan Mak Dewa
          </h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Pilih layanan yang ingin dibuka:
          </p>
        </header>

        <div className="flex flex-col gap-gutter-sm">
          <Link
            to="/m/MDW-M04-9X1Q"
            className="min-h-touch-owner px-gutter-lg bg-primary text-on-primary rounded-md font-title text-title-lg inline-flex items-center justify-between shadow-[0_4px_12px_rgba(200,64,47,0.22)] hover:opacity-95"
          >
            <span>Menu Pelanggan (Meja 4)</span>
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              arrow_forward
            </span>
          </Link>

          <Link
            to="/m/MDW-M04-9X1Q/bill"
            className="min-h-touch-owner px-gutter-lg bg-accent text-on-accent rounded-md font-title text-title-lg inline-flex items-center justify-between hover:opacity-95"
          >
            <span>Status Pesanan &amp; Tagihan</span>
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              arrow_forward
            </span>
          </Link>

          <Link
            to="/admin/login"
            className="min-h-touch-owner px-gutter-lg bg-surface text-on-surface border border-outline rounded-md font-title text-title-lg inline-flex items-center justify-between hover:bg-surface-muted"
          >
            <span>Panel Admin Warung</span>
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        </div>
      </main>
    </div>
  )
}
