// Achievements (prestasi): students submit (pending), teachers verify or reject; teacher entries are verified at once.
// Also the teacher's review queue (pending grade semesters + achievements).
import { type Achievement, achievementSchema, rejectSchema, type ReviewQueue } from '@panca-talent/shared';
import { achievements, gradeSemesters, grades, studentProfiles, users } from '@panca-talent/shared/schema';
import { and, asc, count, desc, eq, type SQL, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import type { AppEnv } from '../env';
import { idParam } from '../lib/crud';
import { validate } from '../lib/validate';
import { findStudent } from './accounts';

const reviewer = alias(users, 'reviewer');
const student = alias(users, 'student');

const achievementColumns = {
  id: achievements.id,
  studentId: achievements.studentId,
  name: achievements.name,
  field: achievements.field,
  level: achievements.level,
  result: achievements.result,
  date: achievements.date,
  evidenceUrl: achievements.evidenceUrl,
  status: achievements.status,
  rejectReason: achievements.rejectReason,
  reviewedAt: achievements.reviewedAt,
  reviewerName: reviewer.name,
  createdAt: achievements.createdAt,
};

type Row = Omit<Achievement, 'reviewedAt' | 'createdAt'> & { reviewedAt: Date | null; createdAt: Date };
const toJson = <T extends Row>(r: T) => ({ ...r, reviewedAt: r.reviewedAt?.toISOString() ?? null, createdAt: r.createdAt.toISOString() });

export async function listAchievements(db: Db, where: SQL): Promise<Achievement[]> {
  const rows = await db.select(achievementColumns).from(achievements)
    .leftJoin(reviewer, eq(reviewer.id, achievements.reviewedBy))
    .where(where)
    .orderBy(sql`${achievements.date} desc nulls last`, desc(achievements.id));
  return rows.map(toJson);
}

const one = async (db: Db, id: number) => (await listAchievements(db, eq(achievements.id, id)))[0];

const notFound = 'Prestasi tidak ditemukan';
const studentNotFound = 'Siswa tidak ditemukan';

/** Mounted under /me/achievements (student). Any edit sends the record back to pending. */
export const myAchievements = new Hono<AppEnv>()
  .get('/', async (c) => c.json(await listAchievements(c.var.db, eq(achievements.studentId, c.var.user.id))))
  .post('/', validate('json', achievementSchema), async (c) => {
    const { db, user } = c.var;
    const [row] = await db.insert(achievements)
      .values({ ...c.req.valid('json'), studentId: user.id, submittedBy: user.id, status: 'pending' })
      .returning({ id: achievements.id });
    return c.json(await one(db, row!.id), 201);
  })
  .put('/:id', idParam, validate('json', achievementSchema), async (c) => {
    const { db, user } = c.var;
    const [row] = await db.update(achievements)
      .set({ ...c.req.valid('json'), status: 'pending', reviewedBy: null, reviewedAt: null, rejectReason: null })
      .where(and(eq(achievements.id, c.req.valid('param').id), eq(achievements.studentId, user.id)))
      .returning({ id: achievements.id });
    return row ? c.json(await one(db, row.id)) : c.json({ error: notFound }, 404);
  })
  .delete('/:id', idParam, async (c) => {
    const [row] = await c.var.db.delete(achievements)
      .where(and(eq(achievements.id, c.req.valid('param').id), eq(achievements.studentId, c.var.user.id)))
      .returning({ id: achievements.id });
    return row ? c.body(null, 204) : c.json({ error: notFound }, 404);
  });

const studentParam = validate('param', z.object({ id: z.coerce.number().int().positive() }));

/** Mounted under /teacher (teacher or admin). */
export const teacherAchievements = new Hono<AppEnv>()
  .get('/students/:id/achievements', studentParam, async (c) => {
    const { id } = c.req.valid('param');
    if (!(await findStudent(c.var.db, id))) return c.json({ error: studentNotFound }, 404);
    return c.json(await listAchievements(c.var.db, eq(achievements.studentId, id)));
  })
  .post('/students/:id/achievements', studentParam, validate('json', achievementSchema), async (c) => {
    const { db, user } = c.var;
    const { id: studentId } = c.req.valid('param');
    if (!(await findStudent(db, studentId))) return c.json({ error: studentNotFound }, 404);
    const [row] = await db.insert(achievements)
      .values({ ...c.req.valid('json'), studentId, submittedBy: user.id, status: 'verified', reviewedBy: user.id, reviewedAt: new Date() })
      .returning({ id: achievements.id });
    return c.json(await one(db, row!.id), 201);
  })
  .put('/achievements/:id', idParam, validate('json', achievementSchema), async (c) => {
    const { db, user } = c.var;
    const [row] = await db.update(achievements)
      .set({ ...c.req.valid('json'), status: 'verified', reviewedBy: user.id, reviewedAt: new Date(), rejectReason: null })
      .where(eq(achievements.id, c.req.valid('param').id))
      .returning({ id: achievements.id });
    return row ? c.json(await one(db, row.id)) : c.json({ error: notFound }, 404);
  })
  .delete('/achievements/:id', idParam, async (c) => {
    const [row] = await c.var.db.delete(achievements).where(eq(achievements.id, c.req.valid('param').id)).returning({ id: achievements.id });
    return row ? c.body(null, 204) : c.json({ error: notFound }, 404);
  })
  .post('/achievements/:id/verify', idParam, async (c) => {
    const { db, user } = c.var;
    const [row] = await db.update(achievements)
      .set({ status: 'verified', reviewedBy: user.id, reviewedAt: new Date(), rejectReason: null })
      .where(eq(achievements.id, c.req.valid('param').id))
      .returning({ id: achievements.id });
    return row ? c.json(await one(db, row.id)) : c.json({ error: notFound }, 404);
  })
  .post('/achievements/:id/reject', idParam, validate('json', rejectSchema), async (c) => {
    const { db, user } = c.var;
    const [row] = await db.update(achievements)
      .set({ status: 'rejected', reviewedBy: user.id, reviewedAt: new Date(), rejectReason: c.req.valid('json').reason })
      .where(eq(achievements.id, c.req.valid('param').id))
      .returning({ id: achievements.id });
    return row ? c.json(await one(db, row.id)) : c.json({ error: notFound }, 404);
  })
  .get('/reviews', async (c) => {
    const { db } = c.var;
    const studentRef = { studentName: student.name, nis: sql<string>`${student.nis}`, className: studentProfiles.className };
    const pendingGrades = await db
      .select({ studentId: gradeSemesters.studentId, ...studentRef, semester: gradeSemesters.semester, submittedAt: gradeSemesters.submittedAt, count: count(grades.id) })
      .from(gradeSemesters)
      .innerJoin(student, eq(student.id, gradeSemesters.studentId))
      .leftJoin(studentProfiles, eq(studentProfiles.userId, gradeSemesters.studentId))
      .leftJoin(grades, and(eq(grades.studentId, gradeSemesters.studentId), eq(grades.semester, gradeSemesters.semester)))
      .where(eq(gradeSemesters.status, 'pending'))
      .groupBy(gradeSemesters.studentId, student.name, student.nis, studentProfiles.className, gradeSemesters.semester, gradeSemesters.submittedAt)
      .orderBy(asc(gradeSemesters.submittedAt));
    const pendingAchievements = await db
      .select({ ...achievementColumns, ...studentRef })
      .from(achievements)
      .innerJoin(student, eq(student.id, achievements.studentId))
      .leftJoin(studentProfiles, eq(studentProfiles.userId, achievements.studentId))
      .leftJoin(reviewer, eq(reviewer.id, achievements.reviewedBy))
      .where(eq(achievements.status, 'pending'))
      .orderBy(asc(achievements.createdAt));
    const queue: ReviewQueue = {
      grades: pendingGrades.map((g) => ({ ...g, submittedAt: g.submittedAt.toISOString() })),
      achievements: pendingAchievements.map(toJson),
    };
    return c.json(queue);
  });
