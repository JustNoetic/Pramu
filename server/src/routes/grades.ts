// Report grades. Students enter them; a teacher verifies each semester. Only verified semesters count for matching.
import { type GradeInput, type GradeSemester, gradesBulkSchema, rejectSchema, semesterRange } from '@panca-talent/shared';
import { gradeSemesters, grades as gradesTable, subjects, users } from '@panca-talent/shared/schema';
import { and, asc, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import type { AppEnv } from '../env';
import { validate } from '../lib/validate';
import { findStudent } from './accounts';

type SubjectRange = { id: number; name: string; classFrom: number; classTo: number };

/** One message per invalid entry; empty = valid. */
export function checkGrades(input: GradeInput[], subjectList: SubjectRange[]): string[] {
  const byId = new Map(subjectList.map((s) => [s.id, s]));
  const seen = new Set<string>();
  const errors: string[] = [];
  input.forEach((g, i) => {
    const s = byId.get(g.subjectId);
    if (!s) {
      errors.push(`grades.${i}: mapel ${g.subjectId} tidak dikenal`);
      return;
    }
    const [from, to] = semesterRange(s);
    if (g.semester < from || g.semester > to) errors.push(`grades.${i}: ${s.name} hanya di semester ${from}–${to}`);
    const key = `${g.subjectId}:${g.semester}`;
    if (seen.has(key)) errors.push(`grades.${i}: duplikat ${s.name} semester ${g.semester}`);
    seen.add(key);
  });
  return errors;
}

type GradeRow = { subjectId: number; semester: number; score: number };

/** Semesters whose set of (subject, score) differs between two grade lists. */
export function changedSemesters(before: GradeRow[], after: GradeRow[]): number[] {
  const fingerprint = (rows: GradeRow[]) => {
    const bySemester = new Map<number, string[]>();
    for (const g of rows) bySemester.set(g.semester, [...(bySemester.get(g.semester) ?? []), `${g.subjectId}=${g.score}`]);
    return new Map([...bySemester].map(([s, list]) => [s, list.sort().join(',')]));
  };
  const a = fingerprint(before);
  const b = fingerprint(after);
  return [...new Set([...a.keys(), ...b.keys()])].filter((s) => a.get(s) !== b.get(s)).sort((x, y) => x - y);
}

const listGrades = (db: Db, studentId: number) =>
  db.select({ subjectId: gradesTable.subjectId, semester: gradesTable.semester, score: gradesTable.score })
    .from(gradesTable)
    .where(eq(gradesTable.studentId, studentId))
    .orderBy(asc(gradesTable.subjectId), asc(gradesTable.semester));

const reviewer = alias(users, 'reviewer');

/** Status of each semester that has grades. */
export async function listGradeSemesters(db: Db, studentId: number): Promise<GradeSemester[]> {
  const rows = await db
    .select({
      semester: gradeSemesters.semester,
      status: gradeSemesters.status,
      submittedAt: gradeSemesters.submittedAt,
      reviewedAt: gradeSemesters.reviewedAt,
      rejectReason: gradeSemesters.rejectReason,
      reviewerName: reviewer.name,
    })
    .from(gradeSemesters)
    .leftJoin(reviewer, eq(reviewer.id, gradeSemesters.reviewedBy))
    .where(eq(gradeSemesters.studentId, studentId))
    .orderBy(asc(gradeSemesters.semester));
  return rows.map((r) => ({ ...r, submittedAt: r.submittedAt.toISOString(), reviewedAt: r.reviewedAt?.toISOString() ?? null }));
}

/**
 * Replaces a student's full grade set. Semesters that changed go back to pending, or straight to verified
 * when a teacher made the change (`reviewerId`). Semesters left without grades lose their status row.
 */
async function saveGrades(db: Db, studentId: number, input: GradeInput[], reviewerId: number | null) {
  const changed = changedSemesters(await listGrades(db, studentId), input);
  const filled = new Set(input.map((g) => g.semester));
  await db.transaction(async (tx) => {
    await tx.delete(gradesTable).where(eq(gradesTable.studentId, studentId));
    if (input.length) await tx.insert(gradesTable).values(input.map((g) => ({ ...g, studentId })));
    for (const semester of changed) {
      const key = and(eq(gradeSemesters.studentId, studentId), eq(gradeSemesters.semester, semester));
      if (!filled.has(semester)) {
        await tx.delete(gradeSemesters).where(key);
        continue;
      }
      const status = {
        status: reviewerId === null ? ('pending' as const) : ('verified' as const),
        submittedAt: new Date(),
        reviewedBy: reviewerId,
        reviewedAt: reviewerId === null ? null : new Date(),
        rejectReason: null,
      };
      await tx.insert(gradeSemesters).values({ studentId, semester, ...status })
        .onConflictDoUpdate({ target: [gradeSemesters.studentId, gradeSemesters.semester], set: status });
    }
  });
}

/** PUT handler body shared by the student and teacher routes. */
async function replaceGrades(db: Db, studentId: number, input: GradeInput[], reviewerId: number | null) {
  const errors = checkGrades(input, await db.select().from(subjects));
  if (errors.length) return { errors };
  await saveGrades(db, studentId, input, reviewerId);
  return { errors: [] };
}

const invalid = (errors: string[]) => ({ error: 'Data tidak valid', issues: errors.map((message) => ({ message })) });

/** Mounted under /me/grades (student). */
export const grades = new Hono<AppEnv>()
  .get('/', async (c) => c.json(await listGrades(c.var.db, c.var.user.id)))
  .get('/semesters', async (c) => c.json(await listGradeSemesters(c.var.db, c.var.user.id)))
  // Replaces the student's full grade set (the form always sends everything).
  .put('/', validate('json', gradesBulkSchema), async (c) => {
    const { db, user } = c.var;
    const { errors } = await replaceGrades(db, user.id, c.req.valid('json').grades, null);
    if (errors.length) return c.json(invalid(errors), 400);
    return c.json(await listGrades(db, user.id));
  });

const studentParam = validate('param', z.object({ id: z.coerce.number().int().positive() }));
const semesterParam = validate('param', z.object({ id: z.coerce.number().int().positive(), semester: z.coerce.number().int().min(1).max(6) }));
const studentNotFound = 'Siswa tidak ditemukan';

/** Mounted under /teacher (teacher or admin). */
export const teacherGrades = new Hono<AppEnv>()
  .get('/students/:id/grades', studentParam, async (c) => {
    const { id } = c.req.valid('param');
    if (!(await findStudent(c.var.db, id))) return c.json({ error: studentNotFound }, 404);
    return c.json(await listGrades(c.var.db, id));
  })
  .get('/students/:id/grades/semesters', studentParam, async (c) => {
    const { id } = c.req.valid('param');
    if (!(await findStudent(c.var.db, id))) return c.json({ error: studentNotFound }, 404);
    return c.json(await listGradeSemesters(c.var.db, id));
  })
  // A teacher's corrections are verified at once.
  .put('/students/:id/grades', studentParam, validate('json', gradesBulkSchema), async (c) => {
    const { db, user } = c.var;
    const { id } = c.req.valid('param');
    if (!(await findStudent(db, id))) return c.json({ error: studentNotFound }, 404);
    const { errors } = await replaceGrades(db, id, c.req.valid('json').grades, user.id);
    if (errors.length) return c.json(invalid(errors), 400);
    return c.json(await listGrades(db, id));
  })
  .post('/students/:id/grades/:semester/verify', semesterParam, async (c) => {
    const { id, semester } = c.req.valid('param');
    const [row] = await c.var.db.update(gradeSemesters)
      .set({ status: 'verified', reviewedBy: c.var.user.id, reviewedAt: sql`now()`, rejectReason: null })
      .where(and(eq(gradeSemesters.studentId, id), eq(gradeSemesters.semester, semester)))
      .returning({ semester: gradeSemesters.semester });
    return row ? c.body(null, 204) : c.json({ error: 'Semester ini belum punya nilai' }, 404);
  })
  .post('/students/:id/grades/:semester/reject', semesterParam, validate('json', rejectSchema), async (c) => {
    const { id, semester } = c.req.valid('param');
    const [row] = await c.var.db.update(gradeSemesters)
      .set({ status: 'rejected', reviewedBy: c.var.user.id, reviewedAt: sql`now()`, rejectReason: c.req.valid('json').reason })
      .where(and(eq(gradeSemesters.studentId, id), eq(gradeSemesters.semester, semester)))
      .returning({ semester: gradeSemesters.semester });
    return row ? c.body(null, 204) : c.json({ error: 'Semester ini belum punya nilai' }, 404);
  });
