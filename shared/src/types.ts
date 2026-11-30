// API response types shared by client and server.
import type {
  careerCompetencies,
  careers,
  competencies,
  Department,
  recommendations,
  Role,
  schools,
  studentProfiles,
  subjectCompetencies,
  subjects,
} from './schema';

export type User = { id: number; email: string; role: Role };
export type School = typeof schools.$inferSelect;
export type Subject = typeof subjects.$inferSelect;
export type Competency = typeof competencies.$inferSelect;
export type Career = typeof careers.$inferSelect;
export type Profile = typeof studentProfiles.$inferSelect;
export type SubjectWeight = typeof subjectCompetencies.$inferSelect;
export type CareerWeight = typeof careerCompetencies.$inferSelect;
export type Grade = { subjectId: number; semester: number; score: number };

/** Dates arrive as ISO strings over JSON. */
export type Recommendation = Omit<typeof recommendations.$inferSelect, 'createdAt'> & { createdAt: string };

export type BreakdownItem = {
  competencyId: number;
  code: string;
  name: string;
  level: number | null; // null = tidak ada nilai mapel pendukung
  weight: number;
  minLevel: number;
  belowMin: boolean;
};

export type RecommendationItem = {
  rank: number;
  score: number;
  breakdown: BreakdownItem[];
  career: { id: number; code: string; title: string; department: Department; kkniLevel: number | null };
};

export type RecommendationDetail = Recommendation & { items: RecommendationItem[] };

export type ApiError = { error: string; issues?: { path?: string; message: string }[] };
