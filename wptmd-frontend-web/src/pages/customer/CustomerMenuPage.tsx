import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CartContent } from '../../components/CartContent'
import { CustomerHeader } from '../../components/CustomerHeader'
import { FoodImage } from '../../components/FoodImage'
import { ItemDetailModal } from '../../components/ItemDetailModal'
import { useWarungStore } from '../../context/WarungStoreContext'
import { INITIAL_MENUS, INITIAL_TOPPINGS } from '../../data/mockData'
import type {
  Category,
  MenuItem,
  PublicMenuResponse,
  Topping,
} from '../../types/warung'
import { ApiError, apiRequest, resolveApiUrl } from '../../utils/api'
import { getCartItemUnitTotal } from '../../utils/billing'
import { formatRupiah } from '../../utils/format'

export function CustomerMenuPage() {
  const { qrToken = 'MDW-M04-9X1Q' } = useParams()
  const navigate = useNavigate()
  const {
    settings: fallbackSettings,
    getCartForTable,
    getCustomerName,
    setCustomerName,
    addToCart,
    updateCartItemQty,
    submitCustomerOrder,
  } = useWarungStore()

  const [loadedState, setLoadedState] = useState<{
    token: string
    data: PublicMenuResponse | null
    errorStatus: number | null
    errorMessage: string | null
  } | null>(null)

  const loadMenu = useCallback(async () => {
    try {
      const res = await apiRequest<PublicMenuResponse>(
        `/public/m/${encodeURIComponent(qrToken)}`,
      )
      setLoadedState({
        token: qrToken,
        data: res,
        errorStatus: null,
        errorMessage: null,
      })
    } catch (err) {
      if (err instanceof ApiError) {
        setLoadedState({
          token: qrToken,
          data: null,
          errorStatus: err.status,
          errorMessage: err.message,
        })
      } else {
        setLoadedState({
          token: qrToken,
          data: null,
          errorStatus: 0,
          errorMessage: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.',
        })
      }
    }
  }, [qrToken])

  useEffect(() => {
    let active = true
    apiRequest<PublicMenuResponse>(`/public/m/${encodeURIComponent(qrToken)}`)
      .then((res) => {
        if (!active) return
        setLoadedState({
          token: qrToken,
          data: res,
          errorStatus: null,
          errorMessage: null,
        })
      })
      .catch((err: unknown) => {
        if (!active) return
        if (err instanceof ApiError) {
          setLoadedState({
            token: qrToken,
            data: null,
            errorStatus: err.status,
            errorMessage: err.message,
          })
        } else {
          setLoadedState({
            token: qrToken,
            data: null,
            errorStatus: 0,
            errorMessage: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.',
          })
        }
      })
    return () => {
      active = false
    }
  }, [qrToken])

  const tableLoading = loadedState?.token !== qrToken
  const publicData = loadedState?.token === qrToken ? loadedState.data : null
  const errorStatus = loadedState?.token === qrToken ? loadedState.errorStatus : null
  const errorMessage = loadedState?.token === qrToken ? loadedState.errorMessage : null

  const table = publicData?.table
  const warungSettings = publicData?.warung ?? fallbackSettings

  const categories: Category[] = useMemo(() => {
    if (!publicData) return []
    return publicData.categories
      .map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.name.trim().toLowerCase(),
        sortOrder: c.sortOrder,
        isHidden: false,
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder)
  }, [publicData])

  const toppings: Topping[] = useMemo(() => {
    if (!publicData) return []
    const descByName = new Map(INITIAL_TOPPINGS.map((t) => [t.name, t.description]))
    return publicData.toppings.map((t) => ({
      id: t.id,
      name: t.name,
      description: descByName.get(t.name) ?? '',
      price: t.price,
      isAvailable: t.isAvailable,
      isHidden: false,
    }))
  }, [publicData])

  const menus: MenuItem[] = useMemo(() => {
    if (!publicData) return []
    const categorySlugById = new Map(categories.map((c) => [c.id, c.slug]))
    const sampleByName = new Map(INITIAL_MENUS.map((m) => [m.name, m]))
    return publicData.menus.map((m) => {
      const sample = sampleByName.get(m.name)
      return {
        id: m.id,
        categoryId: m.categoryId,
        categorySlug: categorySlugById.get(m.categoryId) ?? 'makanan',
        name: m.name,
        description: sample?.description ?? '',
        price: m.price,
        photoUrl: m.photoPath ? resolveApiUrl(m.photoPath) : sample?.photoUrl,
        isAvailable: m.isAvailable,
        isHidden: false,
        allowedToppingIds: m.allowedToppingIds,
      }
    })
  }, [publicData, categories])

  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null)
  const [detailMenu, setDetailMenu] = useState<MenuItem | null>(null)
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false)
  const [submittingOrder, setSubmittingOrder] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const cartItems = getCartForTable(qrToken)
  const customerName = getCustomerName(qrToken)

  const activeCategory = useMemo(() => {
    if (categories.length === 0) return null
    return categories.find((c) => c.id === selectedCategoryId) ?? categories[0]
  }, [categories, selectedCategoryId])

  const isToppingCategory = activeCategory?.slug === 'topping'

  const visibleMenus = useMemo(() => {
    if (!activeCategory || isToppingCategory) return []
    return menus.filter((m) => !m.isHidden && m.categoryId === activeCategory.id)
  }, [menus, activeCategory, isToppingCategory])

  const visibleToppings = useMemo(
    () => toppings.filter((t) => !t.isHidden),
    [toppings],
  )

  const totalCount = cartItems.reduce((sum, item) => sum + item.qty, 0)
  const totalPrice = cartItems.reduce(
    (sum, item) => sum + getCartItemUnitTotal(item) * item.qty,
    0,
  )

  if (tableLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-page-margin">
        <p className="font-body text-body-md text-on-surface-muted">Memuat menu meja...</p>
      </div>
    )
  }

  if (errorStatus !== null && errorStatus !== 404) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-page-margin">
        <div className="max-w-sm w-full bg-surface-card rounded-md p-gutter-lg border border-outline-variant shadow-[0_4px_16px_rgba(43,33,28,0.06)] text-center flex flex-col items-center gap-gutter-md">
          <div className="w-16 h-16 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
            <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
              wifi_off
            </span>
          </div>
          <h1 className="font-headline text-headline-md text-on-surface">Gagal memuat menu</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            {errorMessage ?? 'Tidak dapat terhubung ke server.'}
          </p>
          <button
            type="button"
            onClick={() => void loadMenu()}
            className="w-full min-h-touch-min px-gutter-lg bg-primary text-on-primary rounded-md font-label text-label-lg cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    )
  }

  if (!table || !table.isActive) {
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

  const handleQuickAddMenu = (menu: MenuItem) => {
    if (!menu.isAvailable) return
    if (menu.allowedToppingIds.length > 0) {
      setDetailMenu(menu)
      return
    }
    setSubmitError('')
    addToCart(qrToken, {
      kind: 'menu',
      menuId: menu.id,
      name: menu.name,
      photoUrl: menu.photoUrl,
      basePrice: menu.price,
      qty: 1,
      note: '',
      toppings: [],
    })
  }

  const handleAddStandaloneTopping = (toppingId: number) => {
    const topping = toppings.find((t) => t.id === toppingId)
    if (!topping || !topping.isAvailable) return
    setSubmitError('')
    addToCart(qrToken, {
      kind: 'topping',
      toppingId: topping.id,
      name: topping.name,
      basePrice: topping.price,
      qty: 1,
      note: '',
      toppings: [],
    })
  }

  const handleOrderSubmit = async () => {
    if (submittingOrder) return
    setSubmitError('')
    setSubmittingOrder(true)
    const result = await submitCustomerOrder(qrToken)
    setSubmittingOrder(false)
    if (result.ok) {
      setIsMobileCartOpen(false)
      navigate(`/m/${encodeURIComponent(qrToken)}/bill`)
      return
    }
    setSubmitError(result.error ?? 'Gagal mengirim pesanan.')
    if (result.status === 409 || result.status === 400) {
      void loadMenu()
    }
  }

  const categoryHeading =
    activeCategory?.slug === 'makanan'
      ? 'Menu Makanan'
      : activeCategory?.slug === 'minuman'
        ? 'Menu Minuman'
        : activeCategory?.slug === 'topping'
          ? 'Topping Tambahan'
          : (activeCategory?.name ?? 'Menu')

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <CustomerHeader
        warungName={warungSettings.warungName}
        tableNumber={table.number}
        billLink={`/m/${encodeURIComponent(qrToken)}/bill`}
        hasActiveBill={Boolean(publicData?.hasActiveBill)}
      />

      {/* Mobile & Tablet Category Chips (< lg) */}
      <div className="lg:hidden sticky top-[76px] z-10 bg-surface/95 backdrop-blur-sm border-b border-outline-variant px-page-margin md:px-gutter-lg py-gutter-sm overflow-x-auto no-scrollbar">
        <nav aria-label="Kategori menu" className="flex items-center gap-gutter-sm">
          {categories.map((cat) => {
            const active = activeCategory?.id === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`min-h-touch-min px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg inline-flex items-center justify-center whitespace-nowrap transition-colors duration-120 cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-card text-on-surface border border-outline-variant shadow-[0_2px_6px_rgba(43,33,28,0.04)] hover:bg-surface-muted'
                }`}
              >
                {cat.name}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Main Content Container */}
      <div className="max-w-[1200px] w-full mx-auto px-page-margin md:px-gutter-lg py-gutter-md lg:py-gutter-lg flex flex-col lg:flex-row items-start gap-gutter-lg flex-1 pb-28 lg:pb-gutter-lg">
        {/* Desktop Left Category List (lg+) */}
        <aside className="hidden lg:block w-48 shrink-0 sticky top-24">
          <nav aria-label="Kategori menu" className="flex flex-col gap-gutter-xs">
            {categories.map((cat) => {
              const active = activeCategory?.id === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`min-h-touch-min px-gutter-md rounded-md font-label text-label-lg text-left inline-flex items-center transition-colors duration-120 cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-card text-on-surface border border-outline-variant hover:bg-surface-muted'
                  }`}
                >
                  {cat.name}
                </button>
              )
            })}
          </nav>
        </aside>

        {/* Menu List / Grid */}
        <main className="flex-1 min-w-0 w-full flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-on-surface">{categoryHeading}</h2>

          {isToppingCategory ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
              {visibleToppings.map((topping) => (
                <article
                  key={topping.id}
                  className={`rounded-md p-gutter-md flex items-center lg:flex-col lg:items-stretch justify-between gap-gutter-md ${
                    topping.isAvailable
                      ? 'bg-surface-card text-on-surface-card shadow-[0_4px_16px_rgba(43,33,28,0.06)]'
                      : 'bg-surface-disabled text-on-surface-disabled border border-outline-variant'
                  }`}
                >
                  <div className="min-w-0">
                    <h3 className="font-title text-title-lg">{topping.name}</h3>
                    <p
                      className={`font-body text-body-md mt-gutter-xs ${
                        topping.isAvailable ? 'text-on-surface-muted' : 'text-on-surface-disabled'
                      }`}
                    >
                      {topping.description}
                    </p>
                    <span className="font-title text-title-md tabular-nums mt-gutter-xs inline-block">
                      {formatRupiah(topping.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!topping.isAvailable}
                    onClick={() => handleAddStandaloneTopping(topping.id)}
                    className={`shrink-0 min-h-touch-min px-gutter-md py-gutter-sm rounded-md font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs ${
                      topping.isAvailable
                        ? 'bg-primary text-on-primary shadow-[0_2px_8px_rgba(200,64,47,0.18)] hover:opacity-95 cursor-pointer'
                        : 'bg-outline-variant text-on-surface-disabled cursor-not-allowed'
                    }`}
                  >
                    {topping.isAvailable ? (
                      <>
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          add
                        </span>
                        <span>Tambah</span>
                      </>
                    ) : (
                      <span>Habis</span>
                    )}
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
              {visibleMenus.map((menu) => (
                <article
                  key={menu.id}
                  aria-disabled={!menu.isAvailable}
                  onClick={() => menu.isAvailable && setDetailMenu(menu)}
                  className={`min-w-0 rounded-md p-gutter-md flex md:flex-row lg:flex-col items-center lg:items-stretch justify-between gap-gutter-md transition-shadow ${
                    menu.isAvailable
                      ? 'bg-surface-card text-on-surface-card shadow-[0_4px_16px_rgba(43,33,28,0.06)] hover:shadow-[0_6px_20px_rgba(43,33,28,0.10)] cursor-pointer'
                      : 'bg-surface-disabled text-on-surface-disabled border border-outline-variant'
                  }`}
                >
                  <div className="flex lg:flex-col items-center lg:items-stretch gap-gutter-md lg:gap-gutter-sm flex-1 min-w-0">
                    <FoodImage
                      src={menu.photoUrl}
                      alt={menu.name}
                      className={`w-20 h-20 lg:w-full lg:h-36 rounded-sm object-cover shrink-0 ${
                        !menu.isAvailable ? 'opacity-50 grayscale' : ''
                      }`}
                    />

                    <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                      <div className="flex items-start justify-between gap-gutter-xs">
                        <div className="min-w-0">
                          <h3 className="font-title text-title-lg">{menu.name}</h3>
                          <p
                            className={`font-body text-body-md text-pretty mt-gutter-xs ${
                              menu.isAvailable
                                ? 'text-on-surface-muted'
                                : 'text-on-surface-disabled'
                            }`}
                          >
                            {menu.description}
                          </p>
                        </div>
                        {!menu.isAvailable ? (
                          <span
                            role="status"
                            className="shrink-0 px-gutter-sm py-gutter-xs bg-surface-muted text-on-surface-muted rounded-sm font-label text-label-md inline-flex items-center"
                          >
                            Habis
                          </span>
                        ) : null}
                      </div>

                      <div className="flex lg:hidden items-center justify-between gap-gutter-sm pt-gutter-xs">
                        <span className="font-title text-title-md tabular-nums">
                          {formatRupiah(menu.price)}
                        </span>
                        <button
                          type="button"
                          disabled={!menu.isAvailable}
                          onClick={(e) => {
                            e.stopPropagation()
                            handleQuickAddMenu(menu)
                          }}
                          className={`min-h-touch-min px-gutter-md py-gutter-sm rounded-md font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs ${
                            menu.isAvailable
                              ? 'bg-primary text-on-primary shadow-[0_2px_8px_rgba(200,64,47,0.18)] hover:opacity-95 cursor-pointer'
                              : 'bg-outline-variant text-on-surface-disabled cursor-not-allowed'
                          }`}
                        >
                          {menu.isAvailable ? (
                            <>
                              <span
                                className="material-symbols-outlined text-[20px]"
                                aria-hidden="true"
                              >
                                add
                              </span>
                              <span>Tambah</span>
                            </>
                          ) : (
                            <span>Habis</span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Desktop Card Footer */}
                  <div className="hidden lg:flex flex-col gap-gutter-sm pt-gutter-xs">
                    <span className="font-title text-title-md tabular-nums">
                      {formatRupiah(menu.price)}
                    </span>
                    <button
                      type="button"
                      disabled={!menu.isAvailable}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleQuickAddMenu(menu)
                      }}
                      className={`w-full min-h-touch-min px-gutter-md rounded-md font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs ${
                        menu.isAvailable
                          ? 'bg-primary text-on-primary shadow-[0_2px_8px_rgba(200,64,47,0.18)] hover:opacity-95 cursor-pointer'
                          : 'bg-outline-variant text-on-surface-disabled cursor-not-allowed'
                      }`}
                    >
                      {menu.isAvailable ? (
                        <>
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            add
                          </span>
                          <span>Tambah</span>
                        </>
                      ) : (
                        <span>Habis</span>
                      )}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>

        {/* Desktop Persistent Right Cart Panel (lg+) */}
        <aside
          aria-label="Keranjang pesanan"
          className="hidden lg:flex w-80 shrink-0 sticky top-24 bg-surface-card rounded-md p-gutter-md shadow-[0_4px_16px_rgba(43,33,28,0.06)] border border-outline-variant flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">Keranjang</h2>
            <span className="px-gutter-sm py-gutter-xs bg-accent-container text-on-accent-container rounded-full font-label text-label-md tabular-nums">
              {totalCount} item
            </span>
          </div>

          <CartContent
            tableNumber={table.number}
            items={cartItems}
            customerName={customerName}
            onCustomerNameChange={(name) => setCustomerName(qrToken, name)}
            onUpdateQty={(id, nextQty) => {
              setSubmitError('')
              updateCartItemQty(qrToken, id, nextQty)
            }}
            onSubmitOrder={handleOrderSubmit}
            submitting={submittingOrder}
            submitError={submitError}
            compactDesktop
          />
        </aside>
      </div>

      {/* Mobile & Tablet Sticky Bottom Cart Bar (< lg) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 px-page-margin pb-gutter-md pt-gutter-sm bg-surface/95 backdrop-blur-sm border-t border-outline-variant">
        <div className="max-w-[760px] mx-auto">
          <button
            type="button"
            onClick={() => setIsMobileCartOpen(true)}
            className="w-full min-h-touch-min px-gutter-lg py-gutter-sm bg-primary text-on-primary rounded-md font-label text-label-lg flex items-center justify-center gap-gutter-sm shadow-[0_-4px_20px_rgba(43,33,28,0.12)] hover:opacity-95 active:scale-[0.99] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              shopping_bag
            </span>
            <span className="tabular-nums">
              {totalCount > 0
                ? `Lihat Keranjang · ${totalCount} item · ${formatRupiah(totalPrice)}`
                : 'Lihat Keranjang · Kosong'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Fullscreen / Tablet Slide-Over Cart Drawer */}
      {isMobileCartOpen ? (
        <div className="lg:hidden fixed inset-0 z-40 flex justify-end">
          <div
            aria-hidden="true"
            onClick={() => setIsMobileCartOpen(false)}
            className="hidden md:block absolute inset-0 bg-scrim/50"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            className="relative z-10 w-full md:max-w-sm bg-surface md:bg-surface-card h-full max-h-dvh flex flex-col overflow-hidden shadow-[-8px_0_30px_rgba(43,33,28,0.2)]"
          >
            <header className="shrink-0 bg-surface/95 md:bg-surface-card border-b border-outline-variant px-page-margin md:px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setIsMobileCartOpen(false)}
                  aria-label="Kembali ke menu"
                  className="md:hidden min-w-touch-min min-h-touch-min bg-surface-card text-on-surface rounded-full inline-flex items-center justify-center shadow-[0_2px_8px_rgba(43,33,28,0.08)] border border-outline-variant hover:bg-surface-muted cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                    arrow_back
                  </span>
                </button>
                <h2 id="cart-drawer-title" className="font-headline text-headline-md text-on-surface">
                  Keranjang
                </h2>
              </div>

              <div className="flex items-center gap-gutter-xs">
                <span className="px-gutter-md py-gutter-xs bg-accent text-on-accent rounded-full font-label text-label-md inline-flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    table_restaurant
                  </span>
                  <span>Meja {table.number}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobileCartOpen(false)}
                  aria-label="Tutup keranjang"
                  className="hidden md:inline-flex min-w-touch-min min-h-touch-min bg-surface text-on-surface rounded-full items-center justify-center border border-outline-variant cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
            </header>

            <CartContent
              tableNumber={table.number}
              items={cartItems}
              customerName={customerName}
              onCustomerNameChange={(name) => setCustomerName(qrToken, name)}
              onUpdateQty={(id, nextQty) => {
                setSubmitError('')
                updateCartItemQty(qrToken, id, nextQty)
              }}
              onSubmitOrder={handleOrderSubmit}
              onChooseMenu={() => setIsMobileCartOpen(false)}
              submitting={submittingOrder}
              submitError={submitError}
            />
          </aside>
        </div>
      ) : null}

      {/* Item Detail Modal / Bottom Sheet */}
      <ItemDetailModal
        menu={detailMenu}
        toppings={toppings}
        onClose={() => setDetailMenu(null)}
        onConfirm={({ menu, qty, note, toppings: chosenToppings }) => {
          setSubmitError('')
          addToCart(qrToken, {
            kind: 'menu',
            menuId: menu.id,
            name: menu.name,
            photoUrl: menu.photoUrl,
            basePrice: menu.price,
            qty,
            note,
            toppings: chosenToppings,
          })
          setDetailMenu(null)
        }}
      />
    </div>
  )
}
