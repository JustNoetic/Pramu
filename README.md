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

Detail arsitektur, skema, dan API: [project_map.md](project_map.md).
