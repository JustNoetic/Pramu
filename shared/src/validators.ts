// Request validators, derived from Drizzle tables. Shared by client forms and server routes.
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod';
import id from 'zod/v4/locales/id.js';
import { abilities, achievementFieldEnum, achievementLevelEnum, assessmentKindEnum, careerAbilities, careers, grades, studentProfiles, subjectAbilities, subjects, talentInterestEnum } from './schema';

z.config(id()); // default Zod messages in Bahasa Indonesia (client & server)

const unit = (s: z.ZodNumber) => s.min(0).max(1);

const password = z.string().min(8, 'Kata sandi minimal 8 karakter').max(72, 'Kata sandi maksimal 72 karakter'); // batas bcrypt
const email = z.string().trim().toLowerCase().pipe(z.email('Email tidak valid'));
const name = z.string().trim().min(1, 'Nama wajib diisi').max(120);
const nis = z.string().trim().regex(/^[0-9A-Za-z.\-/]{3,20}$/, 'NIS 3–20 karakter (angka/huruf)');

/** `login` is an email (staff) or a NIS (student). */
export const loginSchema = z.object({
  login: z.string().trim().min(1, 'Email atau NIS wajib diisi'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Kata sandi lama wajib diisi'),
  newPassword: password,
});

export const resetPasswordSchema = z.object({ password });

export const teacherSchema = z.object({ name, email, password });
export const teacherUpdateSchema = teacherSchema.omit({ password: true }).partial();

const profileFields = createInsertSchema(studentProfiles, {
  className: (s) => s.trim().max(32),
  graduationYear: (s) => s.int().min(2000).max(2100),
}).omit({ userId: true });

export const studentSchema = z.object({ name, nis, password }).extend(profileFields.shape);
export const studentUpdateSchema = studentSchema.omit({ password: true }).partial();

// Assessments & talent mapping (teacher)
const isoDate = z.iso.date('Tanggal tidak valid');
const optionalText = (max: number) =>
  z.string().trim().max(max).nullish().transform((v) => v || null);

export const assessmentSchema = z.object({
  kind: z.enum(assessmentKindEnum.enumValues),
  date: isoDate,
  note: optionalText(2000),
  scores: z.array(z.object({
    itemId: z.number().int().positive(),
    score: z.number().int().min(1, 'Skor 1–4').max(4, 'Skor 1–4'),
    evidenceUrl: z.union([z.literal(''), z.url('Tautan bukti tidak valid')]).nullish().transform((v) => v || null),
  })).min(1, 'Isi skor minimal satu indikator').max(100),
});

export const talentMappingSchema = z.object({
  date: isoDate,
  interest: z.enum(talentInterestEnum.enumValues, 'Pilih minat utama'),
  potential: z.string().trim().min(1, 'Potensi wajib diisi').max(500),
  recommendation: z.string().trim().min(1, 'Rekomendasi wajib diisi').max(2000),
  note: optionalText(2000),
});

export const achievementSchema = z.object({
  name: z.string().trim().min(1, 'Nama prestasi wajib diisi').max(200),
  field: z.enum(achievementFieldEnum.enumValues, 'Pilih bidang prestasi'),
  level: z.enum(achievementLevelEnum.enumValues, 'Pilih tingkat prestasi'),
  result: optionalText(120),
  date: z.union([z.literal(''), isoDate]).nullish().transform((v) => v || null),
  evidenceUrl: z.union([z.literal(''), z.url('Tautan bukti tidak valid')]).nullish().transform((v) => v || null),
});

export const rejectSchema = z.object({ reason: z.string().trim().min(1, 'Alasan penolakan wajib diisi').max(500) });

export const gradeSchema = createInsertSchema(grades, {
  semester: (s) => s.int().min(1).max(6),
  score: (s) => s.min(0).max(100),
}).pick({ subjectId: true, semester: true, score: true });

export const gradesBulkSchema = z.object({ grades: z.array(gradeSchema).max(500) });

// Admin
const code = (s: z.ZodString) => s.regex(/^[A-Z0-9_]+$/, 'Kode hanya huruf besar, angka, dan _');

export const subjectSchema = createInsertSchema(subjects, {
  code,
  name: (s) => s.trim().min(1),
  classFrom: (s) => s.int().min(10).max(12),
  classTo: (s) => s.int().min(10).max(12),
}).omit({ id: true });
export const abilitySchema = createInsertSchema(abilities, { code, name: (s) => s.trim().min(1) }).omit({ id: true });
export const careerSchema = createInsertSchema(careers, {
  code,
  title: (s) => s.trim().min(1),
  kkniLevel: (s) => s.int().min(1).max(9),
}).omit({ id: true });
export const subjectWeightSchema = createInsertSchema(subjectAbilities, { weight: unit });
export const careerWeightSchema = createInsertSchema(careerAbilities, { weight: unit, minLevel: unit });

export type AchievementInput = z.infer<typeof achievementSchema>;
export type AssessmentInput = z.infer<typeof assessmentSchema>;
export type TalentMappingInput = z.infer<typeof talentMappingSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type StudentInput = z.infer<typeof studentSchema>;
export type TeacherInput = z.infer<typeof teacherSchema>;
export type GradeInput = z.infer<typeof gradeSchema>;
