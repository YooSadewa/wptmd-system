import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useWarungStore } from '../../context/WarungStoreContext'

export function AdminLoginPage() {
  const [email, setEmail] = useState('admin@makdewa.id')
  const [password, setPassword] = useState('makdewa123')
  const [error, setError] = useState('')
  const { settings, loginAdmin } = useWarungStore()
  const navigate = useNavigate()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setError('Email dan kata sandi wajib diisi.')
      return
    }
    setError('')
    loginAdmin()
    navigate('/admin/tables')
  }

  return (
    <div className="min-h-screen w-full bg-surface flex items-center justify-center p-gutter-md md:p-gutter-lg">
      <main className="w-full max-w-md bg-surface-card text-on-surface rounded-md border border-outline-variant shadow-[0_4px_16px_rgba(43,33,28,0.06)] p-gutter-lg flex flex-col gap-gutter-lg">
        <header className="flex flex-col gap-gutter-xs">
          <span className="self-start px-gutter-sm py-gutter-xs bg-accent-container text-on-accent-container rounded-sm font-label text-label-md">
            Panel Admin
          </span>
          <h1 className="font-headline text-headline-md text-on-surface mt-gutter-xs">
            Masuk Sistem Warung
          </h1>
          <p className="font-body text-body-md text-on-surface-muted">{settings.warungName}</p>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-on-surface">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@makdewa.id"
              className="min-h-touch-min w-full px-gutter-md bg-surface text-on-surface border border-outline rounded-sm font-body text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-on-surface">Kata Sandi</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="min-h-touch-min w-full px-gutter-md bg-surface text-on-surface border border-outline rounded-sm font-body text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          {error ? <p className="font-label text-label-md text-primary">{error}</p> : null}

          <button
            type="submit"
            className="w-full min-h-touch-min px-gutter-lg bg-primary text-on-primary rounded-md font-label text-label-lg inline-flex items-center justify-center hover:opacity-95 active:scale-[0.99] cursor-pointer"
          >
            Masuk
          </button>
        </form>
      </main>
    </div>
  )
}
