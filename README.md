# Panca Talent

Aplikasi asesmen dan pengembangan talenta siswa Perhotelan **SMK Negeri 1 Cisarua** — mencakup penilaian Pancawaluya, kompetensi praktik, nilai rapor, prestasi, verifikasi guru, dan rekomendasi karier.

Panduan ini dirancang agar mudah diikuti langkah demi langkah, baik untuk mencoba di komputer lokal maupun memasang aplikasi di **server sendiri** (VPS / server sekolah) atau **cloud gratis (Vercel + Neon)**.

---

## Daftar Isi

1. [Prasyarat](#1-prasyarat)
2. [Menjalankan di Komputer Lokal (Cepat)](#2-menjalankan-di-komputer-lokal-cepat)
3. [Panduan Instalasi di Server Sendiri (VPS / Server Sekolah)](#3-panduan-instalasi-di-server-sendiri-vps--server-sekolah)
4. [Deploy Cloud Gratis (Vercel + Neon)](#4-deploy-cloud-gratis-vercel--neon)
5. [Langkah Pertama Setelah Aplikasi Berjalan](#5-langkah-pertama-setelah-aplikasi-berjalan)
6. [Pemecahan Masalah Umum](#6-pemecahan-masalah-umum)
7. [Referensi Perintah & Dokumentasi Teknis](#7-referensi-perintah--dokumentasi-teknis)

---

## 1. Prasyarat

Sebelum mulai, pastikan perangkat atau server sudah memiliki:

- **Node.js versi 22.12 atau lebih baru** (disarankan versi LTS) — unduh di [nodejs.org](https://nodejs.org)
- **PostgreSQL** (versi 14+ disarankan) — unduh di [postgresql.org](https://www.postgresql.org/download/)
- **Git** (untuk mengunduh kode proyek, opsional jika menyalin folder langsung)

Cek versi di terminal / PowerShell:

```bash
node -v   # contoh: v22.12.0 atau lebih baru
npm -v
```

---

## 2. Menjalankan di Komputer Lokal (Cepat)

Cocok untuk uji coba atau pengembangan di komputer sendiri.

1. **Pastikan layanan PostgreSQL sudah menyala.**
   - **Windows:** buka **Services** (`Win + R` → ketik `services.msc`) lalu pastikan layanan `postgresql-x64-...` berstatus **Running**.
   - **macOS/Linux:** pastikan service `postgresql` aktif (`sudo systemctl status postgresql`).

2. **Siapkan konfigurasi `server/.env` (opsional pada percobaan pertama).**
   - Salin `server/.env.example` menjadi `server/.env`, lalu sesuaikan `DATABASE_URL` dengan username dan password PostgreSQL lokal Anda:
     ```env
     DATABASE_URL=postgres://postgres:PASSWORD_ANDA@localhost:5432/panca_talent
     PORT=3000
     JWT_SECRET=
     ```
   - Jika `server/.env` belum ada saat menjalankan script, `run.bat` akan membuatnya otomatis dari `server/.env.example` dengan `JWT_SECRET` acak.

3. **Jalankan aplikasi:**
   - **Windows:** klik dua kali **`run.bat`**
   - **macOS / Linux:** jalankan `./run.sh`
   - **Atau lewat terminal:** `npm start`

   Script akan otomatis:
   - memasang seluruh dependensi (`npm install`),
   - memeriksa koneksi ke PostgreSQL (dan membuat database `panca_talent` otomatis jika belum ada),
   - menjalankan migrasi tabel dan mengisi data awal kurikulum/karier,
   - menyalakan API (`http://localhost:3000/api`) dan tampilan web (`http://localhost:5173`, terbuka otomatis di browser).

   Tekan **`Ctrl + C`** di jendela terminal untuk menghentikan aplikasi.

4. **Buat akun admin pertama** (buka terminal baru di folder proyek):
   ```bash
   npm run db:make-admin -- admin@sekolah.sch.id "Admin Sekolah"
   ```
   Catat kata sandi sementara yang muncul di layar, lalu login di `http://localhost:5173`.

---

## 3. Panduan Instalasi di Server Sendiri (VPS / Server Sekolah)

Bagian ini memandu pemasangan untuk pemakaian nyata (produksi) pada server Linux (misalnya Ubuntu 22.04 / 24.04). Pada mode produksi, satu server Node.js menyajikan **tampilan web sekaligus API** pada domain/port yang sama.

### Langkah 1 — Pasang Node.js 22+, PostgreSQL, dan Git

```bash
sudo apt update
sudo apt install -y git curl postgresql postgresql-contrib
```

Pasang Node.js 22 LTS (via NodeSource):

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # pastikan >= v22.12.0
```

Pastikan PostgreSQL menyala otomatis saat server dinyalakan ulang:

```bash
sudo systemctl enable --now postgresql
```

### Langkah 2 — Buat User & Database PostgreSQL

Buat user khusus dan database `panca_talent` di PostgreSQL (ganti `GANTI_PASSWORD_KUAT` dengan kata sandi yang aman):

```bash
sudo -u postgres psql -c "CREATE USER panca_user WITH PASSWORD 'GANTI_PASSWORD_KUAT';"
sudo -u postgres psql -c "CREATE DATABASE panca_talent OWNER panca_user;"
```

### Langkah 3 — Unduh Kode & Pasang Dependensi

Pilih folder instalasi, misalnya `/opt/panca-talent`:

```bash
sudo mkdir -p /opt/panca-talent
sudo chown "$USER:$USER" /opt/panca-talent
git clone <URL_REPO_GITHUB_ANDA> /opt/panca-talent
cd /opt/panca-talent
npm ci
```

### Langkah 4 — Buat & Isi File `server/.env`

Salin template konfigurasi:

```bash
cp server/.env.example server/.env
```

Buat `JWT_SECRET` acak (minimal 32 karakter):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Buka `server/.env` (`nano server/.env`) dan isi sesuai data dari Langkah 2:

```env
DATABASE_URL=postgres://panca_user:GANTI_PASSWORD_KUAT@localhost:5432/panca_talent
PORT=3000
JWT_SECRET=TEMPEL_HASIL_RANDOM_HEX_DI_SINI
NODE_ENV=production
```

Amankan izin file `.env` agar tidak bisa dibaca sembarang user di server:

```bash
chmod 600 server/.env
```

### Langkah 5 — Build Frontend

Kompilasi aplikasi web (React/Vite) ke folder `client/dist`:

```bash
npm run build
```

### Langkah 6 — Migrasi Database, Seed Awal, & Buat Akun Admin Pertama

Jalankan migrasi skema dan isi data referensi awal (mata pelajaran, kemampuan, karier, instrumen asesmen):

```bash
npm run db:migrate
npm run db:seed
```

> **Info:** Saat server berjalan dengan `NODE_ENV=production`, aplikasi juga otomatis menjalankan migrasi saat startup dan hanya mengisi seed bila tabel karier masih kosong — jadi perubahan data yang dibuat admin tidak akan tertimpa saat restart.

Buat akun admin pertama:

```bash
npm run db:make-admin -- admin@smkn1cisarua.sch.id "Admin Panca Talent"
```

Simpan kata sandi sementara yang tercetak di terminal (wajib diganti saat login pertama).

### Langkah 7 — Uji Jalan Server Produksi

Coba jalankan secara manual terlebih dahulu untuk memastikan tidak ada error:

```bash
set -a && source server/.env && set +a
NODE_ENV=production npm run start:prod
```

Jika berhasil, akan muncul pesan:

```text
App: http://localhost:3000 (Postgres)
```

Tekan `Ctrl + C` untuk berhenti, lalu lanjutkan ke Langkah 8 agar aplikasi berjalan terus di latar belakang.

### Langkah 8 — Jalankan Terus di Latar Belakang (`systemd`)

Buat file layanan systemd agar aplikasi otomatis berjalan saat server menyala dan otomatis restart jika terjadi kendala:

```bash
sudo nano /etc/systemd/system/panca-talent.service
```

Isi dengan konfigurasi berikut (sesuaikan `User` dengan akun Linux Anda, cek dengan `whoami`):

```ini
[Unit]
Description=Panca Talent Web & API Server
After=network.target postgresql.service

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/panca-talent
EnvironmentFile=/opt/panca-talent/server/.env
Environment=NODE_ENV=production
ExecStart=/usr/bin/npm run start:prod
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Aktifkan dan jalankan layanan:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now panca-talent
sudo systemctl status panca-talent
```

Untuk melihat log aplikasi sewaktu-waktu:

```bash
journalctl -u panca-talent -f
```

### Langkah 9 — Pasang Reverse Proxy + HTTPS (Sangat Disarankan)

> **Penting:** Pada mode produksi (`NODE_ENV=production`), cookie sesi login menggunakan flag `Secure`. Artinya browser **mewajibkan HTTPS** (kecuali saat diakses lewat `http://localhost`). Jika server diakses lewat domain sekolah atau IP jaringan, pasang reverse proxy HTTPS seperti **Caddy** atau **Nginx + Certbot**.

Contoh paling praktis menggunakan **Caddy** (sertifikat SSL Let's Encrypt otomatis):

```bash
sudo apt install -y caddy
sudo nano /etc/caddy/Caddyfile
```

Isi `Caddyfile`:

```caddyfile
talenta.smkn1cisarua.sch.id {
    reverse_proxy localhost:3000
}
```

Muat ulang Caddy:

```bash
sudo systemctl reload caddy
```

Aplikasi kini bisa diakses aman melalui `https://talenta.smkn1cisarua.sch.id`!

### Memperbarui Aplikasi di Server (Saat Ada Update Kode)

```bash
cd /opt/panca-talent
git pull
npm ci
npm run build
sudo systemctl restart panca-talent
```

*(Migrasi database baru akan dijalankan otomatis oleh server saat restart.)*

---

## 4. Deploy Cloud Gratis (Vercel + Neon)

Jika tidak ingin mengelola VPS sendiri, aplikasi siap dideploy ke **Vercel** (web + API serverless) dan **Neon** (PostgreSQL cloud gratis).

1. **Buat database di [Neon](https://neon.tech)** (pilih region **AWS Singapore / `ap-southeast-1`** agar dekat dan cepat).
2. Salin dua connection string dari dashboard Neon:
   - **Pooled connection** → untuk `DATABASE_URL`
   - **Direct / unpooled connection** → untuk `DATABASE_URL_UNPOOLED`
3. **Hubungkan repositori ke [Vercel](https://vercel.com):**
   - Build Command sudah diatur melalui `vercel.json` (`npm run vercel-build` → `.vercel/output`).
   - Buka **Project Settings → Environment Variables**, lalu tambahkan:
     - `DATABASE_URL` = URL Neon **pooled**
     - `DATABASE_URL_UNPOOLED` = URL Neon **direct** (dipakai saat build untuk migrasi)
     - `JWT_SECRET` = string acak minimal 32 karakter
4. **Deploy.** Setiap deploy otomatis menjalankan migrasi database dan mengisi data awal bila database masih kosong.
5. **Buat akun admin pertama** dari komputer lokal Anda (menggunakan URL Neon **direct**):
   - **macOS / Linux:**
     ```bash
     DATABASE_URL="postgresql://...neon-direct..." npm run db:make-admin -- admin@sekolah.sch.id "Admin"
     ```
   - **Windows PowerShell:**
     ```powershell
     $env:DATABASE_URL="postgresql://...neon-direct..."
     npm run db:make-admin -- admin@sekolah.sch.id "Admin"
     Remove-Item Env:DATABASE_URL
     ```

---

## 5. Langkah Pertama Setelah Aplikasi Berjalan

Aplikasi **tidak memiliki pendaftaran mandiri** agar data siswa dan guru tetap terkontrol oleh sekolah:

1. **Admin login** menggunakan email & kata sandi sementara dari `db:make-admin`, lalu langsung mengganti kata sandi.
2. **Admin membuat akun guru** melalui menu manajemen akun (guru login dengan **email**).
3. **Guru membuat akun siswa** (siswa login dengan **NIS**).
4. **Setiap akun baru** (atau akun yang direset) wajib mengganti kata sandi pada saat login pertama.
5. Siswa mengisi profil, nilai rapor, asesmen, dan prestasi; guru memverifikasi nilai & prestasi; sistem menghasilkan pemetaan talenta dan rekomendasi karier.

---

## 6. Pemecahan Masalah Umum

- **`Tidak dapat terhubung ke PostgreSQL di localhost:5432`**
  Layanan PostgreSQL belum berjalan. Di Windows buka `services.msc` dan nyalakan `postgresql-x64-*`; di Linux jalankan `sudo systemctl start postgresql`.
- **`Autentikasi PostgreSQL gagal`**
  Username atau password pada `DATABASE_URL` di `server/.env` tidak cocok dengan akun PostgreSQL Anda. Periksa kembali nilai tersebut.
- **`JWT_SECRET belum di-set`**
  Pastikan `JWT_SECRET` di `server/.env` terisi minimal 32 karakter acak. Di server Linux, pastikan `server/.env` dimuat (misalnya lewat `EnvironmentFile` di systemd atau `source server/.env`).
- **Sudah login tapi langsung keluar lagi di server sendiri**
  Pastikan aplikasi diakses lewat **HTTPS** (Langkah 9) saat `NODE_ENV=production`, karena browser memblokir cookie sesi `Secure` pada alamat `http://` selain `localhost`.
- **Lupa kata sandi admin**
  Jalankan ulang perintah berikut — kata sandi admin akan direset dan dicetak di terminal:
  ```bash
  npm run db:make-admin -- email-admin@sekolah.sch.id
  ```
- **Ingin mode demo lokal tanpa memasang PostgreSQL (PGlite)**
  Komentari baris `DATABASE_URL` di `server/.env`, lalu jalankan secara manual:
  `npm run db:migrate`, `npm run db:seed`, dan `npm run dev:server` + `npm run dev:client`.
  Data disimpan di `server/.data/` (hapus folder itu untuk reset) dengan admin demo `admin@pancatalent.local` / `admin12345`.

---

## 7. Referensi Perintah & Dokumentasi Teknis

| Perintah | Fungsi |
|---|---|
| `run.bat` / `./run.sh` / `npm start` | Menjalankan mode pengembangan lokal (verifikasi PostgreSQL, migrasi, seed, API + web) |
| `npm run build` | Build frontend produksi ke `client/dist` |
| `npm run start:prod` | Menjalankan server produksi (`NODE_ENV=production`) |
| `npm run db:migrate` | Menjalankan migrasi skema database |
| `npm run db:seed` | Mengisi/memperbarui data referensi kurikulum, kemampuan, dan karier |
| `npm run db:make-admin -- <email> [nama]` | Membuat akun admin baru atau mereset kata sandi admin |
| `npm test` | Menjalankan pengujian otomatis server (menggunakan PGlite in-memory) |

Detail arsitektur, skema database, dan daftar endpoint API tersedia di [project_map.md](project_map.md).
