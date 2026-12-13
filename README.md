# Sistem Pemesanan Warung (WPTMD)

Implementasi sistem pemesanan warung dine-in sesuai [implementation-plan-warung.md](./implementation-plan-warung.md).

## Struktur Proyek

- `wptmd-backend/` — Backend REST API & queue worker (NestJS + TypeScript)
- `wptmd-frontend-web/` — Web pelanggan & admin mobile-first (React + Vite + TypeScript)
- `wptmd-frontend-flutter/` — Aplikasi Android penjual (`wptmd_seller`, Flutter)

## Versi Framework & Runtime

| Komponen | Versi |
| --- | --- |
| Node.js | `v24.22.1` |
| npm | `11.19.1` |
| NestJS (`@nestjs/core`) | `12.6.3` |
| React (`react`) | `19.3.1` |
| Vite (`vite`) | `8.4.2` |
| Flutter | `3.47.4` (channel `stable`) |
| Dart SDK | `3.13.3` |

## Menjalankan Starter Kit Secara Lokal

### Backend (`wptmd-backend`)

```bash
cd wptmd-backend
npm run start:dev
```

### Web (`wptmd-frontend-web`)

```bash
cd wptmd-frontend-web
npm run dev
```

### Mobile (`wptmd-frontend-flutter`)

```bash
cd wptmd-frontend-flutter
flutter run
```
