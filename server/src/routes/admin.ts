import { careerSchema, careerWeightSchema, competencySchema, schoolSchema, subjectSchema, subjectWeightSchema } from '@pramu/shared';
import { careerCompetencies, careers, competencies, schools, subjectCompetencies, subjects } from '@pramu/shared/schema';
import { and, asc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import type { AppEnv } from '../env';
import { requireAuth } from '../lib/auth';
import { crud } from '../lib/crud';
import { validate } from '../lib/validate';

/** Matching supports one level of nesting: parent → sub-mapel. */
async function checkSubjectParent(db: Db, input: { parentId?: number | null }, id?: number) {
  if (input.parentId == null) return null;
  if (input.parentId === id) return 'Mapel tidak bisa menjadi induk dirinya sendiri';
  const [parent] = await db.select({ parentId: subjects.parentId }).from(subjects).where(eq(subjects.id, input.parentId));
  if (!parent) return 'Mapel induk tidak ditemukan';
  if (parent.parentId !== null) return 'Mapel induk tidak boleh berupa sub-mapel';
  if (id !== undefined) {
    const [child] = await db.select({ id: subjects.id }).from(subjects).where(eq(subjects.parentId, id)).limit(1);
    if (child) return 'Mapel ini punya sub-mapel, jadi tidak bisa menjadi sub-mapel';
  }
  return null;
}

const positiveId = z.coerce.number().int().positive();
const optionalFilter = (key: string) => validate('query', z.object({ [key]: positiveId.optional() }));
const subjectKey = validate('param', z.object({ subjectId: positiveId, competencyId: positiveId }));
const careerKey = validate('param', z.object({ careerId: positiveId, competencyId: positiveId }));
const notFound = 'Bobot tidak ditemukan';

const weights = new Hono<AppEnv>()
  .get('/subjects', optionalFilter('subjectId'), async (c) => {
    const { subjectId } = c.req.valid('query') as { subjectId?: number };
    return c.json(await c.var.db.select().from(subjectCompetencies)
      .where(subjectId ? eq(subjectCompetencies.subjectId, subjectId) : undefined)
      .orderBy(asc(subjectCompetencies.subjectId), asc(subjectCompetencies.competencyId)));
  })
  .put('/subjects/:subjectId/:competencyId', subjectKey, validate('json', subjectWeightSchema.pick({ weight: true })), async (c) => {
    const values = { ...c.req.valid('param'), ...c.req.valid('json') };
    const [row] = await c.var.db.insert(subjectCompetencies).values(values)
      .onConflictDoUpdate({ target: [subjectCompetencies.subjectId, subjectCompetencies.competencyId], set: { weight: values.weight } })
      .returning();
    return c.json(row);
  })
  .delete('/subjects/:subjectId/:competencyId', subjectKey, async (c) => {
    const { subjectId, competencyId } = c.req.valid('param');
    const [row] = await c.var.db.delete(subjectCompetencies)
      .where(and(eq(subjectCompetencies.subjectId, subjectId), eq(subjectCompetencies.competencyId, competencyId)))
      .returning();
    return row ? c.body(null, 204) : c.json({ error: notFound }, 404);
  })
  .get('/careers', optionalFilter('careerId'), async (c) => {
    const { careerId } = c.req.valid('query') as { careerId?: number };
    return c.json(await c.var.db.select().from(careerCompetencies)
      .where(careerId ? eq(careerCompetencies.careerId, careerId) : undefined)
      .orderBy(asc(careerCompetencies.careerId), asc(careerCompetencies.competencyId)));
  })
  .put('/careers/:careerId/:competencyId', careerKey, validate('json', careerWeightSchema.pick({ weight: true, minLevel: true })), async (c) => {
    const values = { ...c.req.valid('param'), ...c.req.valid('json') };
    const [row] = await c.var.db.insert(careerCompetencies).values(values)
      .onConflictDoUpdate({
        target: [careerCompetencies.careerId, careerCompetencies.competencyId],
        set: { weight: values.weight, minLevel: values.minLevel ?? 0 },
      })
      .returning();
    return c.json(row);
  })
  .delete('/careers/:careerId/:competencyId', careerKey, async (c) => {
    const { careerId, competencyId } = c.req.valid('param');
    const [row] = await c.var.db.delete(careerCompetencies)
      .where(and(eq(careerCompetencies.careerId, careerId), eq(careerCompetencies.competencyId, competencyId)))
      .returning();
    return row ? c.body(null, 204) : c.json({ error: notFound }, 404);
  });

export const admin = new Hono<AppEnv>()
  .use(requireAuth('admin'))
  .route('/schools', crud(schools, { schema: schoolSchema, notFound: 'Sekolah tidak ditemukan' }))
  .route('/subjects', crud(subjects, { schema: subjectSchema, notFound: 'Mapel tidak ditemukan', check: checkSubjectParent }))
  .route('/competencies', crud(competencies, { schema: competencySchema, notFound: 'Kompetensi tidak ditemukan' }))
  .route('/careers', crud(careers, { schema: careerSchema, notFound: 'Karier tidak ditemukan' }))
  .route('/weights', weights);
