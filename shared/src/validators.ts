// Request validators, derived from Drizzle tables. Shared by client forms and server routes.
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod';
import id from 'zod/v4/locales/id.js';
import { careerCompetencies, careers, competencies, grades, schools, studentProfiles, subjectCompetencies, subjects } from './schema';

z.config(id()); // default Zod messages in Bahasa Indonesia (client & server)

const unit = (s: z.ZodNumber) => s.min(0).max(1);

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Email tidak valid')),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter').max(72, 'Kata sandi maksimal 72 karakter'), // batas bcrypt
});

export const profileSchema = createInsertSchema(studentProfiles, {
  fullName: (s) => s.trim().min(1, 'Nama wajib diisi'),
  graduationYear: (s) => s.int().min(2000).max(2100),
}).omit({ userId: true });

export const gradeSchema = createInsertSchema(grades, {
  semester: (s) => s.int().min(1).max(6),
  score: (s) => s.min(0).max(100),
}).pick({ subjectId: true, semester: true, score: true });

export const gradesBulkSchema = z.object({ grades: z.array(gradeSchema).max(500) });

// Admin
const code = (s: z.ZodString) => s.regex(/^[A-Z0-9_]+$/, 'Kode hanya huruf besar, angka, dan _');

export const schoolSchema = createInsertSchema(schools, {
  npsn: (s) => s.regex(/^\d{8}$/, 'NPSN harus 8 digit'),
  name: (s) => s.trim().min(1),
  city: (s) => s.trim().min(1),
}).omit({ id: true });
export const subjectSchema = createInsertSchema(subjects, {
  code,
  name: (s) => s.trim().min(1),
  classFrom: (s) => s.int().min(10).max(12),
  classTo: (s) => s.int().min(10).max(12),
}).omit({ id: true });
export const competencySchema = createInsertSchema(competencies, { code, name: (s) => s.trim().min(1) }).omit({ id: true });
export const careerSchema = createInsertSchema(careers, {
  code,
  title: (s) => s.trim().min(1),
  kkniLevel: (s) => s.int().min(1).max(9),
}).omit({ id: true });
export const subjectWeightSchema = createInsertSchema(subjectCompetencies, { weight: unit });
export const careerWeightSchema = createInsertSchema(careerCompetencies, { weight: unit, minLevel: unit });

export type Credentials = z.infer<typeof credentialsSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type GradeInput = z.infer<typeof gradeSchema>;
