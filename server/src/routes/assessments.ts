// Pancawaluya / Kompetensi assessments and talent mapping. Teachers write; students read their own (without notes).
import { type Assessment, type AssessmentInput, assessmentSchema, type TalentMapping, talentMappingSchema } from '@panca-talent/shared';
import { type AssessmentKind, assessmentItems, assessments, assessmentScores, talentMappings, users } from '@panca-talent/shared/schema';
import { and, asc, desc, eq, inArray, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import type { AppEnv } from '../env';
import { idParam } from '../lib/crud';
import { validate } from '../lib/validate';
import { findStudent } from './accounts';

const teacher = alias(users, 'teacher');
const kindQuery = validate('query', z.object({ kind: z.enum(['pancawaluya', 'kompetensi']).optional() }));

type ListOptions = { withNote: boolean; kind?: AssessmentKind; id?: number };

/** Newest first, scores in item display order. */
export async function listAssessments(db: Db, studentId: number | null, { withNote, kind, id }: ListOptions): Promise<Assessment[]> {
  const where: SQL[] = [];
  if (studentId !== null) where.push(eq(assessments.studentId, studentId));
  if (kind) where.push(eq(assessments.kind, kind));
  if (id !== undefined) where.push(eq(assessments.id, id));
  const rows = await db
    .select({
      id: assessments.id,
      studentId: assessments.studentId,
      kind: assessments.kind,
      date: assessments.date,
      note: assessments.note,
      teacherName: teacher.name,
    })
    .from(assessments)
    .leftJoin(teacher, eq(teacher.id, assessments.teacherId))
    .where(and(...where))
    .orderBy(desc(assessments.date), desc(assessments.id));
  if (!rows.length) return [];

  const scores = await db
    .select({ assessmentId: assessmentScores.assessmentId, itemId: assessmentScores.itemId, score: assessmentScores.score, evidenceUrl: assessmentScores.evidenceUrl })
    .from(assessmentScores)
    .innerJoin(assessmentItems, eq(assessmentItems.id, assessmentScores.itemId))
    .where(inArray(assessmentScores.assessmentId, rows.map((r) => r.id)))
    .orderBy(asc(assessmentItems.sort));
  const byAssessment = new Map<number, typeof scores>();
  for (const s of scores) byAssessment.set(s.assessmentId, [...(byAssessment.get(s.assessmentId) ?? []), s]);

  return rows.map(({ note, ...r }) => ({
    ...r,
    ...(withNote && { note }),
    scores: (byAssessment.get(r.id) ?? []).map(({ assessmentId: _, ...s }) => s),
  }));
}

/** Every item must exist, belong to the assessment's kind, and appear once. */
async function checkScores(db: Db, { kind, scores }: AssessmentInput): Promise<string | null> {
  const ids = scores.map((s) => s.itemId);
  if (new Set(ids).size !== ids.length) return 'Ada indikator yang dinilai dua kali';
  const items = await db.select({ id: assessmentItems.id, kind: assessmentItems.kind }).from(assessmentItems).where(inArray(assessmentItems.id, ids));
  if (items.length !== ids.length) return 'Indikator tidak dikenal';
  if (items.some((i) => i.kind !== kind)) return 'Indikator tidak sesuai jenis asesmen';
  return null;
}

export async function listTalentMappings(db: Db, studentId: number, withNote: boolean): Promise<TalentMapping[]> {
  const rows = await db
    .select({
      id: talentMappings.id,
      studentId: talentMappings.studentId,
      date: talentMappings.date,
      interest: talentMappings.interest,
      potential: talentMappings.potential,
      recommendation: talentMappings.recommendation,
      note: talentMappings.note,
      teacherName: teacher.name,
    })
    .from(talentMappings)
    .leftJoin(teacher, eq(teacher.id, talentMappings.teacherId))
    .where(eq(talentMappings.studentId, studentId))
    .orderBy(desc(talentMappings.date), desc(talentMappings.id));
  return rows.map(({ note, ...r }) => ({ ...r, ...(withNote && { note }) }));
}

const studentParam = validate('param', z.object({ id: z.coerce.number().int().positive() }));
const studentNotFound = 'Siswa tidak ditemukan';
const assessmentNotFound = 'Asesmen tidak ditemukan';
const mappingNotFound = 'Talent mapping tidak ditemukan';

/** Mounted under /teacher (teacher or admin). */
export const teacherAssessments = new Hono<AppEnv>()
  .get('/students/:id/assessments', studentParam, kindQuery, async (c) => {
    const { id } = c.req.valid('param');
    if (!(await findStudent(c.var.db, id))) return c.json({ error: studentNotFound }, 404);
    return c.json(await listAssessments(c.var.db, id, { withNote: true, kind: c.req.valid('query').kind }));
  })
  .post('/students/:id/assessments', studentParam, validate('json', assessmentSchema), async (c) => {
    const { db, user } = c.var;
    const { id: studentId } = c.req.valid('param');
    const input = c.req.valid('json');
    if (!(await findStudent(db, studentId))) return c.json({ error: studentNotFound }, 404);
    const problem = await checkScores(db, input);
    if (problem) return c.json({ error: problem }, 400);
    const id = await db.transaction(async (tx) => {
      const [row] = await tx.insert(assessments)
        .values({ studentId, teacherId: user.id, kind: input.kind, date: input.date, note: input.note })
        .returning({ id: assessments.id });
      await tx.insert(assessmentScores).values(input.scores.map((s) => ({ ...s, assessmentId: row!.id })));
      return row!.id;
    });
    return c.json((await listAssessments(db, studentId, { withNote: true, id }))[0], 201);
  })
  .get('/assessments/:id', idParam, async (c) => {
    const [row] = await listAssessments(c.var.db, null, { withNote: true, id: c.req.valid('param').id });
    return row ? c.json(row) : c.json({ error: assessmentNotFound }, 404);
  })
  // Replaces date, note and the full score set. The kind can't change; the original teacher stays the author.
  .put('/assessments/:id', idParam, validate('json', assessmentSchema), async (c) => {
    const { db } = c.var;
    const { id } = c.req.valid('param');
    const input = c.req.valid('json');
    const [existing] = await db.select({ studentId: assessments.studentId, kind: assessments.kind }).from(assessments).where(eq(assessments.id, id));
    if (!existing) return c.json({ error: assessmentNotFound }, 404);
    if (existing.kind !== input.kind) return c.json({ error: 'Jenis asesmen tidak bisa diubah' }, 400);
    const problem = await checkScores(db, input);
    if (problem) return c.json({ error: problem }, 400);
    await db.transaction(async (tx) => {
      await tx.update(assessments).set({ date: input.date, note: input.note }).where(eq(assessments.id, id));
      await tx.delete(assessmentScores).where(eq(assessmentScores.assessmentId, id));
      await tx.insert(assessmentScores).values(input.scores.map((s) => ({ ...s, assessmentId: id })));
    });
    return c.json((await listAssessments(db, existing.studentId, { withNote: true, id }))[0]);
  })
  .delete('/assessments/:id', idParam, async (c) => {
    const [row] = await c.var.db.delete(assessments).where(eq(assessments.id, c.req.valid('param').id)).returning({ id: assessments.id });
    return row ? c.body(null, 204) : c.json({ error: assessmentNotFound }, 404);
  })
  .get('/students/:id/talent-mappings', studentParam, async (c) => {
    const { id } = c.req.valid('param');
    if (!(await findStudent(c.var.db, id))) return c.json({ error: studentNotFound }, 404);
    return c.json(await listTalentMappings(c.var.db, id, true));
  })
  .post('/students/:id/talent-mappings', studentParam, validate('json', talentMappingSchema), async (c) => {
    const { db, user } = c.var;
    const { id: studentId } = c.req.valid('param');
    if (!(await findStudent(db, studentId))) return c.json({ error: studentNotFound }, 404);
    const [row] = await db.insert(talentMappings)
      .values({ ...c.req.valid('json'), studentId, teacherId: user.id })
      .returning({ id: talentMappings.id });
    return c.json((await listTalentMappings(db, studentId, true)).find((m) => m.id === row!.id), 201);
  })
  .put('/talent-mappings/:id', idParam, validate('json', talentMappingSchema), async (c) => {
    const { db } = c.var;
    const [row] = await db.update(talentMappings).set(c.req.valid('json'))
      .where(eq(talentMappings.id, c.req.valid('param').id))
      .returning({ id: talentMappings.id, studentId: talentMappings.studentId });
    if (!row) return c.json({ error: mappingNotFound }, 404);
    return c.json((await listTalentMappings(db, row.studentId, true)).find((m) => m.id === row.id));
  })
  .delete('/talent-mappings/:id', idParam, async (c) => {
    const [row] = await c.var.db.delete(talentMappings).where(eq(talentMappings.id, c.req.valid('param').id)).returning({ id: talentMappings.id });
    return row ? c.body(null, 204) : c.json({ error: mappingNotFound }, 404);
  });

/** Mounted under /me (student): own records, teacher notes left out. */
export const myAssessments = new Hono<AppEnv>()
  .get('/assessments', kindQuery, async (c) =>
    c.json(await listAssessments(c.var.db, c.var.user.id, { withNote: false, kind: c.req.valid('query').kind })))
  .get('/talent-mappings', async (c) => c.json(await listTalentMappings(c.var.db, c.var.user.id, false)));
