// API response types shared by client and server.
import type {
  abilities,
  AchievementField,
  AchievementLevel,
  ReviewStatus,
  AssessmentKind,
  assessmentItems,
  TalentInterest,
  careerAbilities,
  careers,
  Department,
  Gender,
  recommendations,
  Role,
  subjectAbilities,
  subjects,
} from './schema';

/** The logged-in account (GET /auth/me). */
export type User = { id: number; role: Role; name: string; email: string | null; nis: string | null; mustChangePassword: boolean };
export type Subject = typeof subjects.$inferSelect;
export type Ability = typeof abilities.$inferSelect;
export type Career = typeof careers.$inferSelect;
export type SubjectWeight = typeof subjectAbilities.$inferSelect;
export type CareerWeight = typeof careerAbilities.$inferSelect;

/** Student account + profile, as staff and the student see it. */
export type Student = {
  id: number;
  name: string;
  nis: string;
  className: string | null;
  graduationYear: number | null;
  gender: Gender | null;
  mustChangePassword: boolean;
};
export type Teacher = { id: number; name: string; email: string; mustChangePassword: boolean };
export type Grade = { subjectId: number; semester: number; score: number };

/** Dates arrive as ISO strings over JSON. */
export type Recommendation = Omit<typeof recommendations.$inferSelect, 'createdAt'> & { createdAt: string };

export type BreakdownItem = {
  abilityId: number;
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

export type AssessmentItem = typeof assessmentItems.$inferSelect;
export type AssessmentScore = { itemId: number; score: number; evidenceUrl: string | null };

/** `note` is only sent to staff. */
export type Assessment = {
  id: number;
  studentId: number;
  kind: AssessmentKind;
  date: string;
  teacherName: string | null;
  note?: string | null;
  scores: AssessmentScore[];
};

export type TalentMapping = {
  id: number;
  studentId: number;
  date: string;
  interest: TalentInterest;
  potential: string;
  recommendation: string;
  teacherName: string | null;
  note?: string | null;
};

/** Review fields shared by verified records. */
type Review = { status: ReviewStatus; rejectReason: string | null; reviewedAt: string | null; reviewerName: string | null };

export type GradeSemester = Review & { semester: number; submittedAt: string };

export type Achievement = Review & {
  id: number;
  studentId: number;
  name: string;
  field: AchievementField;
  level: AchievementLevel;
  result: string | null;
  date: string | null;
  evidenceUrl: string | null;
  createdAt: string;
};

type StudentRef = { studentId: number; studentName: string; nis: string; className: string | null };

/** Everything waiting for a teacher (GET /teacher/reviews). */
export type ReviewQueue = {
  grades: (StudentRef & { semester: number; submittedAt: string; count: number })[];
  achievements: (Achievement & StudentRef)[];
};

export type ApiError = { error: string; code?: 'password_change_required'; issues?: { path?: string; message: string }[] };
