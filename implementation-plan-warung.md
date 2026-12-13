# Implementation Plan — Sistem Pemesanan Warung (v1.0)

## 0. Instruksi untuk AI CLI

- Dokumen ini adalah sumber kebenaran. Jika ada yang tidak jelas atau bertentangan, tanyakan dulu.
- Kerjakan satu fase per sesi, urut. Berhenti setelah fase selesai dan laporkan hasil tesnya.
- Jangan menambah fitur di luar scope.
- Jangan membuat commit pertama; Thio yang membuatnya.
- Pakai versi stabil terbaru dari tiap framework, dan catat versinya di `README.md`.
- Teks antarmuka berbahasa Indonesia. Nama kode, tabel, dan kolom berbahasa Inggris.

## 1. Konteks dan scope

Warung UMKM, dine-in. Pelanggan scan QR di meja, memesan lewat web, lalu umumnya membayar sesudah makan. Penjual adalah orang tua yang kurang terbiasa dengan teknologi, memakai aplikasi Android (Samsung A55, Android 14+).

**Di luar scope v1.0:** takeaway, Midtrans/QRIS dinamis (rencana versi berikutnya), buka/tutup warung, input pesanan oleh penjual, pisah/gabung tagihan, stok berbasis jumlah, printer, bot WhatsApp, deployment ke hosting.

Pelanggan tanpa HP dilayani dengan nota kertas di luar sistem, sehingga tidak masuk rekap.

## 2. Tech stack

| Bagian | Pilihan |
| --- | --- |
| Backend | NestJS (TypeScript) |
| Database | PostgreSQL (via Prisma ORM) |
| Web pelanggan dan admin | React + Vite (TypeScript), mobile-first |
| Aplikasi penjual | Flutter (Android) |
| Auth aplikasi & admin | Bearer token di NestJS (disimpan di PostgreSQL) untuk aplikasi penjual; cookie `HttpOnly` untuk sesi admin & kepemilikan tagihan |
| Notifikasi | Firebase Cloud Messaging lewat queue berbasis PostgreSQL (`pg-boss`) di NestJS |
| Paket Flutter | Riverpod, dio, flutter_secure_storage, firebase_messaging, flutter_local_notifications |

Struktur repo tunggal:

```
/wptmd-backend           NestJS (REST API + queue worker)
/wptmd-frontend-web      React + Vite (Web pelanggan dan admin)
/wptmd-frontend-flutter  Flutter (Aplikasi penjual)
implementation-plan-warung.md
README.md
```

## 3. Aturan bisnis

1. **Tagihan (bill) melekat pada perangkat di sebuah meja.** Perangkat yang sama menambah ke tagihannya yang masih terbuka. HP lain yang scan meja yang sama mendapat tagihan baru. Satu meja boleh punya beberapa tagihan terbuka. Rombongan yang ingin satu nota memesan dari satu HP.
2. Kepemilikan tagihan disimpan di cookie HttpOnly per meja. Setelah tagihan ditutup, pesanan berikutnya membuat tagihan baru.
3. Status pesanan: `pending` → `accepted` → `delivered`, atau `pending` → `rejected`.
4. Status tagihan: `open` → `closed`, atau `void` jika semua pesanannya ditolak/dibatalkan dan belum ada pembayaran.
5. Total tagihan = jumlah item yang tidak dibatalkan pada pesanan `accepted` dan `delivered`. Sisa = total − jumlah pembayaran.
6. Pembayaran boleh dicatat sebelum selesai makan tanpa menutup tagihan. Tambahan berikutnya muncul sebagai sisa.
7. Tagihan hanya bisa ditutup jika sisa ≤ 0 dan tidak ada pesanan `pending`. Sisa negatif ditampilkan sebagai kembalian.
8. Topping dan minuman tidak disediakan bebas di meja; semuanya dipesan lewat sistem. Topping boleh dipesan tanpa menu.
9. Harga dan nama disalin ke item pesanan saat dipesan. Perubahan harga hanya berlaku untuk pesanan baru.
10. Server menghitung semua harga dan menolak item yang habis atau disembunyikan.
11. Uang disimpan sebagai integer rupiah. Zona waktu `Asia/Jakarta`.
12. QRIS statis: penjual mengecek uang masuk di aplikasi merchant sebelum mencatat pembayaran. Screenshot pelanggan bukan bukti.

## 4. Kebutuhan fungsional

**Pelanggan (web)**

- FR-01 Scan QR meja membuka menu dengan nomor meja terisi otomatis.
- FR-02 Melihat menu per kategori, harga, dan status habis.
- FR-03 Memilih menu, topping, jumlah, dan catatan, serta mengubah keranjang.
- FR-04 Mengisi nama dan mengirim pesanan tanpa akun.
- FR-05 Memesan tambahan, termasuk topping atau minuman saja.
- FR-06 Melihat status pesanan dan total tagihannya.
- FR-07 Melihat QRIS warung beserta sisa yang harus dibayar, dan menyimpan gambarnya.

**Penjual (aplikasi)**

- FR-08 Login dengan PIN dan tetap masuk.
- FR-09 Menerima notifikasi bersuara saat ada pesanan baru.
- FR-10 Menerima atau menolak pesanan, lalu menandai sudah diantar.
- FR-11 Membatalkan item yang salah atau tidak bisa dipenuhi.
- FR-12 Melihat daftar tagihan terbuka (nomor meja, nama, sisa).
- FR-13 Mencatat pembayaran cash atau QRIS, lalu menutup tagihan.
- FR-14 Menambah, mengubah, dan menyembunyikan menu, kategori, dan topping beserta harganya.
- FR-15 Menandai menu atau topping habis/ada.
- FR-16 Melihat rekap harian, dipisah cash dan QRIS.

**Admin (web, Thio)**

- FR-17 Mengelola meja serta membuat dan mencetak QR.
- FR-18 Mengatur gambar QRIS dan PIN penjual.

## 5. Kebutuhan non-fungsional

- NFR-01 Orang tua bisa memproses pesanan dan mengubah menu sendiri setelah latihan singkat.
- NFR-02 Halaman menu terbuka di bawah 3 detik pada 4G.
- NFR-03 Pesanan muncul di HP penjual dalam 10 detik saat internet normal.
- NFR-04 Token QR acak, total dihitung server, batas percobaan PIN dan pesanan, HTTPS saat produksi.
- NFR-05 Kiriman ganda tidak membuat dua pesanan.
- NFR-06 Catatan kertas sebagai cadangan jika sistem bermasalah.
- NFR-07 Backup database harian (diaktifkan saat deployment).
- NFR-08 Web jalan di Chrome dan Safari HP; APK jalan di Android 14+.
- NFR-09 Aplikasi memberi tahu jika ada versi baru.

## 6. Skema database

Semua tabel punya `id`, `created_at`, `updated_at`.

| Tabel | Kolom |
| --- | --- |
| users | name, email (nullable, unique), password (nullable), pin_hash (nullable), role (`admin`, `seller`) |
| tables | number (unique), qr_token (unique, acak), is_active |
| categories | name, sort_order, is_hidden |
| menus | category_id, name, price, photo_path (nullable), is_available, is_hidden |
| toppings | name, price, is_available, is_hidden |
| menu_topping | menu_id, topping_id (unique berpasangan) |
| bills | public_id (UUID), table_id, device_token_hash, customer_name, status, closed_at (nullable) |
| orders | bill_id, status, note, idempotency_key (unique), accepted_at, delivered_at |
| order_items | order_id, parent_item_id (nullable), menu_id (nullable), topping_id (nullable), name_snapshot, price_snapshot, qty, note, cancelled_at |
| payments | bill_id, method (`cash`, `qris_static`), amount, recorded_by, paid_at |
| device_tokens | user_id, fcm_token (unique) |
| settings | key (unique), value |

Ketentuan `order_items`:

- Tepat satu dari `menu_id` atau `topping_id` terisi.
- Topping milik sebuah menu memakai `parent_item_id`. Topping yang dipesan sendiri tidak punya induk.
- `qty` adalah jumlah total baris itu. Subtotal = `qty × price_snapshot`.
- Membatalkan item induk ikut membatalkan toppingnya.

## 7. Rute web & endpoint pendukung

**Rute halaman (`wptmd-frontend-web`):**

| Path | Fungsi |
| --- | --- |
| `/m/{qr_token}` | Menu dan keranjang pelanggan |
| `/m/{qr_token}/bill` | Status pesanan, total, dan QRIS |
| `/admin/login` | Login admin (email + password) |
| `/admin/tables` | Kelola meja dan cetak QR |
| `/admin/settings` | Gambar QRIS dan PIN penjual |

**Endpoint API web (`wptmd-backend`, prefix `/api/v1`, memakai cookie `HttpOnly`):**

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/public/m/{qr_token}` | Data meja, kategori, menu, topping aktif |
| POST | `/public/m/{qr_token}/orders` | Kirim pesanan (dengan idempotency key; set cookie tagihan) |
| GET | `/public/m/{qr_token}/bill` | Status, total, QRIS (hanya pemilik cookie) |
| POST | `/admin/login` | Login admin (email + password, set cookie sesi `HttpOnly`) |
| POST | `/admin/logout` | Logout admin |
| GET/POST/PATCH/DELETE | `/admin/tables` | Kelola meja dan data QR |
| GET/PUT | `/admin/settings` | Gambar QRIS dan PIN penjual |

Halaman status pelanggan melakukan polling tiap 5–10 detik.

## 8. API aplikasi penjual

Prefix `/api/v1`. Semua butuh token kecuali login dan versi.

| Method | Path | Fungsi |
| --- | --- | --- |
| POST | `/auth/pin` | Login PIN, mengembalikan token |
| GET | `/app-version` | Versi terbaru dan tautan APK |
| POST | `/device-tokens` | Simpan token FCM |
| GET | `/orders?status=pending,accepted` | Pesanan aktif |
| PATCH | `/orders/{id}` | accept, reject, deliver |
| POST | `/order-items/{id}/cancel` | Batalkan item |
| GET | `/bills?status=open` | Tagihan terbuka |
| GET | `/bills/{id}` | Rincian tagihan |
| POST | `/bills/{id}/payments` | Catat pembayaran |
| POST | `/bills/{id}/close` | Tutup tagihan |
| GET/POST/PATCH | `/categories`, `/menus`, `/toppings` | Kelola menu; sembunyikan lewat `is_hidden` |
| GET | `/reports/daily?date=` | Rekap per metode bayar, berdasarkan `paid_at` |

Perubahan status yang tidak sah dibalas 409.

## 9. UX aplikasi penjual

- Tiga tab: **Pesanan**, **Tagihan**, **Menu**. Rekap bisa dibuka dari tab Tagihan.
- Tombol besar dengan label kata. Nomor meja ditampilkan besar.
- Pesanan terlama di atas.
- Konfirmasi untuk tolak, batalkan, tutup tagihan, dan ubah harga.
- Ubah harga menampilkan format rupiah sebelum disimpan.
- Foto menu opsional dari kamera, dikompres sebelum diunggah.
- Tampilkan peringatan jelas saat koneksi putus.
- Minta izin notifikasi, pakai channel dengan suara khusus. Selama aplikasi terbuka, ulangi bunyi sampai pesanan diproses.
- Ambil ulang data saat aplikasi dibuka, dan polling tiap 10 detik selama di layar.

## 10. Fase pengerjaan

### Fase 1 — Fondasi
- [ ] Siapkan `/wptmd-backend` (NestJS, Prisma, PostgreSQL), `/wptmd-frontend-web` (React + Vite), dan `/wptmd-frontend-flutter` (Flutter)
- [ ] Migration, model, relasi, seeder contoh
- [ ] Login admin, CRUD meja, cetak QR, pengaturan QRIS dan PIN

**Selesai jika:** migration dan seeder jalan dari nol, QR membuka meja yang benar.

### Fase 2 — Web pelanggan
- [ ] Menu, topping, keranjang, kirim pesanan
- [ ] Logika tagihan per perangkat, idempotency, rate limit
- [ ] Halaman status, total, QRIS

**Selesai jika:** tes membuktikan dua HP di satu meja mendapat dua tagihan, kiriman ganda hanya membuat satu pesanan, dan harga dari browser diabaikan.

### Fase 3 — API penjual
- [ ] Auth PIN, pesanan, tagihan, pembayaran, menu, rekap
- [ ] Integration/E2E test untuk semua aturan di bagian 3

**Selesai jika:** semua tes lulus, termasuk bayar di awal lalu menambah pesanan.

### Fase 4 — Aplikasi Flutter
- [ ] Login, tab Pesanan, tab Tagihan, rekap
- [ ] Tab Menu dengan habis/ada
- [ ] Alamat API lewat `--dart-define=API_BASE_URL`

**Selesai jika:** satu pesanan bisa diproses dari scan sampai tagihan ditutup.

### Fase 5 — Notifikasi dan penyelesaian
- [ ] FCM, queue worker (`pg-boss`), suara, cek versi
- [ ] Build APK release dan uji di Samsung A55

**Selesai jika:** HP berbunyi saat layar mati dan aplikasi di latar belakang.

Proyek Firebase dan file kredensialnya disiapkan Thio. Kredensial tidak boleh masuk repo.

## 11. Skenario uji utama

- Dua HP di meja yang sama memesan bersamaan.
- Menu habis atau harga berubah saat masih ada di keranjang.
- Pesanan ditolak, atau item dibatalkan setelah dibayar.
- Pesan topping saja sebagai tambahan.
- Tombol kirim ditekan dua kali.
- Internet putus di HP penjual.
