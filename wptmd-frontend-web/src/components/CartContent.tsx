import { useState } from 'react'
import { getCartItemUnitTotal } from '../utils/billing'
import type { CartItem } from '../types/warung'
import { formatRupiah } from '../utils/format'
import { FoodImage } from './FoodImage'
import { QuantityStepper } from './QuantityStepper'

interface CartContentProps {
  tableNumber: number
  items: CartItem[]
  customerName: string
  onCustomerNameChange: (name: string) => void
  onUpdateQty: (cartItemId: string, nextQty: number) => void
  onSubmitOrder: () => void | Promise<void>
  onChooseMenu?: () => void
  compactDesktop?: boolean
  submitting?: boolean
  submitError?: string
}

export function CartContent({
  tableNumber,
  items,
  customerName,
  onCustomerNameChange,
  onUpdateQty,
  onSubmitOrder,
  onChooseMenu,
  compactDesktop = false,
  submitting = false,
  submitError = '',
}: CartContentProps) {
  const [nameError, setNameError] = useState('')

  const totalAmount = items.reduce(
    (sum, item) => sum + getCartItemUnitTotal(item) * item.qty,
    0,
  )

  const handleSubmit = () => {
    if (submitting) return
    if (!customerName.trim()) {
      setNameError('Mohon isi nama kamu dulu sebelum mengirim pesanan.')
      return
    }
    setNameError('')
    void onSubmitOrder()
  }

  if (items.length === 0) {
    return (
      <div
        className={
          compactDesktop
            ? 'flex flex-col items-center justify-center text-center py-gutter-xl px-gutter-md gap-gutter-md'
            : 'flex-1 overflow-y-auto flex flex-col items-center justify-center text-center py-gutter-xl px-page-margin md:px-gutter-lg gap-gutter-md'
        }
      >
        <div className="w-20 h-20 rounded-full bg-surface-muted text-on-surface-muted inline-flex items-center justify-center">
          <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
            shopping_bag
          </span>
        </div>
        <div className="flex flex-col gap-gutter-xs max-w-xs">
          <h3 className="font-headline text-headline-md text-on-surface">
            Keranjang masih kosong
          </h3>
          <p className="font-body text-body-md text-on-surface-muted text-pretty">
            Yuk pilih pempek, tekwan, minuman, atau topping kesukaanmu di Meja {tableNumber}.
          </p>
        </div>
        {onChooseMenu ? (
          <button
            type="button"
            onClick={onChooseMenu}
            className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center shadow-[0_4px_12px_rgba(200,64,47,0.22)] hover:opacity-95 cursor-pointer"
          >
            Pilih Menu
          </button>
        ) : null}
      </div>
    )
  }

  const cartBody = (
    <>
      <ul className={compactDesktop ? 'divide-y divide-outline-variant' : 'flex flex-col gap-gutter-md'}>
        {items.map((item) => {
          const unitTotal = getCartItemUnitTotal(item)
          const subtotal = unitTotal * item.qty

          if (compactDesktop) {
            return (
              <li key={item.id} className="py-gutter-sm flex flex-col gap-gutter-xs">
                <div className="flex items-start justify-between gap-gutter-xs">
                  <span className="font-title text-title-md text-on-surface">
                    {item.qty}x {item.name}
                  </span>
                  <span className="font-title text-title-md text-on-surface tabular-nums shrink-0">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                {item.toppings.length > 0 || item.note ? (
                  <p className="font-body text-body-md text-on-surface-muted">
                    {[
                      ...item.toppings.map((t) => `+ ${t.qty}x ${t.name}`),
                      item.note ? item.note : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                ) : null}
                <div className="flex items-center justify-end pt-gutter-xs">
                  <QuantityStepper
                    label={item.name}
                    value={item.qty}
                    min={0}
                    max={20}
                    onChange={(next) => onUpdateQty(item.id, next)}
                    compact
                  />
                </div>
              </li>
            )
          }

          return (
            <li
              key={item.id}
              className="bg-surface-card text-on-surface-card rounded-md p-gutter-md shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex flex-col gap-gutter-sm"
            >
              <div className="flex items-start gap-gutter-md">
                {item.photoUrl ? (
                  <FoodImage
                    src={item.photoUrl}
                    alt={item.name}
                    className="w-16 h-16 rounded-sm object-cover shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-sm bg-accent-container text-on-accent-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                      restaurant
                    </span>
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <h3 className="font-title text-title-lg text-on-surface">{item.name}</h3>
                    <span className="font-title text-title-md text-on-surface tabular-nums shrink-0">
                      {formatRupiah(subtotal)}
                    </span>
                  </div>

                  {item.toppings.length > 0 ? (
                    <ul className="mt-gutter-xs flex flex-col gap-gutter-xs">
                      {item.toppings.map((t) => (
                        <li
                          key={t.toppingId}
                          className="font-body text-body-md text-on-surface-muted flex items-center justify-between gap-gutter-sm"
                        >
                          <span>
                            + {t.qty}x {t.name}
                          </span>
                          <span className="tabular-nums">{formatRupiah(t.price * t.qty)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {item.note ? (
                    <p className="font-body text-body-md text-on-surface-muted mt-gutter-xs bg-surface px-gutter-sm py-gutter-xs rounded-sm">
                      Catatan: {item.note}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant">
                <span className="font-body text-body-md text-on-surface-muted tabular-nums">
                  Harga dasar {formatRupiah(item.basePrice)}
                </span>
                <QuantityStepper
                  label={item.name}
                  value={item.qty}
                  min={0}
                  max={20}
                  onChange={(next) => onUpdateQty(item.id, next)}
                  compact
                />
              </div>
            </li>
          )
        })}
      </ul>

      <div
        className={
          compactDesktop
            ? 'flex flex-col gap-gutter-xs'
            : 'bg-surface-card text-on-surface-card rounded-md p-gutter-md shadow-[0_4px_16px_rgba(43,33,28,0.06)]'
        }
      >
        <label className="flex flex-col gap-gutter-xs w-full">
          <span className="font-label text-label-lg text-on-surface">Nama kamu</span>
          <input
            type="text"
            value={customerName}
            onChange={(e) => {
              onCustomerNameChange(e.target.value)
              if (nameError) setNameError('')
            }}
            placeholder="Contoh: Budi"
            className="min-h-touch-min w-full px-gutter-md py-gutter-sm bg-surface text-on-surface placeholder:text-on-surface-disabled border border-outline rounded-md font-body text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {nameError ? (
            <span className="font-label text-label-md text-primary">{nameError}</span>
          ) : null}
        </label>
      </div>

      <div
        className={
          compactDesktop
            ? 'flex items-center justify-between pt-gutter-sm border-t border-outline-variant'
            : 'bg-surface-card text-on-surface-card rounded-md p-gutter-md shadow-[0_4px_16px_rgba(43,33,28,0.06)] flex items-center justify-between gap-gutter-md'
        }
      >
        <span className="font-title text-title-lg text-on-surface">Total</span>
        <span className="font-headline text-headline-md text-on-surface tabular-nums">
          {formatRupiah(totalAmount)}
        </span>
      </div>
    </>
  )

  if (compactDesktop) {
    return (
      <div className="flex flex-col gap-gutter-md">
        {cartBody}
        {submitError ? (
          <p role="alert" className="font-label text-label-md text-primary text-pretty">
            {submitError}
          </p>
        ) : null}
        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="w-full min-h-touch-min px-gutter-md bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center shadow-[0_4px_12px_rgba(200,64,47,0.22)] hover:opacity-95 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {submitting ? 'Mengirim pesanan...' : 'Kirim Pesanan'}
        </button>
        <p className="font-body text-body-md text-on-surface-muted text-center flex items-center justify-center gap-gutter-xs">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            payments
          </span>
          <span>Bayar setelah makan</span>
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 min-h-0 overflow-y-auto px-page-margin md:px-gutter-lg pt-gutter-md pb-gutter-lg flex flex-col gap-gutter-md">
        {cartBody}
      </div>

      <footer className="shrink-0 bg-surface-card border-t border-outline-variant px-page-margin md:px-gutter-lg py-gutter-md shadow-[0_-4px_20px_rgba(43,33,28,0.08)] flex flex-col items-center gap-gutter-xs">
        {submitError ? (
          <p role="alert" className="w-full font-label text-label-md text-primary text-pretty">
            {submitError}
          </p>
        ) : null}
        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm shadow-[0_4px_12px_rgba(200,64,47,0.22)] hover:opacity-95 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {submitting ? 'Mengirim pesanan...' : 'Kirim Pesanan'}
        </button>
        <p className="font-body text-body-md text-on-surface-muted flex items-center gap-gutter-xs">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            payments
          </span>
          <span>Bayar setelah makan</span>
        </p>
      </footer>
    </div>
  )
}
