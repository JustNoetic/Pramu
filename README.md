# Panca Talent

Asesmen dan pengembangan talenta siswa Perhotelan SMK Negeri 1 Cisarua: Pancawaluya, kompetensi praktik, nilai rapor, prestasi, dan rekomendasi karier.
Rencana pengembangan: [docs/plan-panca-talent.md](docs/plan-panca-talent.md).

## Menjalankan

Butuh **Node.js 22.12+** ([nodejs.org](https://nodejs.org), versi LTS). Postgres **tidak** wajib.

- Windows: klik dua kali `run.bat`
- macOS/Linux: `./run.sh`
- atau: `npm start`

Script akan memasang dependensi, membuat `server/.env`, migrasi + seed database, lalu menjalankan API (`:3000`) dan web (`http://localhost:5173`, terbuka otomatis). Hentikan dengan `Ctrl+C`.

Tidak ada pendaftaran mandiri: admin membuat akun guru, guru membuat akun siswa (login dengan NIS). Akun baru wajib ganti kata sandi saat login pertama.

Akun admin demo (hanya PGlite): `admin@pancatalent.local` / `admin12345`.

## Database

- Default: **PGlite** (Postgres tertanam), data di `server/.data/`. Hapus folder itu untuk reset.
- Postgres sungguhan: isi `DATABASE_URL` di `server/.env`. Admin demo tidak dibuat; jalankan `npm run db:make-admin -- <email> [nama]` (mencetak kata sandi sementara; jalankan lagi untuk reset).

## Deploy (gratis: Vercel + Neon)

Vercel menyajikan client (CDN) dan API (fungsi serverless Hono) dari domain yang sama, jadi cookie sesi tetap first-party. Build: `npm run vercel-build` ([scripts/build-vercel.mjs](scripts/build-vercel.mjs)) → `.vercel/output`.

- Env di Vercel: `DATABASE_URL` (Neon **pooled**), `DATABASE_URL_UNPOOLED` (Neon **direct**, untuk migrasi), `JWT_SECRET` (≥32 karakter acak).
- Setiap deploy: migrasi otomatis; seed hanya bila database masih kosong.
- Admin pertama: `DATABASE_URL=<neon direct> npm run db:make-admin -- <email> [nama]` dari komputer lokal.
- Host Node biasa (non-serverless): `npm run build` lalu `NODE_ENV=production npm run start:prod`.

Detail arsitektur, skema, dan API: [project_map.md](project_map.md).
