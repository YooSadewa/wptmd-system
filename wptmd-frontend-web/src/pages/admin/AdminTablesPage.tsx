import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { useWarungStore } from '../../context/WarungStoreContext'
import type { TableRecord } from '../../types/warung'

export function AdminTablesPage() {
  const {
    tables,
    tablesLoading,
    tablesError,
    addTable,
    toggleTableActive,
    regenerateTableToken,
    deleteTable,
  } = useWarungStore()

  const [addModalOpen, setAddModalOpen] = useState(false)
  const [newTableNumber, setNewTableNumber] = useState('')
  const [addError, setAddError] = useState('')
  const [addSubmitting, setAddSubmitting] = useState(false)

  const [actionError, setActionError] = useState('')
  const [qrPreviewTable, setQrPreviewTable] = useState<TableRecord | null>(null)
  const [regenConfirmTable, setRegenConfirmTable] = useState<TableRecord | null>(null)
  const [deleteConfirmTable, setDeleteConfirmTable] = useState<TableRecord | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const num = parseInt(newTableNumber, 10)
    setAddSubmitting(true)
    const result = await addTable(num)
    setAddSubmitting(false)
    if (!result.ok) {
      setAddError(result.error ?? 'Gagal menambahkan meja.')
      return
    }
    setNewTableNumber('')
    setAddError('')
    setAddModalOpen(false)
  }

  const handleToggleActive = async (table: TableRecord) => {
    setActionError('')
    setBusyId(table.id)
    const res = await toggleTableActive(table.id, !table.isActive)
    setBusyId(null)
    if (!res.ok) setActionError(res.error ?? 'Gagal mengubah status meja.')
  }

  const handleRegenerateConfirm = async () => {
    if (!regenConfirmTable) return
    setActionError('')
    setBusyId(regenConfirmTable.id)
    const res = await regenerateTableToken(regenConfirmTable.id)
    setBusyId(null)
    if (!res.ok) setActionError(res.error ?? 'Gagal membuat ulang token.')
    setRegenConfirmTable(null)
  }

  const handleDeleteConfirm = async () => {
    if (!deleteConfirmTable) return
    setActionError('')
    setBusyId(deleteConfirmTable.id)
    const res = await deleteTable(deleteConfirmTable.id)
    setBusyId(null)
    if (!res.ok) setActionError(res.error ?? 'Gagal menghapus meja.')
    setDeleteConfirmTable(null)
  }

  return (
    <AdminLayout pageTitle="Meja">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-md md:text-headline-lg text-on-surface">
            Daftar Meja
          </h1>
          <p className="font-body text-body-md text-on-surface-muted hidden md:block">
            Kelola token QR dan status aktif tiap meja.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAddError('')
            setAddModalOpen(true)
          }}
          className="w-full sm:w-auto min-h-touch-min px-gutter-md bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs shrink-0 hover:opacity-95 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add
          </span>
          <span>Tambah Meja</span>
        </button>
      </header>

      {tablesError || actionError ? (
        <p className="px-gutter-md py-gutter-sm bg-primary-container text-on-primary-container rounded-sm font-label text-label-md">
          {actionError || tablesError}
        </p>
      ) : null}

      {tablesLoading && tables.length === 0 ? (
        <div className="bg-surface-card rounded-md p-gutter-lg border border-outline-variant text-center font-body text-body-md text-on-surface-muted">
          Memuat daftar meja...
        </div>
      ) : tables.length === 0 ? (
        <div className="bg-surface-card rounded-md p-gutter-lg border border-outline-variant text-center font-body text-body-md text-on-surface-muted">
          Belum ada meja terdaftar. Klik Tambah Meja untuk membuat meja pertama.
        </div>
      ) : (
        <>
          {/* Mobile Stacked Cards (< md) */}
          <section className="md:hidden flex flex-col gap-gutter-sm">
            {tables.map((table) => (
              <article
                key={table.id}
                className="bg-surface-card rounded-md p-gutter-md border border-outline-variant shadow-[0_2px_8px_rgba(43,33,28,0.04)] flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div>
                    <h2 className="font-title text-title-lg text-on-surface">Meja {table.number}</h2>
                    <p className="font-body text-body-md text-on-surface-muted tabular-nums">
                      {table.qrToken}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={table.isActive}
                    disabled={busyId === table.id}
                    onClick={() => void handleToggleActive(table)}
                    className={`min-h-[36px] px-gutter-sm rounded-full font-label text-label-md cursor-pointer disabled:opacity-60 ${
                      table.isActive
                        ? 'bg-success text-on-success'
                        : 'bg-surface-disabled text-on-surface-disabled'
                    }`}
                  >
                    {table.isActive ? 'Aktif' : 'Nonaktif'}
                  </button>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() => setQrPreviewTable(table)}
                    className="w-full min-h-touch-min bg-surface text-on-surface border border-outline rounded-sm font-label text-label-lg cursor-pointer"
                  >
                    Lihat QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegenConfirmTable(table)}
                    className="w-full min-h-touch-min bg-surface text-primary border border-outline rounded-sm font-label text-label-lg cursor-pointer"
                  >
                    Buat Ulang Token
                  </button>
                  {(table.billCount ?? 0) === 0 ? (
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmTable(table)}
                      className="w-full min-h-touch-min bg-surface text-on-surface-muted border border-outline rounded-sm font-label text-label-lg cursor-pointer"
                    >
                      Hapus Meja
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </section>

          {/* Tablet & Desktop Table (md+) */}
          <div className="hidden md:block bg-surface-card rounded-md border border-outline-variant shadow-[0_2px_10px_rgba(43,33,28,0.04)] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface border-b border-outline-variant">
                <tr>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-muted">
                    Meja
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-muted">
                    Token QR
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-muted">
                    Status
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-muted text-right">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {tables.map((table) => (
                  <tr key={table.id}>
                    <td className="px-gutter-md py-gutter-sm font-title text-title-md text-on-surface">
                      Meja {table.number}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-body text-body-md text-on-surface-muted tabular-nums">
                      {table.qrToken}
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={table.isActive}
                        disabled={busyId === table.id}
                        onClick={() => void handleToggleActive(table)}
                        className={`min-h-[36px] px-gutter-sm rounded-full font-label text-label-md cursor-pointer disabled:opacity-60 ${
                          table.isActive
                            ? 'bg-success text-on-success'
                            : 'bg-surface-disabled text-on-surface-disabled'
                        }`}
                      >
                        {table.isActive ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </td>
                    <td className="px-gutter-md py-gutter-sm text-right">
                      <div className="inline-flex items-center gap-gutter-sm">
                        <button
                          type="button"
                          onClick={() => setQrPreviewTable(table)}
                          className="min-h-[40px] px-gutter-sm bg-surface text-on-surface border border-outline rounded-sm font-label text-label-md hover:bg-surface-muted cursor-pointer"
                        >
                          Lihat QR
                        </button>
                        <button
                          type="button"
                          onClick={() => setRegenConfirmTable(table)}
                          className="min-h-[40px] px-gutter-sm bg-surface text-primary border border-outline rounded-sm font-label text-label-md hover:bg-primary-container cursor-pointer"
                        >
                          Buat Ulang Token
                        </button>
                        {(table.billCount ?? 0) === 0 ? (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmTable(table)}
                            className="min-h-[40px] px-gutter-sm bg-surface text-on-surface-muted border border-outline rounded-sm font-label text-label-md hover:bg-surface-muted cursor-pointer"
                          >
                            Hapus
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Modal: Tambah Meja */}
      {addModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-page-margin">
          <div
            aria-hidden="true"
            onClick={() => setAddModalOpen(false)}
            className="absolute inset-0 bg-scrim/55"
          />
          <form
            onSubmit={(e) => void handleAddSubmit(e)}
            className="relative z-10 w-full max-w-sm bg-surface-card rounded-lg p-gutter-lg shadow-xl flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-md text-on-surface">Tambah Meja</h2>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-on-surface">Nomor Meja</span>
              <input
                type="number"
                min={1}
                value={newTableNumber}
                onChange={(e) => setNewTableNumber(e.target.value)}
                placeholder="Contoh: 7"
                className="min-h-touch-min w-full px-gutter-md bg-surface text-on-surface border border-outline rounded-sm font-body text-body-md"
              />
            </label>
            {addError ? <p className="font-label text-label-md text-primary">{addError}</p> : null}
            <div className="flex gap-gutter-sm">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="flex-1 min-h-touch-min bg-surface text-on-surface border border-outline rounded-md font-label text-label-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={addSubmitting}
                className="flex-1 min-h-touch-min bg-primary text-on-primary rounded-md font-label text-label-lg disabled:opacity-60 cursor-pointer"
              >
                {addSubmitting ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Modal: Lihat QR */}
      {qrPreviewTable ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-page-margin">
          <div
            aria-hidden="true"
            onClick={() => setQrPreviewTable(null)}
            className="absolute inset-0 bg-scrim/55"
          />
          <div className="relative z-10 w-full max-w-sm bg-surface-card rounded-lg p-gutter-lg shadow-xl flex flex-col items-center text-center gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">
              Meja {qrPreviewTable.number}
            </h2>
            <div className="p-gutter-md bg-surface rounded-md border border-outline-variant">
              <QRCodeSVG
                value={`${window.location.origin}/m/${qrPreviewTable.qrToken}`}
                size={180}
                bgColor="#FBF7F0"
                fgColor="#2B211C"
              />
            </div>
            <p className="font-body text-body-md text-on-surface-muted tabular-nums">
              Token: {qrPreviewTable.qrToken}
            </p>
            <div className="w-full flex flex-col gap-gutter-xs">
              <Link
                to={`/m/${qrPreviewTable.qrToken}`}
                className="w-full min-h-touch-min px-gutter-md bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center"
              >
                Buka Halaman Pelanggan
              </Link>
              <button
                type="button"
                onClick={() => setQrPreviewTable(null)}
                className="w-full min-h-touch-min px-gutter-md bg-surface text-on-surface border border-outline rounded-md font-label text-label-lg cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal: Konfirmasi Buat Ulang Token */}
      {regenConfirmTable ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-page-margin">
          <div
            aria-hidden="true"
            onClick={() => setRegenConfirmTable(null)}
            className="absolute inset-0 bg-scrim/55"
          />
          <div className="relative z-10 w-full max-w-sm bg-surface-card rounded-lg p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">
              Buat Ulang Token Meja {regenConfirmTable.number}?
            </h2>
            <p className="font-body text-body-md text-on-surface-muted">
              QR lama di meja tidak akan berlaku lagi setelah token baru dibuat.
            </p>
            <div className="flex gap-gutter-sm">
              <button
                type="button"
                onClick={() => setRegenConfirmTable(null)}
                className="flex-1 min-h-touch-min bg-surface text-on-surface border border-outline rounded-md font-label text-label-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleRegenerateConfirm()}
                className="flex-1 min-h-touch-min bg-primary text-on-primary rounded-md font-label text-label-lg cursor-pointer"
              >
                Ya, Buat Ulang
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal: Konfirmasi Hapus Meja */}
      {deleteConfirmTable ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-page-margin">
          <div
            aria-hidden="true"
            onClick={() => setDeleteConfirmTable(null)}
            className="absolute inset-0 bg-scrim/55"
          />
          <div className="relative z-10 w-full max-w-sm bg-surface-card rounded-lg p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">
              Hapus Meja {deleteConfirmTable.number}?
            </h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Meja dan QR token miliknya akan dihapus permanen.
            </p>
            <div className="flex gap-gutter-sm">
              <button
                type="button"
                onClick={() => setDeleteConfirmTable(null)}
                className="flex-1 min-h-touch-min bg-surface text-on-surface border border-outline rounded-md font-label text-label-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteConfirm()}
                className="flex-1 min-h-touch-min bg-primary text-on-primary rounded-md font-label text-label-lg cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminLayout>
  )
}
