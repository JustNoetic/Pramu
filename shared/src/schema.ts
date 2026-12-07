// Drizzle tables. Column names: camelCase here, snake_case in DB (casing: 'snake_case').
import { relations, sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  serial,
  smallint,
  text,
  timestamp,
  unique,
  varchar,
} from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role', ['student', 'teacher', 'admin']);
export const genderEnum = pgEnum('gender', ['L', 'P']);
export const subjectGroupEnum = pgEnum('subject_group', ['umum', 'kejuruan', 'konsentrasi', 'pilihan', 'mulok', 'pkl']);
export const departmentEnum = pgEnum('department', ['front_office', 'housekeeping', 'fnb_service', 'fnb_production', 'general']);
export const abilityTypeEnum = pgEnum('ability_type', ['hard', 'soft']);
export const assessmentKindEnum = pgEnum('assessment_kind', ['pancawaluya', 'kompetensi']);
export const reviewStatusEnum = pgEnum('review_status', ['pending', 'verified', 'rejected']);
export const achievementFieldEnum = pgEnum('achievement_field', ['front_office', 'housekeeping', 'fnb', 'academic', 'non_academic']);
export const achievementLevelEnum = pgEnum('achievement_level', ['school', 'regency', 'province', 'national', 'international', 'industry']);
export const talentInterestEnum = pgEnum('talent_interest', ['front_office', 'housekeeping', 'fnb', 'english', 'digital', 'unidentified']);

export type Role = (typeof roleEnum.enumValues)[number];
export type Gender = (typeof genderEnum.enumValues)[number];
export type SubjectGroup = (typeof subjectGroupEnum.enumValues)[number];
export type Department = (typeof departmentEnum.enumValues)[number];
export type AbilityType = (typeof abilityTypeEnum.enumValues)[number];
export type AssessmentKind = (typeof assessmentKindEnum.enumValues)[number];
export type TalentInterest = (typeof talentInterestEnum.enumValues)[number];
export type ReviewStatus = (typeof reviewStatusEnum.enumValues)[number];
export type AchievementField = (typeof achievementFieldEnum.enumValues)[number];
export type AchievementLevel = (typeof achievementLevelEnum.enumValues)[number];

const weight = () => real().notNull();
const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();

// Staff (teacher/admin) log in with email, students with NIS. Accounts are created by staff, never self-registered.
export const users = pgTable(
  'users',
  {
    id: serial().primaryKey(),
    role: roleEnum().notNull(),
    name: text().notNull(),
    email: varchar({ length: 255 }).unique(),
    nis: varchar({ length: 20 }).unique(),
    passwordHash: text().notNull(),
    mustChangePassword: boolean().notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    check('users_login', sql`case when ${t.role} = 'student' then ${t.nis} is not null and ${t.email} is null
      else ${t.email} is not null and ${t.nis} is null end`),
  ],
);

export const studentProfiles = pgTable('student_profiles', {
  userId: integer().primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  className: varchar({ length: 32 }),
  graduationYear: smallint(),
  gender: genderEnum(),
});

// parentId: sub-mapel konsentrasi (FO/HK/F&B) bila rapor dirinci per elemen.
export const subjects = pgTable(
  'subjects',
  {
    id: serial().primaryKey(),
    code: varchar({ length: 32 }).notNull().unique(),
    name: text().notNull(),
    group: subjectGroupEnum().notNull(),
    classFrom: smallint().notNull(),
    classTo: smallint().notNull(),
    parentId: integer().references((): AnyPgColumn => subjects.id),
  },
  (t) => [check('subjects_class_range', sql`${t.classFrom} between 10 and ${t.classTo} and ${t.classTo} <= 12`)],
);

// Matching dimensions ("Kemampuan"). Not the school's Kompetensi assessments.
export const abilities = pgTable('abilities', {
  id: serial().primaryKey(),
  code: varchar({ length: 32 }).notNull().unique(),
  name: text().notNull(),
  type: abilityTypeEnum().notNull(),
  department: departmentEnum().notNull(),
});

export const subjectAbilities = pgTable(
  'subject_abilities',
  {
    subjectId: integer().notNull().references(() => subjects.id, { onDelete: 'cascade' }),
    abilityId: integer().notNull().references(() => abilities.id, { onDelete: 'cascade' }),
    weight: weight(),
  },
  (t) => [
    primaryKey({ columns: [t.subjectId, t.abilityId] }),
    check('subject_abilities_weight', sql`${t.weight} between 0 and 1`),
  ],
);

export const grades = pgTable(
  'grades',
  {
    id: serial().primaryKey(),
    studentId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: integer().notNull().references(() => subjects.id, { onDelete: 'restrict' }),
    semester: smallint().notNull(),
    score: real().notNull(),
  },
  (t) => [
    unique().on(t.studentId, t.subjectId, t.semester),
    check('grades_semester', sql`${t.semester} between 1 and 6`),
    check('grades_score', sql`${t.score} between 0 and 100`),
  ],
);

export const careers = pgTable('careers', {
  id: serial().primaryKey(),
  code: varchar({ length: 32 }).notNull().unique(),
  title: text().notNull(),
  department: departmentEnum().notNull(),
  kkniLevel: smallint(), // null = di luar jenjang KKNI Hotel (mis. wirausaha)
  description: text().notNull(),
  nextPath: text().notNull(),
});

export const careerAbilities = pgTable(
  'career_abilities',
  {
    careerId: integer().notNull().references(() => careers.id, { onDelete: 'cascade' }),
    abilityId: integer().notNull().references(() => abilities.id, { onDelete: 'cascade' }),
    weight: weight(),
    minLevel: real().notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.careerId, t.abilityId] }),
    check('career_abilities_weight', sql`${t.weight} between 0 and 1`),
    check('career_abilities_min_level', sql`${t.minLevel} between 0 and 1`),
  ],
);

export const recommendations = pgTable('recommendations', {
  id: serial().primaryKey(),
  studentId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  algoVersion: varchar({ length: 16 }).notNull(),
  createdAt: createdAt(),
});

export const recommendationItems = pgTable(
  'recommendation_items',
  {
    recommendationId: integer().notNull().references(() => recommendations.id, { onDelete: 'cascade' }),
    careerId: integer().notNull().references(() => careers.id, { onDelete: 'restrict' }),
    rank: smallint().notNull(),
    score: real().notNull(),
    breakdown: jsonb().notNull(),
  },
  (t) => [primaryKey({ columns: [t.recommendationId, t.careerId] })],
);

/**
 * Teacher verification of a student's report grades, per semester. A semester's grades count for matching
 * only while verified; any change by the student sends it back to pending.
 */
export const gradeSemesters = pgTable(
  'grade_semesters',
  {
    studentId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
    semester: smallint().notNull(),
    status: reviewStatusEnum().notNull().default('pending'),
    submittedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    reviewedBy: integer().references(() => users.id, { onDelete: 'set null' }),
    reviewedAt: timestamp({ withTimezone: true }),
    rejectReason: text(),
  },
  (t) => [
    primaryKey({ columns: [t.studentId, t.semester] }),
    check('grade_semesters_semester', sql`${t.semester} between 1 and 6`),
  ],
);

/** Student-submitted (pending) or teacher-entered (verified) achievements. Verified ones give a matching bonus. */
export const achievements = pgTable('achievements', {
  id: serial().primaryKey(),
  studentId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text().notNull(),
  field: achievementFieldEnum().notNull(),
  level: achievementLevelEnum().notNull(),
  result: text(),
  date: date({ mode: 'string' }),
  evidenceUrl: text(),
  status: reviewStatusEnum().notNull().default('pending'),
  submittedBy: integer().references(() => users.id, { onDelete: 'set null' }),
  reviewedBy: integer().references(() => users.id, { onDelete: 'set null' }),
  reviewedAt: timestamp({ withTimezone: true }),
  rejectReason: text(),
  createdAt: createdAt(),
});

// Assessment lists from the school (Pancawaluya indicators, Kompetensi skills). Seed data, no editing UI.
export const assessmentItems = pgTable('assessment_items', {
  id: serial().primaryKey(),
  code: varchar({ length: 32 }).notNull().unique(),
  kind: assessmentKindEnum().notNull(),
  group: text().notNull(), // Pancawaluya aspect (Cageur…Singer) or Kompetensi field (Front Office…)
  name: text().notNull(),
  sort: smallint().notNull(),
});

/** How an assessment item feeds the matching abilities. */
export const itemAbilities = pgTable(
  'item_abilities',
  {
    itemId: integer().notNull().references(() => assessmentItems.id, { onDelete: 'cascade' }),
    abilityId: integer().notNull().references(() => abilities.id, { onDelete: 'cascade' }),
    weight: weight(),
  },
  (t) => [
    primaryKey({ columns: [t.itemId, t.abilityId] }),
    check('item_abilities_weight', sql`${t.weight} between 0 and 1`),
  ],
);

/** One teacher session for one student: a score per assessed item. `note` is hidden from students. */
export const assessments = pgTable('assessments', {
  id: serial().primaryKey(),
  studentId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  teacherId: integer().references(() => users.id, { onDelete: 'set null' }),
  kind: assessmentKindEnum().notNull(),
  date: date({ mode: 'string' }).notNull(),
  note: text(),
  createdAt: createdAt(),
});

export const assessmentScores = pgTable(
  'assessment_scores',
  {
    assessmentId: integer().notNull().references(() => assessments.id, { onDelete: 'cascade' }),
    itemId: integer().notNull().references(() => assessmentItems.id, { onDelete: 'restrict' }),
    score: smallint().notNull(),
    evidenceUrl: text(),
  },
  (t) => [
    primaryKey({ columns: [t.assessmentId, t.itemId] }),
    check('assessment_scores_score', sql`${t.score} between 1 and 4`),
  ],
);

/** Teacher's view of a student's interest and potential. Display only (not used in matching). */
export const talentMappings = pgTable('talent_mappings', {
  id: serial().primaryKey(),
  studentId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  teacherId: integer().references(() => users.id, { onDelete: 'set null' }),
  date: date({ mode: 'string' }).notNull(),
  interest: talentInterestEnum().notNull(),
  potential: text().notNull(),
  recommendation: text().notNull(),
  note: text(),
  createdAt: createdAt(),
});

// Relations (for db.query.*)
export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(studentProfiles),
  grades: many(grades),
  recommendations: many(recommendations),
}));

export const studentProfilesRelations = relations(studentProfiles, ({ one }) => ({
  user: one(users, { fields: [studentProfiles.userId], references: [users.id] }),
}));

export const subjectsRelations = relations(subjects, ({ one, many }) => ({
  parent: one(subjects, { fields: [subjects.parentId], references: [subjects.id], relationName: 'subject_parent' }),
  children: many(subjects, { relationName: 'subject_parent' }),
  abilities: many(subjectAbilities),
}));

export const abilitiesRelations = relations(abilities, ({ many }) => ({
  subjects: many(subjectAbilities),
  careers: many(careerAbilities),
}));

export const subjectAbilitiesRelations = relations(subjectAbilities, ({ one }) => ({
  subject: one(subjects, { fields: [subjectAbilities.subjectId], references: [subjects.id] }),
  ability: one(abilities, { fields: [subjectAbilities.abilityId], references: [abilities.id] }),
}));

export const gradesRelations = relations(grades, ({ one }) => ({
  student: one(users, { fields: [grades.studentId], references: [users.id] }),
  subject: one(subjects, { fields: [grades.subjectId], references: [subjects.id] }),
}));

export const careersRelations = relations(careers, ({ many }) => ({
  abilities: many(careerAbilities),
}));

export const careerAbilitiesRelations = relations(careerAbilities, ({ one }) => ({
  career: one(careers, { fields: [careerAbilities.careerId], references: [careers.id] }),
  ability: one(abilities, { fields: [careerAbilities.abilityId], references: [abilities.id] }),
}));

export const recommendationsRelations = relations(recommendations, ({ one, many }) => ({
  student: one(users, { fields: [recommendations.studentId], references: [users.id] }),
  items: many(recommendationItems),
}));

export const recommendationItemsRelations = relations(recommendationItems, ({ one }) => ({
  recommendation: one(recommendations, { fields: [recommendationItems.recommendationId], references: [recommendations.id] }),
  career: one(careers, { fields: [recommendationItems.careerId], references: [careers.id] }),
}));
