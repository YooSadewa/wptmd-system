import { useState } from 'react'
import { Link, Navigate, NavLink, useNavigate } from 'react-router-dom'
import { useWarungStore } from '../../context/WarungStoreContext'

interface AdminLayoutProps {
  pageTitle: string
  children: React.ReactNode
}

export function AdminLayout({ pageTitle, children }: AdminLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { isAdminLoggedIn, isAdminChecking, logoutAdmin } = useWarungStore()
  const navigate = useNavigate()

  if (isAdminChecking) {
    return (
      <div className="min-h-screen w-full bg-surface flex items-center justify-center p-gutter-md">
        <p className="font-body text-body-md text-on-surface-muted">Memeriksa sesi admin...</p>
      </div>
    )
  }

  if (!isAdminLoggedIn) {
    return <Navigate to="/admin/login" replace />
  }

  const handleLogout = async () => {
    await logoutAdmin()
    navigate('/admin/login')
  }

  const navItems = [
    { to: '/admin/tables', icon: 'table_restaurant', label: 'Meja' },
    { to: '/admin/tables/print', icon: 'qr_code_2', label: 'Cetak QR' },
    { to: '/admin/settings', icon: 'settings', label: 'Pengaturan' },
  ]

  return (
    <div className="min-h-screen w-full bg-surface flex flex-col lg:flex-row">
      {/* Mobile / Tablet Top Bar (< lg) */}
      <header className="lg:hidden sticky top-0 z-20 bg-surface-card border-b border-outline-variant px-page-margin md:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm no-print">
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu"
            className="min-w-touch-min min-h-touch-min bg-surface border border-outline rounded-sm inline-flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              menu
            </span>
          </button>
          <span className="font-title text-title-lg text-on-surface">Admin Mak Dewa</span>
        </div>
        <span className="px-gutter-sm py-gutter-xs bg-primary-container text-on-primary-container rounded-sm font-label text-label-md">
          {pageTitle}
        </span>
      </header>

      {/* Mobile / Tablet Slide-over Drawer */}
      {drawerOpen ? (
        <div className="lg:hidden fixed inset-0 z-40 flex no-print">
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-scrim/50"
          />
          <aside className="relative z-10 w-64 bg-surface-card min-h-screen p-gutter-md flex flex-col justify-between shadow-xl">
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between px-gutter-sm">
                <div>
                  <p className="font-title text-title-lg text-on-surface">Admin Mak Dewa</p>
                  <p className="font-label text-label-md text-on-surface-muted">
                    Pengaturan Sistem
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup menu"
                  className="min-w-touch-min min-h-touch-min inline-flex items-center justify-center rounded-full hover:bg-surface"
                >
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
              <nav aria-label="Menu Admin" className="flex flex-col gap-gutter-xs">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `min-h-touch-min px-gutter-md rounded-sm font-label text-label-lg inline-flex items-center gap-gutter-sm ${
                        isActive
                          ? 'bg-primary-container text-on-primary-container'
                          : 'text-on-surface-muted hover:bg-surface'
                      }`
                    }
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="min-h-touch-min px-gutter-md rounded-sm text-on-surface-muted hover:bg-surface font-label text-label-lg inline-flex items-center gap-gutter-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                logout
              </span>
              <span>Keluar</span>
            </button>
          </aside>
        </div>
      ) : null}

      {/* Desktop Fixed Left Sidebar (lg+) */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-surface-card border-r border-outline-variant flex-col justify-between p-gutter-md min-h-screen sticky top-0 no-print">
        <div className="flex flex-col gap-gutter-lg">
          <div className="px-gutter-sm py-gutter-xs">
            <Link to="/" className="font-title text-title-lg text-on-surface block">
              Admin Mak Dewa
            </Link>
            <p className="font-label text-label-md text-on-surface-muted">Pengaturan Sistem</p>
          </div>
          <nav aria-label="Menu Admin" className="flex flex-col gap-gutter-xs">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end
                className={({ isActive }) =>
                  `min-h-touch-min px-gutter-md rounded-sm font-label text-label-lg inline-flex items-center gap-gutter-sm ${
                    isActive
                      ? 'bg-primary-container text-on-primary-container'
                      : 'text-on-surface-muted hover:bg-surface'
                  }`
                }
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="min-h-touch-min px-gutter-md rounded-sm text-on-surface-muted hover:bg-surface font-label text-label-lg inline-flex items-center gap-gutter-sm cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            logout
          </span>
          <span>Keluar</span>
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <main className="flex-1 p-page-margin md:p-gutter-lg max-w-6xl w-full mx-auto flex flex-col gap-gutter-md">
          {children}
        </main>
      </div>
    </div>
  )
}
