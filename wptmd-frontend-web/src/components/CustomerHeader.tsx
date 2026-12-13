import { Link } from 'react-router-dom'

interface CustomerHeaderProps {
  warungName: string
  tableNumber: number
  billLink?: string
  hasActiveBill?: boolean
}

export function CustomerHeader({
  warungName,
  tableNumber,
  billLink,
  hasActiveBill,
}: CustomerHeaderProps) {
  return (
    <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur-sm border-b border-outline-variant">
      <div className="max-w-[1200px] mx-auto px-page-margin md:px-gutter-lg py-gutter-md flex items-start justify-between gap-gutter-sm">
        <div className="min-w-0 flex-1">
          <h1 className="font-headline text-headline-md text-on-surface text-balance">
            {warungName}
          </h1>
          <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-gutter-xs mt-gutter-xs">
            <p className="font-body text-body-md text-on-surface-muted">
              Pesan langsung dari meja
            </p>
            {billLink && hasActiveBill ? (
              <Link
                to={billLink}
                className="font-label text-label-md text-primary underline underline-offset-4 inline-flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  receipt_long
                </span>
                <span>Lihat Status &amp; Tagihan</span>
              </Link>
            ) : null}
          </div>
        </div>

        <span
          role="status"
          className="shrink-0 px-gutter-md py-gutter-xs bg-accent text-on-accent rounded-full font-label text-label-md inline-flex items-center gap-gutter-xs"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            table_restaurant
          </span>
          <span>Meja {tableNumber}</span>
        </span>
      </div>
    </header>
  )
}
