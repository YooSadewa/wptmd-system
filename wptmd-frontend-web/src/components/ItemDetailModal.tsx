import { useState } from 'react'
import type { CartItemTopping, MenuItem, Topping } from '../types/warung'
import { formatRupiah } from '../utils/format'
import { FoodImage } from './FoodImage'
import { QuantityStepper } from './QuantityStepper'

interface ItemDetailModalProps {
  menu: MenuItem | null
  toppings: Topping[]
  onClose: () => void
  onConfirm: (payload: {
    menu: MenuItem
    qty: number
    note: string
    toppings: CartItemTopping[]
  }) => void
}

export function ItemDetailModal(props: ItemDetailModalProps) {
  if (!props.menu) return null
  return <ItemDetailModalContent key={props.menu.id} {...props} menu={props.menu} />
}

function ItemDetailModalContent({
  menu,
  toppings,
  onClose,
  onConfirm,
}: Omit<ItemDetailModalProps, 'menu'> & { menu: MenuItem }) {
  const [toppingQty, setToppingQty] = useState<Record<number, number>>({})
  const [note, setNote] = useState('')
  const [portions, setPortions] = useState(1)

  const availableToppings = toppings.filter(
    (t) => !t.isHidden && t.isAvailable && menu.allowedToppingIds.includes(t.id),
  )

  const toppingTotal = availableToppings.reduce(
    (sum, t) => sum + t.price * (toppingQty[t.id] ?? 0),
    0,
  )
  const grandTotal = (menu.price + toppingTotal) * portions

  const handleSubmit = () => {
    const chosenToppings: CartItemTopping[] = availableToppings
      .filter((t) => (toppingQty[t.id] ?? 0) > 0)
      .map((t) => ({
        toppingId: t.id,
        name: t.name,
        price: t.price,
        qty: toppingQty[t.id] ?? 0,
      }))
    onConfirm({
      menu,
      qty: portions,
      note: note.trim(),
      toppings: chosenToppings,
    })
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end md:items-center justify-center">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-scrim/55 transition-opacity"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-item-title"
        className="relative z-10 w-full max-w-[390px] md:max-w-lg bg-surface-card text-on-surface-card rounded-t-xl md:rounded-lg shadow-[0_-8px_30px_rgba(43,33,28,0.18)] md:shadow-[0_16px_40px_rgba(43,33,28,0.25)] flex flex-col max-h-[92vh] overflow-hidden"
      >
        <div className="flex md:hidden justify-center pt-gutter-sm pb-gutter-xs">
          <span className="w-10 h-1.5 rounded-full bg-outline" />
        </div>

        <div className="overflow-y-auto px-page-margin md:px-gutter-lg pb-gutter-lg pt-0 md:pt-gutter-lg flex flex-col gap-gutter-md">
          <div className="relative">
            <FoodImage
              src={menu.photoUrl}
              alt={menu.name}
              className="w-full h-52 md:h-56 rounded-md object-cover"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail menu"
              className="absolute top-gutter-sm right-gutter-sm min-w-touch-min min-h-touch-min bg-surface-card text-on-surface rounded-full inline-flex items-center justify-center shadow-[0_2px_8px_rgba(43,33,28,0.16)] border border-outline-variant hover:bg-surface-muted cursor-pointer"
            >
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <header className="flex flex-col gap-gutter-xs">
            <div className="flex items-start justify-between gap-gutter-sm">
              <h2
                id="sheet-item-title"
                className="font-headline text-headline-md text-on-surface text-balance"
              >
                {menu.name}
              </h2>
              <span className="font-title text-title-lg text-on-surface tabular-nums shrink-0">
                {formatRupiah(menu.price)}
              </span>
            </div>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              {menu.description}
            </p>
          </header>

          {availableToppings.length > 0 ? (
            <>
              <hr className="border-outline-variant" />
              <div className="flex flex-col gap-gutter-sm">
                <h3 className="font-title text-title-md text-on-surface">Pilih Topping</h3>
                {availableToppings.map((topping) => (
                  <div
                    key={topping.id}
                    className="flex items-center justify-between gap-gutter-sm py-gutter-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface">{topping.name}</p>
                      <p className="font-body text-body-md text-on-surface-muted tabular-nums">
                        +{formatRupiah(topping.price)}
                      </p>
                    </div>
                    <QuantityStepper
                      label={`topping ${topping.name}`}
                      value={toppingQty[topping.id] ?? 0}
                      min={0}
                      max={10}
                      onChange={(next) =>
                        setToppingQty((prev) => ({ ...prev, [topping.id]: next }))
                      }
                    />
                  </div>
                ))}
              </div>
            </>
          ) : null}

          <hr className="border-outline-variant" />

          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-lg text-on-surface">Catatan</span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="absolute left-gutter-md text-on-surface-muted pointer-events-none flex items-center"
              >
                <span className="material-symbols-outlined text-[20px]">edit_note</span>
              </span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan (mis. tidak pedas)"
                className="min-h-touch-min w-full pl-11 pr-gutter-md py-gutter-sm bg-surface text-on-surface placeholder:text-on-surface-disabled border border-outline rounded-md font-body text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </label>
        </div>

        <footer className="border-t border-outline-variant bg-surface-card px-page-margin md:px-gutter-lg py-gutter-md flex flex-col md:flex-row md:items-center gap-gutter-sm md:gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-title text-title-md text-on-surface md:hidden">Jumlah Porsi</span>
            <QuantityStepper
              label="Jumlah porsi"
              value={portions}
              min={1}
              max={20}
              onChange={setPortions}
              compact
            />
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            className="w-full md:flex-1 min-h-touch-min px-gutter-md py-gutter-sm bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center shadow-[0_4px_12px_rgba(200,64,47,0.22)] hover:opacity-95 active:scale-[0.98] cursor-pointer"
          >
            <span className="tabular-nums">Tambah ke Keranjang · {formatRupiah(grandTotal)}</span>
          </button>
        </footer>
      </section>
    </div>
  )
}
