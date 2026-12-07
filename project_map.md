# Panca Talent: Project Map

Asesmen & pengembangan talenta siswa Perhotelan SMK Negeri 1 Cisarua (satu sekolah). Rencana fase: `docs/plan-panca-talent.md`.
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
  src/pages      LoginPage, ChangePasswordPage, ProfilePage, AssessmentPage, GradesPage (GradesForm dipakai guru juga), AchievementsPage,
                 ResultsPage, ResultDetailPage, admin/*, staff/accounts, staff/StudentDetailPage (tab), staff/ReviewsPage (antrean verifikasi)
  src/api        client.ts (fetch wrapper, ApiRequestError) + hooks.ts (query hooks)
  src/components Layout (nav per role, RequireRole), ui (ErrorBox, Field, Meter, …), assessment, talentMapping,
                 review (StatusBadge, ReviewActions), achievements (list + form)
  src/lib        labels.ts (label Indonesia untuk enum)
/server
  src/routes     Hono routes (validasi + panggil query/matching); accounts.ts = akun guru & siswa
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
npm run db:make-admin -- <email> [nama]   # buat admin / reset sandinya (cetak sandi sementara)
```
- DB (`server/src/db/client.ts`): `DATABASE_URL` ada → Postgres; kosong → PGlite file di `server/.data/pglite` (single-process: hentikan server sebelum `db:*`).
- `db:migrate` = `src/db/migrate.ts` (migrator drizzle-orm, tabel sama dgn `drizzle-kit migrate`).
- Mode PGlite: seed juga membuat admin demo `admin@pancatalent.local` / `admin12345`.

## Produksi
Vercel + Neon (utama):
- `npm run vercel-build` = `scripts/build-vercel.mjs` → `.vercel/output` (Build Output API v3): `static/` = client/dist, `functions/api.func` = bundel esbuild `server/src/vercel.ts` (Node 22, region sin1), `config.json` = file statis → `/api*` ke fungsi → SPA fallback index.html.
- Build juga jalankan `server/src/db/deploy.ts` (migrate + `seedIfEmpty`) via `DATABASE_URL_UNPOOLED`.
- Runtime fungsi pakai `DATABASE_URL` pooled, `prepare: false` (pooler Neon berbagi koneksi).

Host Node biasa: `npm run build` · `npm run start:prod` (`NODE_ENV=production`: `index.ts` migrate + `seedIfEmpty` saat boot, lalu sajikan `client/dist`).

Satu origin di kedua mode → cookie `Secure; SameSite=Lax` tetap first-party.

## Alur utama
1. Admin membuat akun guru → guru membuat akun siswa (NIS + sandi sementara) → ganti sandi saat login pertama
2. Siswa input nilai rapor per mapel per semester (1–6)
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
- `role`: student | teacher | admin
- `gender`: L | P
- `subject_group`: umum | kejuruan | konsentrasi | pilihan | mulok | pkl
- `department`: front_office | housekeeping | fnb_service | fnb_production | general
- `ability_type`: hard | soft
- `assessment_kind`: pancawaluya | kompetensi
- `talent_interest`: front_office | housekeeping | fnb | english | digital | unidentified
- `review_status`: pending | verified | rejected
- `achievement_field`: front_office | housekeeping | fnb | academic | non_academic
- `achievement_level`: school | regency | province | national | international | industry

| Tabel | Kolom | Catatan |
|---|---|---|
| `users` | id, role, name, email UQ?, nis UQ?, password_hash, must_change_password, created_at | check: siswa → nis, staf → email |
| `student_profiles` | user_id PK/FK, class_name?, graduation_year?, gender? | 1:1 users (siswa) |
| `subjects` | id, code UQ, name, group, class_from, class_to (10–12), parent_id FK? | `parent_id`: sub-mapel konsentrasi (FO/HK/F&B) bila rapor dirinci |
| `abilities` | id, code UQ, name, type, department | "Kemampuan": dimensi matching (elemen CP + soft skill). Bukan asesmen Kompetensi sekolah |
| `subject_abilities` | subject_id FK, ability_id FK, weight 0–1 | PK gabungan |
| `grades` | id, student_id FK, subject_id FK, semester 1–6, score 0–100 | UQ(student, subject, semester) |
| `careers` | id, code UQ, title, department, kkni_level?, description, next_path | kkni_level null = di luar KKNI (wirausaha) |
| `career_abilities` | career_id FK, ability_id FK, weight 0–1, min_level 0–1 | PK gabungan |
| `assessment_items` | id, code UQ, kind, group, name, sort | daftar sekolah (20 Pancawaluya, 10 Kompetensi); seed, tanpa UI edit |
| `item_abilities` | item_id FK, ability_id FK, weight 0–1 | PK gabungan; dipakai matching v2 (fase 4) |
| `assessments` | id, student_id FK, teacher_id FK? (set null), kind, date, note?, created_at | satu form per siswa; `note` tidak dikirim ke siswa |
| `assessment_scores` | assessment_id FK, item_id FK, score 1–4, evidence_url? | PK gabungan; item harus sejenis dengan asesmen (dicek di route) |
| `grade_semesters` | student_id FK, semester 1–6, status, submitted_at, reviewed_by FK? (set null), reviewed_at?, reject_reason? | PK(student, semester); status per semester, nilai tetap di `grades` |
| `achievements` | id, student_id FK, name, field, level, result?, date?, evidence_url?, status, submitted_by FK?, reviewed_by FK?, reviewed_at?, reject_reason?, created_at | prestasi |
| `talent_mappings` | id, student_id FK, teacher_id FK?, date, interest, potential, recommendation, note?, created_at | display only, tidak dipakai matching |
| `recommendations` | id, student_id FK, algo_version, created_at | snapshot |
| `recommendation_items` | recommendation_id FK, career_id FK, rank, score, breakdown JSONB | |

Hapus mapel yang punya nilai / karier yang ada di hasil rekomendasi → ditolak (FK RESTRICT); bobot ikut terhapus (CASCADE).

Relasi: users 1–1 student_profiles · student 1–N grades/recommendations · subjects N–N abilities · careers N–N abilities.

## API (`/api`)
| Method | Path | Akses |
|---|---|---|
| POST | /auth/login (`login` = email atau NIS), /auth/logout | publik |
| GET | /auth/me · POST /auth/password | login (juga saat wajib ganti sandi) |
| GET | /me/profile (read-only), /me/assessments[?kind], /me/talent-mappings (tanpa `note`) | student |
| GET | /subjects, /careers, /careers/:id, /assessment-items | publik |
| GET/PUT | /me/grades (PUT = ganti seluruh set; semester dicek vs kelas mapel; semester yang berubah → pending) · GET /me/grades/semesters | student |
| GET/POST/PUT/DELETE | /me/achievements[/:id] (milik sendiri; tiap ubah → pending lagi) | student |
| POST/GET | /me/recommendations, /me/recommendations/:id | student |
| CRUD | /admin/subjects, /admin/abilities, /admin/careers (GET, GET/:id, POST, PATCH/:id, DELETE/:id) | admin |
| GET/POST/PATCH/DELETE | /admin/teachers[/:id] + POST /:id/reset-password | admin |
| GET/POST/PATCH/DELETE | /teacher/students[/:id] + POST /:id/reset-password | teacher, admin |
| GET/POST | /teacher/students/:id/assessments[?kind] · GET/PUT/DELETE /teacher/assessments/:id (PUT = ganti tanggal, catatan, seluruh skor) | teacher, admin |
| GET/POST | /teacher/students/:id/talent-mappings · PUT/DELETE /teacher/talent-mappings/:id | teacher, admin |
| GET/PUT | /teacher/students/:id/grades (PUT oleh guru = langsung terverifikasi) · GET .../grades/semesters · POST .../grades/:semester/verify, /reject `{reason}` | teacher, admin |
| GET/POST | /teacher/students/:id/achievements (POST = terverifikasi) · PUT/DELETE /teacher/achievements/:id · POST /:id/verify, /:id/reject `{reason}` | teacher, admin |
| GET | /teacher/reviews (semester nilai & prestasi berstatus pending, terlama dulu) | teacher, admin |
| GET/PUT/DELETE | /admin/weights/subjects[/:subjectId/:abilityId], /admin/weights/careers[/:careerId/:abilityId] (PUT = upsert) | admin |

- Sesi: JWT HS256 di cookie `token` (httpOnly, SameSite=Lax, 7 hari). `requireAuth(roles?)` → 401/403; user & role dibaca dari DB tiap request (akun terhapus → 401 + cookie dihapus).
- Tanpa pendaftaran mandiri. Akun baru & reset sandi → `must_change_password`; selama itu semua route selain /auth/me & /auth/password → 403 `code: password_change_required`.
- Error constraint DB → 409 (duplikat / masih dipakai) atau 400 (rujukan/validasi), dipetakan di `app.onError`.
- Mapel hanya 1 tingkat sub-mapel (dicek di /admin/subjects).
- Error: `{ error, issues? }`, pesan Bahasa Indonesia.
- Verifikasi: rekomendasi hanya memakai nilai di semester `verified`. Status semester berubah hanya bila isi (mapel, nilai) semester itu berubah; semester yang dikosongkan kehilangan baris statusnya.
- App = `createApp({ db, jwtSecret, secureCookie })` → test pakai PGlite (`server/src/test/db.ts`).
- `breakdown` disimpan beserta kode & nama kompetensi (snapshot).

## Seed data (`server/src/db/seed-data.ts`, upsert per `code`)
- `subjects` (19): mapel Kurikulum Merdeka; KKP + 5 sub-mapel (FO, HK, FBS, FP, HDS)
- `abilities` (30): elemen CP Fase E/F + umum + soft skill; 3 soft skill baru (integritas, kerja sama tim, inisiatif) hanya diisi Pancawaluya
- `assessment_items` (30) + `item_abilities`: dari prototipe sekolah; bobot = tebakan awal, perlu review guru
- `careers` (20): jabatan entry-level (lihat riset)
- Agama, Pancasila, Sejarah tidak dipetakan (tidak membedakan karier)
- Bobot awal: tebakan manual, perlu review praktisi/guru

## Status
- [x] Skema, migrasi awal, seed, matching engine + test
- [x] API: /health, /subjects, /careers, /careers/:id
- [x] Auth, /me/profile, /me/grades, /me/recommendations + test API
- [x] /admin/* + test
- [x] Halaman client: masuk, profil, nilai rapor, hasil, admin (CRUD + bobot)
- [x] Fase 1 Panca Talent: rename, hapus sekolah, peran guru, login NIS, ganti sandi wajib, akun guru/siswa
- [x] Fase 2: asesmen Pancawaluya & Kompetensi (satu form per siswa), talent mapping, tampilan siswa
- [x] Fase 3: verifikasi nilai (per semester) & prestasi, antrean verifikasi guru
- [ ] Fase 4–5: matching v2, dasbor

## Keputusan terbuka
- Rapor konsentrasi: satu nilai atau per elemen? (skema mendukung keduanya via `parent_id`; satu nilai saja → ranking antar departemen nyaris tidak terbedakan)
- Bobot awal: siapa yang validasi (guru/HR hotel)?
- Impor data siswa (daftar kelas): ditunda

## Rute client
| Path | Akses | Isi |
|---|---|---|
| / | publik | landing → redirect sesuai role bila login |
| /masuk | publik | email (staf) atau NIS (siswa) |
| /ganti-sandi | login | wajib bila `mustChangePassword` (RequireRole mengalihkan ke sini) |
| /profil, /asesmen, /nilai, /hasil, /hasil/:id | student | /profil read-only; /asesmen: profil (skor terbaru per indikator), talent mapping, riwayat |
| /guru/siswa | teacher, admin | CRUD siswa + reset sandi + cari |
| /guru/siswa/:id?tab= | teacher, admin | Ringkasan · Pancawaluya · Kompetensi · Talent Mapping |
| /admin/guru, /mapel, /kemampuan, /karier, /bobot | admin | |
