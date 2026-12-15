# Sistem Pemesanan Warung (WPTMD)

Implementasi sistem pemesanan warung dine-in sesuai [implementation-plan-warung.md](./implementation-plan-warung.md).

## Struktur Proyek

- `wptmd-backend/` — Backend REST API & queue worker (NestJS + Prisma + PostgreSQL, TypeScript)
- `wptmd-frontend-web/` — Web pelanggan & admin mobile-first (React + Vite + TypeScript)
- `wptmd-frontend-flutter/` — Aplikasi Android penjual (`wptmd_seller`, Flutter)

## Versi Framework & Runtime

| Komponen | Versi |
| --- | --- |
| Node.js | `v24.22.1` |
| npm | `11.19.1` |
| NestJS (`@nestjs/core`) | `12.6.3` |
| Prisma (`prisma` / `@prisma/client`) | `7.10.1` |
| React (`react`) | `19.3.1` |
| Vite (`vite`) | `8.4.2` |
| Flutter | `3.47.4` (channel `stable`) |
| Dart SDK | `3.13.3` |

## Setup & Menjalankan Secara Lokal

### 1. Backend (`wptmd-backend`)

Salin `.env.example` menjadi `.env`, lalu sesuaikan `DATABASE_URL` ke PostgreSQL lokal Anda:

```bash
cd wptmd-backend
cp .env.example .env
npm run prisma:generate
npm run db:migrate
npm run db:seed
npm run start:dev
```

Akun default seeder untuk development:
- Admin web (`/admin/login`): `admin@makdewa.id` / `makdewa123`
- PIN penjual default: `1234`

### 2. Web (`wptmd-frontend-web`)

Dev server Vite sudah mem-proxy `/api` dan `/uploads` ke `http://localhost:3000`:

```bash
cd wptmd-frontend-web
npm run dev
```

### 3. Mobile (`wptmd-frontend-flutter`)

```bash
cd wptmd-frontend-flutter
flutter run
```
