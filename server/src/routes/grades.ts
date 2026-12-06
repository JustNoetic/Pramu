import { type GradeInput, gradesBulkSchema, semesterRange } from '@panca-talent/shared';
import { grades as gradesTable, subjects } from '@panca-talent/shared/schema';
import { asc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import type { Db } from '../db/client';
import type { AppEnv } from '../env';
import { validate } from '../lib/validate';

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

const list = (db: Db, studentId: number) =>
  db.select({ subjectId: gradesTable.subjectId, semester: gradesTable.semester, score: gradesTable.score })
    .from(gradesTable)
    .where(eq(gradesTable.studentId, studentId))
    .orderBy(asc(gradesTable.subjectId), asc(gradesTable.semester));

export const grades = new Hono<AppEnv>()
  .get('/', async (c) => c.json(await list(c.var.db, c.var.user.id)))
  // Replaces the student's full grade set (the form always sends everything).
  .put('/', validate('json', gradesBulkSchema), async (c) => {
    const { db } = c.var;
    const studentId = c.var.user.id;
    const input = c.req.valid('json').grades;
    const errors = checkGrades(input, await db.select().from(subjects));
    if (errors.length) return c.json({ error: 'Data tidak valid', issues: errors.map((message) => ({ message })) }, 400);

    await db.transaction(async (tx) => {
      await tx.delete(gradesTable).where(eq(gradesTable.studentId, studentId));
      if (input.length) await tx.insert(gradesTable).values(input.map((g) => ({ ...g, studentId })));
    });
    return c.json(await list(db, studentId));
  });
