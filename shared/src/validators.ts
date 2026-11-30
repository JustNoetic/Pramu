// Request validators, derived from Drizzle tables. Shared by client forms and server routes.
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod';
import { careerCompetencies, careers, competencies, grades, studentProfiles, subjectCompetencies, subjects } from './schema';

const unit = (s: z.ZodNumber) => s.min(0).max(1);

export const credentialsSchema = z.object({
  email: z.email('Email tidak valid'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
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
export const subjectSchema = createInsertSchema(subjects, {
  classFrom: (s) => s.int().min(10).max(12),
  classTo: (s) => s.int().min(10).max(12),
}).omit({ id: true });
export const competencySchema = createInsertSchema(competencies).omit({ id: true });
export const careerSchema = createInsertSchema(careers).omit({ id: true });
export const subjectWeightSchema = createInsertSchema(subjectCompetencies, { weight: unit });
export const careerWeightSchema = createInsertSchema(careerCompetencies, { weight: unit, minLevel: unit });

export type Credentials = z.infer<typeof credentialsSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type GradeInput = z.infer<typeof gradeSchema>;
