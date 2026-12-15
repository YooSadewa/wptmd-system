import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useRef, useState } from 'react'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { useWarungStore } from '../../context/WarungStoreContext'
import { resolveApiUrl } from '../../utils/api'

export function AdminSettingsPage() {
  const { settings, updateSettings } = useWarungStore()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null)
  const [draftMerchantName, setDraftMerchantName] = useState<string | null>(null)
  const [draftNmid, setDraftNmid] = useState<string | null>(null)
  const [qrisMessage, setQrisMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [savingQris, setSavingQris] = useState(false)

  const merchantName = draftMerchantName ?? settings.qrisMerchantName
  const nmid = draftNmid ?? settings.qrisNmid
  const previewQris = previewObjectUrl ?? settings.qrisImageUrl ?? null

  const [oldPin, setOldPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [pinMessage, setPinMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [savingPin, setSavingPin] = useState(false)

  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl)
      }
    }
  }, [previewObjectUrl])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setSelectedFile(file)
    const objectUrl = URL.createObjectURL(file)
    setPreviewObjectUrl(objectUrl)
    setQrisMessage({
      type: 'ok',
      text: 'Pratinjau gambar diperbarui. Klik Simpan QRIS untuk menerapkan.',
    })
  }

  const handleSaveQris = async () => {
    setSavingQris(true)
    setQrisMessage(null)
    const res = await updateSettings({
      qrisMerchantName: merchantName,
      qrisNmid: nmid,
      qrisFile: selectedFile,
    })
    setSavingQris(false)
    if (!res.ok) {
      setQrisMessage({ type: 'err', text: res.error ?? 'Gagal menyimpan QRIS.' })
      return
    }
    setSelectedFile(null)
    setPreviewObjectUrl(null)
    setDraftMerchantName(null)
    setDraftNmid(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setQrisMessage({ type: 'ok', text: 'Pengaturan QRIS berhasil disimpan.' })
  }

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^\d{4}$/.test(newPin)) {
      setPinMessage({ type: 'err', text: 'PIN baru harus tepat 4 angka.' })
      return
    }
    if (newPin !== confirmPin) {
      setPinMessage({ type: 'err', text: 'Konfirmasi PIN baru tidak sama.' })
      return
    }

    setSavingPin(true)
    setPinMessage(null)
    const res = await updateSettings({
      oldPin,
      newPin,
      confirmPin,
    })
    setSavingPin(false)

    if (!res.ok) {
      setPinMessage({ type: 'err', text: res.error ?? 'Gagal memperbarui PIN.' })
      return
    }

    setOldPin('')
    setNewPin('')
    setConfirmPin('')
    setPinMessage({ type: 'ok', text: 'PIN penjual berhasil diperbarui.' })
  }

  const resolvedPreviewSrc =
    previewQris && previewQris.startsWith('blob:')
      ? previewQris
      : previewQris
        ? resolveApiUrl(previewQris)
        : null

  return (
    <AdminLayout pageTitle="Pengaturan">
      <header>
        <h1 className="font-headline text-headline-lg text-on-surface">Pengaturan</h1>
        <p className="font-body text-body-md text-on-surface-muted">
          Atur gambar QRIS statis dan PIN kasir untuk aplikasi penjual.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">
        {/* Left: Static QRIS */}
        <section className="bg-surface-card rounded-md p-gutter-lg border border-outline-variant shadow-[0_2px_10px_rgba(43,33,28,0.04)] flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-title text-title-lg text-on-surface">QRIS Statis Warung</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Gambar ini tampil di halaman tagihan pelanggan.
            </p>
          </div>

          <div className="w-48 h-48 mx-auto rounded-md bg-surface border-2 border-dashed border-outline flex flex-col items-center justify-center gap-gutter-xs p-gutter-md text-center">
            {resolvedPreviewSrc ? (
              <img
                src={resolvedPreviewSrc}
                alt="Preview QRIS"
                className="w-full h-full object-contain rounded-sm"
              />
            ) : (
              <>
                <QRCodeSVG
                  value={`00020101021126570011ID.CO.QRIS.WWW011893600000${nmid}`}
                  size={100}
                  bgColor="#FBF7F0"
                  fgColor="#2B211C"
                />
                <span className="font-label text-label-lg text-on-surface">{merchantName}</span>
                <span className="font-label text-label-md text-on-surface-muted">
                  NMID: {nmid}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-on-surface">Nama Merchant QRIS</span>
              <input
                type="text"
                value={merchantName}
                onChange={(e) => setDraftMerchantName(e.target.value)}
                className="min-h-touch-min w-full px-gutter-md bg-surface text-on-surface border border-outline rounded-sm font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-on-surface">NMID</span>
              <input
                type="text"
                value={nmid}
                onChange={(e) => setDraftNmid(e.target.value)}
                className="min-h-touch-min w-full px-gutter-md bg-surface text-on-surface border border-outline rounded-sm font-body text-body-md"
              />
            </label>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-col gap-gutter-sm">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-touch-min px-gutter-md bg-surface text-on-surface border border-outline rounded-sm font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs hover:bg-surface-muted cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                upload
              </span>
              <span>Unggah Gambar QRIS</span>
            </button>
            <button
              type="button"
              disabled={savingQris}
              onClick={() => void handleSaveQris()}
              className="w-full min-h-touch-min px-gutter-md bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {savingQris ? 'Menyimpan...' : 'Simpan QRIS'}
            </button>
            {qrisMessage ? (
              <p
                className={`font-label text-label-md text-center ${
                  qrisMessage.type === 'ok' ? 'text-success' : 'text-primary'
                }`}
              >
                {qrisMessage.text}
              </p>
            ) : null}
          </div>
        </section>

        {/* Right: Change Seller PIN */}
        <section className="bg-surface-card rounded-md p-gutter-lg border border-outline-variant shadow-[0_2px_10px_rgba(43,33,28,0.04)] flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-title text-title-lg text-on-surface">Ubah PIN Penjual</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Gunakan 4 angka yang mudah diingat pemilik warung.
            </p>
          </div>

          <form onSubmit={(e) => void handleSavePin(e)} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-on-surface">PIN Lama</span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={oldPin}
                onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Masukkan PIN lama"
                className="min-h-touch-min w-full px-gutter-md bg-surface text-on-surface border border-outline rounded-sm font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-on-surface">PIN Baru (4 angka)</span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Contoh: 5678"
                className="min-h-touch-min w-full px-gutter-md bg-surface text-on-surface border border-outline rounded-sm font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-on-surface">Konfirmasi PIN Baru</span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Ulangi PIN baru"
                className="min-h-touch-min w-full px-gutter-md bg-surface text-on-surface border border-outline rounded-sm font-body text-body-md"
              />
            </label>

            {pinMessage ? (
              <p
                className={`font-label text-label-md ${
                  pinMessage.type === 'ok' ? 'text-success' : 'text-primary'
                }`}
              >
                {pinMessage.text}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={savingPin}
              className="w-full min-h-touch-min px-gutter-md bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {savingPin ? 'Menyimpan...' : 'Simpan PIN'}
            </button>
          </form>
        </section>
      </div>
    </AdminLayout>
  )
}
