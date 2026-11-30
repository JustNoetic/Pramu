// Drizzle tables. Column names: camelCase here, snake_case in DB (casing: 'snake_case').
import { relations, sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  check,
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

export const roleEnum = pgEnum('role', ['student', 'admin']);
export const genderEnum = pgEnum('gender', ['L', 'P']);
export const subjectGroupEnum = pgEnum('subject_group', ['umum', 'kejuruan', 'konsentrasi', 'pilihan', 'mulok', 'pkl']);
export const departmentEnum = pgEnum('department', ['front_office', 'housekeeping', 'fnb_service', 'fnb_production', 'general']);
export const competencyTypeEnum = pgEnum('competency_type', ['hard', 'soft']);

export type Role = (typeof roleEnum.enumValues)[number];
export type SubjectGroup = (typeof subjectGroupEnum.enumValues)[number];
export type Department = (typeof departmentEnum.enumValues)[number];
export type CompetencyType = (typeof competencyTypeEnum.enumValues)[number];

const weight = () => real().notNull();
const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();

export const users = pgTable('users', {
  id: serial().primaryKey(),
  email: varchar({ length: 255 }).notNull().unique(),
  passwordHash: text().notNull(),
  role: roleEnum().notNull().default('student'),
  createdAt: createdAt(),
});

export const schools = pgTable('schools', {
  id: serial().primaryKey(),
  npsn: varchar({ length: 8 }).notNull().unique(),
  name: text().notNull(),
  city: text().notNull(),
});

export const studentProfiles = pgTable('student_profiles', {
  userId: integer().primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  fullName: text().notNull(),
  schoolId: integer().references(() => schools.id),
  graduationYear: smallint().notNull(),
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

export const competencies = pgTable('competencies', {
  id: serial().primaryKey(),
  code: varchar({ length: 32 }).notNull().unique(),
  name: text().notNull(),
  type: competencyTypeEnum().notNull(),
  department: departmentEnum().notNull(),
});

export const subjectCompetencies = pgTable(
  'subject_competencies',
  {
    subjectId: integer().notNull().references(() => subjects.id, { onDelete: 'cascade' }),
    competencyId: integer().notNull().references(() => competencies.id, { onDelete: 'cascade' }),
    weight: weight(),
  },
  (t) => [
    primaryKey({ columns: [t.subjectId, t.competencyId] }),
    check('subject_competencies_weight', sql`${t.weight} between 0 and 1`),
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

export const careerCompetencies = pgTable(
  'career_competencies',
  {
    careerId: integer().notNull().references(() => careers.id, { onDelete: 'cascade' }),
    competencyId: integer().notNull().references(() => competencies.id, { onDelete: 'cascade' }),
    weight: weight(),
    minLevel: real().notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.careerId, t.competencyId] }),
    check('career_competencies_weight', sql`${t.weight} between 0 and 1`),
    check('career_competencies_min_level', sql`${t.minLevel} between 0 and 1`),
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

// Relations (for db.query.*)
export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(studentProfiles),
  grades: many(grades),
  recommendations: many(recommendations),
}));

export const studentProfilesRelations = relations(studentProfiles, ({ one }) => ({
  user: one(users, { fields: [studentProfiles.userId], references: [users.id] }),
  school: one(schools, { fields: [studentProfiles.schoolId], references: [schools.id] }),
}));

export const subjectsRelations = relations(subjects, ({ one, many }) => ({
  parent: one(subjects, { fields: [subjects.parentId], references: [subjects.id], relationName: 'subject_parent' }),
  children: many(subjects, { relationName: 'subject_parent' }),
  competencies: many(subjectCompetencies),
}));

export const competenciesRelations = relations(competencies, ({ many }) => ({
  subjects: many(subjectCompetencies),
  careers: many(careerCompetencies),
}));

export const subjectCompetenciesRelations = relations(subjectCompetencies, ({ one }) => ({
  subject: one(subjects, { fields: [subjectCompetencies.subjectId], references: [subjects.id] }),
  competency: one(competencies, { fields: [subjectCompetencies.competencyId], references: [competencies.id] }),
}));

export const gradesRelations = relations(grades, ({ one }) => ({
  student: one(users, { fields: [grades.studentId], references: [users.id] }),
  subject: one(subjects, { fields: [grades.subjectId], references: [subjects.id] }),
}));

export const careersRelations = relations(careers, ({ many }) => ({
  competencies: many(careerCompetencies),
}));

export const careerCompetenciesRelations = relations(careerCompetencies, ({ one }) => ({
  career: one(careers, { fields: [careerCompetencies.careerId], references: [careers.id] }),
  competency: one(competencies, { fields: [careerCompetencies.competencyId], references: [competencies.id] }),
}));

export const recommendationsRelations = relations(recommendations, ({ one, many }) => ({
  student: one(users, { fields: [recommendations.studentId], references: [users.id] }),
  items: many(recommendationItems),
}));

export const recommendationItemsRelations = relations(recommendationItems, ({ one }) => ({
  recommendation: one(recommendations, { fields: [recommendationItems.recommendationId], references: [recommendations.id] }),
  career: one(careers, { fields: [recommendationItems.careerId], references: [careers.id] }),
}));
