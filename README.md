# Pramu

Matching karier perhotelan untuk lulusan SMK Perhotelan, berdasarkan nilai rapor mapel.

## Menjalankan

Butuh **Node.js 22.12+** ([nodejs.org](https://nodejs.org), versi LTS). Postgres **tidak** wajib.

- Windows: klik dua kali `run.bat`
- macOS/Linux: `./run.sh`
- atau: `npm start`

Script akan memasang dependensi, membuat `server/.env`, migrasi + seed database, lalu menjalankan API (`:3000`) dan web (`http://localhost:5173`, terbuka otomatis). Hentikan dengan `Ctrl+C`.

Akun admin demo: `admin@pramu.local` / `admin12345`. Akun siswa: daftar lewat halaman **Daftar**.

## Database

- Default: **PGlite** (Postgres tertanam), data di `server/.data/`. Hapus folder itu untuk reset.
- Postgres sungguhan: isi `DATABASE_URL` di `server/.env` (admin demo tidak dibuat; pakai `npm run db:make-admin -- <email>`).

## Deploy (gratis: Render + Neon)

Satu web service Render menyajikan API dan hasil build client dari origin yang sama (cookie sesi tetap first-party). Konfigurasi di [render.yaml](render.yaml).

- Build: `npm ci --include=dev && npm run build` · Start: `npm run start:prod`
- Saat start (`NODE_ENV=production`): migrasi otomatis; seed hanya bila database masih kosong.
- Env: `DATABASE_URL` (Neon, koneksi langsung/non-pooled), `JWT_SECRET` (dibuat Render), `NODE_ENV=production`.
- Admin: daftar di situs, lalu di Neon SQL Editor: `UPDATE users SET role = 'admin' WHERE email = '<email>';`
- Paket gratis Render tidur setelah ±15 menit tanpa akses; buka pertama bisa butuh ±1 menit.

Detail arsitektur, skema, dan API: [project_map.md](project_map.md).
