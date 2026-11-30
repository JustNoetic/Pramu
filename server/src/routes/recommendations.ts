import {
  careerCompetencies,
  careers,
  competencies,
  grades,
  recommendationItems,
  recommendations as recTable,
  subjectCompetencies,
  subjects,
} from '@pramu/shared/schema';
import { and, asc, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import type { AppEnv } from '../env';
import { validate } from '../lib/validate';
import type { BreakdownItem } from '@pramu/shared';
import { ALGO_VERSION, matchCareers } from '../matching';

async function load(db: Db, id: number, studentId: number) {
  const [rec] = await db.select().from(recTable).where(and(eq(recTable.id, id), eq(recTable.studentId, studentId)));
  if (!rec) return null;
  const items = await db
    .select({
      rank: recommendationItems.rank,
      score: recommendationItems.score,
      breakdown: recommendationItems.breakdown,
      career: { id: careers.id, code: careers.code, title: careers.title, department: careers.department, kkniLevel: careers.kkniLevel },
    })
    .from(recommendationItems)
    .innerJoin(careers, eq(careers.id, recommendationItems.careerId))
    .where(eq(recommendationItems.recommendationId, id))
    .orderBy(asc(recommendationItems.rank));
  return { ...rec, items: items.map((i) => ({ ...i, breakdown: i.breakdown as BreakdownItem[] })) };
}

const idParam = validate('param', z.object({ id: z.coerce.number().int().positive() }));

export const recommendations = new Hono<AppEnv>()
  .post('/', async (c) => {
    const { db } = c.var;
    const studentId = c.var.user.id;
    const [gradeRows, subjectRows, subjectWeights, careerWeights, compRows] = await Promise.all([
      db.select().from(grades).where(eq(grades.studentId, studentId)),
      db.select({ id: subjects.id, parentId: subjects.parentId }).from(subjects),
      db.select().from(subjectCompetencies),
      db.select().from(careerCompetencies),
      db.select({ id: competencies.id, code: competencies.code, name: competencies.name }).from(competencies),
    ]);
    if (!gradeRows.length) return c.json({ error: 'Isi nilai rapor terlebih dahulu' }, 400);

    const matches = matchCareers({ grades: gradeRows, subjects: subjectRows, subjectCompetencies: subjectWeights, careerCompetencies: careerWeights });
    const comp = new Map(compRows.map((k) => [k.id, k]));

    const id = await db.transaction(async (tx) => {
      const [rec] = await tx.insert(recTable).values({ studentId, algoVersion: ALGO_VERSION }).returning({ id: recTable.id });
      const recId = rec!.id;
      if (matches.length) {
        await tx.insert(recommendationItems).values(matches.map((m, i) => ({
          recommendationId: recId,
          careerId: m.careerId,
          rank: i + 1,
          score: m.score,
          breakdown: m.breakdown.map((b): BreakdownItem => {
            const k = comp.get(b.competencyId)!;
            return { ...b, code: k.code, name: k.name };
          }),
        })));
      }
      return recId;
    });
    return c.json(await load(db, id, studentId), 201);
  })
  .get('/', async (c) =>
    c.json(await c.var.db.select().from(recTable)
      .where(eq(recTable.studentId, c.var.user.id))
      .orderBy(desc(recTable.createdAt), desc(recTable.id))))
  .get('/:id', idParam, async (c) => {
    const rec = await load(c.var.db, c.req.valid('param').id, c.var.user.id);
    return rec ? c.json(rec) : c.json({ error: 'Hasil rekomendasi tidak ditemukan' }, 404);
  });
