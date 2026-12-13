import { QRCodeSVG } from 'qrcode.react'
import { useRef, useState } from 'react'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { useWarungStore } from '../../context/WarungStoreContext'

export function AdminSettingsPage() {
  const { settings, updateSettings } = useWarungStore()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [previewQris, setPreviewQris] = useState<string | undefined>(settings.qrisImageDataUrl)
  const [qrisMessage, setQrisMessage] = useState('')

  const [oldPin, setOldPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [pinMessage, setPinMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewQris(reader.result)
        setQrisMessage('Pratinjau gambar diperbarui. Klik Simpan QRIS untuk menerapkan.')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSaveQris = () => {
    updateSettings({ qrisImageDataUrl: previewQris })
    setQrisMessage('Gambar QRIS berhasil disimpan.')
  }

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault()
    if (oldPin !== settings.sellerPinMasked) {
      setPinMessage({ type: 'err', text: 'PIN lama tidak sesuai.' })
      return
    }
    if (!/^\d{4}$/.test(newPin)) {
      setPinMessage({ type: 'err', text: 'PIN baru harus tepat 4 angka.' })
      return
    }
    if (newPin !== confirmPin) {
      setPinMessage({ type: 'err', text: 'Konfirmasi PIN baru tidak sama.' })
      return
    }
    updateSettings({ sellerPinMasked: newPin })
    setOldPin('')
    setNewPin('')
    setConfirmPin('')
    setPinMessage({ type: 'ok', text: 'PIN penjual berhasil diperbarui.' })
  }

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
            {previewQris ? (
              <img
                src={previewQris}
                alt="Preview QRIS"
                className="w-full h-full object-contain rounded-sm"
              />
            ) : (
              <>
                <QRCodeSVG
                  value={`00020101021126570011ID.CO.QRIS.WWW011893600000${settings.qrisNmid}`}
                  size={100}
                  bgColor="#FBF7F0"
                  fgColor="#2B211C"
                />
                <span className="font-label text-label-lg text-on-surface">
                  {settings.qrisMerchantName}
                </span>
                <span className="font-label text-label-md text-on-surface-muted">
                  NMID: {settings.qrisNmid}
                </span>
              </>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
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
              onClick={handleSaveQris}
              className="w-full min-h-touch-min px-gutter-md bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center hover:opacity-95 cursor-pointer"
            >
              Simpan QRIS
            </button>
            {qrisMessage ? (
              <p className="font-label text-label-md text-success text-center">{qrisMessage}</p>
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

          <form onSubmit={handleSavePin} className="flex flex-col gap-gutter-md">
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
              className="w-full min-h-touch-min px-gutter-md bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center hover:opacity-95 cursor-pointer"
            >
              Simpan PIN
            </button>
          </form>
        </section>
      </div>
    </AdminLayout>
  )
}
