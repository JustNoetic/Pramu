# Pramu: Project Map

Matching karier perhotelan untuk lulusan SMK Perhotelan, berdasarkan nilai mapel.
UI/konten: Bahasa Indonesia. Kode/identifier: English.
Data domain: `docs/riset_kurikulum.md`.

## Stack
| Layer | Pilihan |
|---|---|
| DB | PostgreSQL 16 |
| Backend | Node.js + Hono, TypeScript |
| ORM/migrasi | Drizzle ORM + drizzle-kit |
| Frontend | React + Vite, TypeScript, React Router, TanStack Query |
| Auth | JWT di httpOnly cookie, bcrypt |
| Validasi | Zod via `drizzle-zod` + `@hono/zod-validator` (shared client/server) |

Prinsip: route tipis · matching = fungsi murni tanpa DB · tanpa layer repository/service class sampai dibutuhkan.

## Struktur folder
```
/client          React app (React Router, TanStack Query, CSS biasa: src/styles.css)
  tema           ivory/navy/emas; Cormorant Garamond (judul) + Inter (isi), self-host via @fontsource
  public/images  foto landing & auth (hero-lobby, auth-suite, dept-*.webp); tanpa foto → gradien
  src/pages      AuthPage, ProfilePage, GradesPage, ResultsPage, ResultDetailPage, admin/*
  src/api        client.ts (fetch wrapper, ApiRequestError) + hooks.ts (query hooks)
  src/components Layout (nav per role, RequireRole), ui (ErrorBox, Field, Meter, …)
  src/lib        labels.ts (label Indonesia untuk enum)
/server
  src/routes     Hono routes (validasi + panggil query/matching)
  src/lib        auth, validate, crud (factory admin), db-errors
  src/matching   matchCareers(input): fungsi murni + test
  src/db         client.ts, seed.ts, seed-data.ts, make-admin.ts
  src/test       PGlite db + HTTP client untuk test
  drizzle/       migrations (generated)
/shared
  src/schema.ts      tabel Drizzle (sumber tunggal skema)
  src/validators.ts  Zod dari drizzle-zod (pesan default: locale id), dipakai client & server
  src/types.ts       tipe respons API
  src/rules.ts       aturan bersama (semesterRange)
/docs            riset, keputusan
```

## Dev
```
run.bat / ./run.sh / npm start   # cek Node 22.12+, install, buat .env, migrate+seed, jalankan API+client (scripts/start.mjs)
```
Manual:
```
cp server/.env.example server/.env   # isi JWT_SECRET; DATABASE_URL opsional
npm install
npm run db:migrate && npm run db:seed
npm run dev:server   # :3000/api
npm run dev:client   # Vite, proxy /api → :3000
npm test             # matching + migrasi/seed (PGlite in-memory)
npm run db:generate  # setelah ubah shared/src/schema.ts
npm run db:make-admin -- <email>   # jadikan admin (setelah daftar)
```
- DB (`server/src/db/client.ts`): `DATABASE_URL` ada → Postgres; kosong → PGlite file di `server/.data/pglite` (single-process: hentikan server sebelum `db:*`).
- `db:migrate` = `src/db/migrate.ts` (migrator drizzle-orm, tabel sama dgn `drizzle-kit migrate`).
- Mode PGlite: seed juga membuat admin demo `admin@pramu.local` / `admin12345`.

## Produksi
Vercel + Neon (utama):
- `npm run vercel-build` = `scripts/build-vercel.mjs` → `.vercel/output` (Build Output API v3): `static/` = client/dist, `functions/api.func` = bundel esbuild `server/src/vercel.ts` (Node 22, region sin1), `config.json` = file statis → `/api*` ke fungsi → SPA fallback index.html.
- Build juga jalankan `server/src/db/deploy.ts` (migrate + `seedIfEmpty`) via `DATABASE_URL_UNPOOLED`.
- Runtime fungsi pakai `DATABASE_URL` pooled, `prepare: false` (pooler Neon berbagi koneksi).

Host Node biasa: `npm run build` · `npm run start:prod` (`NODE_ENV=production`: `index.ts` migrate + `seedIfEmpty` saat boot, lalu sajikan `client/dist`).

Satu origin di kedua mode → cookie `Secure; SameSite=Lax` tetap first-party.

## Alur utama
1. Siswa daftar → isi profil
2. Input nilai rapor per mapel per semester (1–6)
3. `POST /recommendations` → engine hitung skor → simpan snapshot
4. Tampilkan ranking karier + breakdown kompetensi

Input matching: nilai mapel saja.

## Matching engine (`server/src/matching`)
```
grade(s,m)   = rata-rata nilai mapel m (semua semester) / 100
comp(s,k)    = Σm w(m,k)·grade(s,m) / Σm w(m,k)          # profil kompetensi siswa
fit(s,c)     = Σk w(c,k)·comp(s,k) / Σk w(c,k)            # cocok dgn karier
score(s,c)   = fit × 0.8^n   # n = jumlah kompetensi dgn comp(s,k) < min(c,k)
```
- Mapel induk (KKP) diabaikan bila ada sub-mapelnya yang bernilai (hindari hitung ganda).
- Kompetensi tanpa nilai pendukung = 0 dan ditandai `level: null` di breakdown.
- Bobot ada di DB, jadi bisa diatur admin tanpa deploy.
- `algo_version` disimpan per hasil agar hasil lama tetap bisa direproduksi.

## Skema DB
Enum:
- `role`: student | admin
- `gender`: L | P
- `subject_group`: umum | kejuruan | konsentrasi | pilihan | mulok | pkl
- `department`: front_office | housekeeping | fnb_service | fnb_production | general
- `competency_type`: hard | soft

| Tabel | Kolom | Catatan |
|---|---|---|
| `users` | id, email UQ, password_hash, role, created_at | |
| `schools` | id, npsn UQ, name, city | |
| `student_profiles` | user_id PK/FK, full_name, school_id FK, graduation_year, gender? | 1:1 users |
| `subjects` | id, code UQ, name, group, class_from, class_to (10–12), parent_id FK? | `parent_id`: sub-mapel konsentrasi (FO/HK/F&B) bila rapor dirinci |
| `competencies` | id, code UQ, name, type, department | dari elemen CP + soft skill |
| `subject_competencies` | subject_id FK, competency_id FK, weight 0–1 | PK gabungan |
| `grades` | id, student_id FK, subject_id FK, semester 1–6, score 0–100 | UQ(student, subject, semester) |
| `careers` | id, code UQ, title, department, kkni_level?, description, next_path | kkni_level null = di luar KKNI (wirausaha) |
| `career_competencies` | career_id FK, competency_id FK, weight 0–1, min_level 0–1 | PK gabungan |
| `recommendations` | id, student_id FK, algo_version, created_at | snapshot |
| `recommendation_items` | recommendation_id FK, career_id FK, rank, score, breakdown JSONB | |

Hapus mapel yang punya nilai / karier yang ada di hasil rekomendasi → ditolak (FK RESTRICT); bobot ikut terhapus (CASCADE).

Relasi: users 1–1 student_profiles · student 1–N grades/recommendations · subjects N–N competencies · careers N–N competencies.

## API (`/api`)
| Method | Path | Akses |
|---|---|---|
| POST | /auth/register, /auth/login, /auth/logout | publik |
| GET | /auth/me | login |
| GET/PUT | /me/profile (PUT = upsert) | student |
| GET | /subjects, /schools, /careers, /careers/:id | publik |
| GET/PUT | /me/grades (PUT = ganti seluruh set; semester dicek vs kelas mapel) | student |
| POST/GET | /me/recommendations, /me/recommendations/:id | student |
| CRUD | /admin/schools, /admin/subjects, /admin/competencies, /admin/careers (GET, GET/:id, POST, PATCH/:id, DELETE/:id) | admin |
| GET/PUT/DELETE | /admin/weights/subjects[/:subjectId/:competencyId], /admin/weights/careers[/:careerId/:competencyId] (PUT = upsert) | admin |

- Sesi: JWT HS256 di cookie `token` (httpOnly, SameSite=Lax, 7 hari). `requireAuth(role?)` → 401/403; user & role dibaca dari DB tiap request (akun terhapus → 401 + cookie dihapus).
- Register selalu `student`; admin via `npm run db:make-admin`.
- Error constraint DB → 409 (duplikat / masih dipakai) atau 400 (rujukan/validasi), dipetakan di `app.onError`.
- Mapel hanya 1 tingkat sub-mapel (dicek di /admin/subjects).
- Error: `{ error, issues? }`, pesan Bahasa Indonesia.
- App = `createApp({ db, jwtSecret, secureCookie })` → test pakai PGlite (`server/src/test/db.ts`).
- `breakdown` disimpan beserta kode & nama kompetensi (snapshot).

## Seed data (`server/src/db/seed-data.ts`, upsert per `code`)
- `subjects` (19): mapel Kurikulum Merdeka; KKP + 5 sub-mapel (FO, HK, FBS, FP, HDS)
- `competencies` (27): elemen CP Fase E/F + umum + soft skill
- `careers` (20): jabatan entry-level (lihat riset)
- Agama, Pancasila, Sejarah tidak dipetakan (tidak membedakan karier)
- Bobot awal: tebakan manual, perlu review praktisi/guru

## Status
- [x] Skema, migrasi awal, seed, matching engine + test
- [x] API: /health, /subjects, /careers, /careers/:id
- [x] Auth, /me/profile, /me/grades, /me/recommendations + test API
- [x] /admin/* + test
- [x] Halaman client: daftar/masuk, profil, nilai rapor, hasil, admin (CRUD + bobot)
- [ ] Belum: halaman katalog karier publik, input nilai massal oleh sekolah

## Keputusan terbuka
- Rapor konsentrasi: satu nilai atau per elemen? (skema mendukung keduanya via `parent_id`; satu nilai saja → ranking antar departemen nyaris tidak terbedakan)
- Bobot awal: siapa yang validasi (guru/HR hotel)?
- Perlu peran `teacher`/sekolah untuk input nilai massal?

## Rute client
| Path | Akses | Isi |
|---|---|---|
| / | publik | landing → redirect sesuai role bila login |
| /masuk, /daftar | publik | daftar → /profil |
| /profil, /nilai, /hasil, /hasil/:id | student | /nilai: toggle rapor konsentrasi dirinci; "Simpan & lihat rekomendasi" |
| /admin/mapel, /kompetensi, /karier, /sekolah, /bobot | admin | |
