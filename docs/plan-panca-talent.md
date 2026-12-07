# Plan: Pramu → PANCA TALENT

Single-school app for SMK Negeri 1 Cisarua. Keeps Pramu's stack and visual design; adds the school's prototype features (Pancawaluya, Kompetensi, Prestasi, Talent Mapping) and a teacher role. No real data exists yet, so the migrations start fresh.

## Decisions (from discussion, 2026-12-06)

| Topic | Decision |
|---|---|
| Name | PANCA TALENT · SMK Negeri 1 Cisarua |
| Roles | `admin` (catalog, weights, teacher accounts) · `teacher` (students, assessments, verification) · `student` (view + submit) |
| Accounts | Admin creates teachers; teachers create students. No self-registration. |
| Login | Staff: email. Students: NIS + password set by the teacher, changed on first login. |
| Teacher scope | All students, no class gating |
| Schools | `schools` table removed |
| Pancawaluya, Kompetensi | Teacher-only, one form per student (1–4 score per indicator). Fixed lists from the prototype, seeded. |
| Grades, Prestasi | Student submits → teacher verifies or rejects. Records a teacher enters are verified automatically. |
| Talent Mapping | Teacher-only; students view it. Not used in matching. |
| Matching | Assessments 65% / verified grades 35% (adjustable by admin). Verified achievements add a small department bonus. |
| Kitchen careers | Kept |
| Design | Pramu's (ivory/navy/gold) |

## Naming

- The school's "Kompetensi" takes the name. Pramu's internal `competencies` (the matching dimensions) → **`abilities`**, shown as "Kemampuan" in the admin pages. Weight tables follow: `subject_abilities`, `career_abilities`.
- Packages `@pramu/*` → `@panca-talent/*`; local DB `pramu` → `panca_talent`; demo admin `admin@pancatalent.local`.
- The folder stays `D:\Files\Coding\Talenta`.

## Schema changes

**Accounts**
- `role` enum: `student | teacher | admin`.
- `users`: add `name`, `nis` (unique, students only), `must_change_password`; `email` becomes nullable (staff only). A check constraint: students have `nis`, staff have `email`.
- `student_profiles`: `user_id`, `class_name` (X/XI/XII PH), `graduation_year`, `gender`, `active`. `full_name` moves to `users.name`; `school_id` is dropped.

**Assessments** (lists are seed data, no editing UI)
- `assessment_items`: `code`, `kind` (`pancawaluya | kompetensi`), `group` (Cageur…Singer / Front Office…), `name`, `sort`. 20 Pancawaluya indicators + 10 Kompetensi.
- `item_abilities`: `item_id`, `ability_id`, `weight`. Links each indicator to the matching dimensions.
- `assessments`: `student_id`, `teacher_id`, `kind`, `date`, `note` (hidden from students).
- `assessment_scores`: `assessment_id`, `item_id`, `score` 1–4, `evidence_url` (optional). Indicators left blank are skipped.

**Verification**
- `grade_semesters`: `student_id`, `semester`, `status` (`pending | verified | rejected`), `reviewed_by`, `reviewed_at`, `reject_reason`. One row per student per semester; grades stay in `grades`.
- `achievements`: `student_id`, `name`, `field` (Front Office / Housekeeping / Food and Beverage / Akademik / Nonakademik), `level` (Sekolah … Internasional, Industri/Hotel), `result`, `date`, `evidence_url`, `status`, `submitted_by`, `reviewed_by`, `reviewed_at`, `reject_reason`.
- Any student edit sends the record back to `pending`.

**Other**
- `talent_mappings`: `student_id`, `teacher_id`, `date`, `interest`, `potential`, `recommendation`, `note` (hidden from students).
- `matching_settings` (one row): `assessment_weight` (0.65), achievement bonus per level, bonus cap.
- New soft abilities so Pancawaluya has somewhere to go: integritas & disiplin, kerja sama tim, inisiatif & adaptasi. Careers get seed weights for them.

## Matching v2 (`algo_version` v2)

For each ability k:
```
G(k) = from verified grades only (same formula as v1)
A(k) = Σi w(i,k)·val(i) / Σi w(i,k)    # latest score per indicator, val = (score+1)/5 → 1:0.4  2:0.6  3:0.8  4:1.0
comp(k) = α·A + (1−α)·G   when both exist (α = assessment_weight)
        = A or G          when only one exists
        = null            when neither exists
```
- The blend is per ability. Abilities no assessment covers (e.g. kitchen) use grades alone, so kitchen careers aren't zeroed out, just driven by grades.
- `val` puts "3 – Kompeten" at 0.8, close to a passing grade, so both sources sit on a similar scale.
- fit and the below-minimum penalty stay as in v1. Then `score × (1 + bonus(dept))`: bonus by level (e.g. Sekolah 2% … Internasional 10%), summed per department, capped at 10%. F&B achievements count for both F&B departments; Akademik/Nonakademik give no bonus.
- The breakdown stores grade level, assessment level, the blended level, and the bonus, so the results page can show where a score came from.
- Matching runs when the student has verified grades **or** assessments.

## API

| Area | Endpoints | Role |
|---|---|---|
| Auth | `POST /auth/login` (email or NIS), `/auth/logout`, `GET /auth/me`, `POST /auth/password`. `/auth/register` is removed. While `must_change_password` is set, every other route returns 403. | all |
| Admin | `/admin/teachers` CRUD + reset password · `/admin/abilities` (renamed) · `/admin/subjects`, `/admin/careers` · weights · `GET/PUT /admin/settings` · `/admin/schools` removed | admin |
| Teacher | `/teacher/students` CRUD + reset password · per student: assessments, achievements, grades, talent mappings, recommendations · `GET /teacher/reviews` (pending grades and achievements) + verify/reject · `GET /teacher/dashboard` | teacher, admin |
| Student | `GET /me/overview` (growth journey) · `GET /me/profile` (read-only) · `GET/PUT /me/grades` (full set; changed semesters go back to pending) + `GET /me/grades/semesters` · `/me/achievements` (students edit and delete their own; any edit sends the record back to pending) · `GET /me/assessments`, `/me/talent-mappings` (without notes) · `/me/recommendations` | student |
| Catalog | `GET /assessment-items` added; `/schools` removed | public |

## Client

- **Login**: one "Email atau NIS" field; first-login password change page. The Daftar page is removed.
- **Teacher**: Dashboard (counts, Pancawaluya averages, pending verifications) · Siswa (search, add, reset password) · Student detail with tabs: Ringkasan, Pancawaluya, Kompetensi, Prestasi, Nilai, Talent Mapping, Hasil · assessment form as a radio grid grouped by aspect · Verifikasi queue.
- **Student**: Perkembangan (growth journey, the home page) · Nilai (per semester with status badges) · Prestasi (submit + status) · Hasil (shows source and bonus).
- **Admin**: Guru, Kemampuan (renamed), Pengaturan matching; Sekolah removed.
- Landing page and texts rebranded.

## Build order

Each phase ends with passing tests and a working UI, committed separately.

1. **Foundation**: rename, remove schools, roles, NIS login, password change, account creation (admin → teacher → student), fresh migration.
2. **Assessments + Talent Mapping**: seed lists and links, teacher API and forms, student read-only views.
3. **Verification**: grade semesters and achievements, review queue.
4. **Matching v2**: engine + tests, settings, results page breakdown.
5. **Dashboards + docs**: teacher dashboard, student growth journey, README and project_map.

## Manual steps for you

- Local: delete `server/.data/` once (the fresh migration replaces the old ones).
- Neon: reset the database (drop and recreate the `public` and `drizzle` schemas) before the next deploy, because the migration history is restarted.
- The indicator → ability weights are my first guess. They're worth a quick review with the teachers.

## Later (not in this plan)

- Importing student data (class lists).
- A class-grid input (one indicator × the whole class).
- Editing indicator → ability weights in the admin weights page.
