import { abilitySchema, careerSchema, careerWeightSchema, subjectSchema, subjectWeightSchema } from '@panca-talent/shared';
import { abilities, careerAbilities, careers, subjectAbilities, subjects } from '@panca-talent/shared/schema';
import { and, asc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import type { AppEnv } from '../env';
import { requireAuth } from '../lib/auth';
import { crud } from '../lib/crud';
import { validate } from '../lib/validate';
import { teachers } from './accounts';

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
const subjectKey = validate('param', z.object({ subjectId: positiveId, abilityId: positiveId }));
const careerKey = validate('param', z.object({ careerId: positiveId, abilityId: positiveId }));
const notFound = 'Bobot tidak ditemukan';

const weights = new Hono<AppEnv>()
  .get('/subjects', optionalFilter('subjectId'), async (c) => {
    const { subjectId } = c.req.valid('query') as { subjectId?: number };
    return c.json(await c.var.db.select().from(subjectAbilities)
      .where(subjectId ? eq(subjectAbilities.subjectId, subjectId) : undefined)
      .orderBy(asc(subjectAbilities.subjectId), asc(subjectAbilities.abilityId)));
  })
  .put('/subjects/:subjectId/:abilityId', subjectKey, validate('json', subjectWeightSchema.pick({ weight: true })), async (c) => {
    const values = { ...c.req.valid('param'), ...c.req.valid('json') };
    const [row] = await c.var.db.insert(subjectAbilities).values(values)
      .onConflictDoUpdate({ target: [subjectAbilities.subjectId, subjectAbilities.abilityId], set: { weight: values.weight } })
      .returning();
    return c.json(row);
  })
  .delete('/subjects/:subjectId/:abilityId', subjectKey, async (c) => {
    const { subjectId, abilityId } = c.req.valid('param');
    const [row] = await c.var.db.delete(subjectAbilities)
      .where(and(eq(subjectAbilities.subjectId, subjectId), eq(subjectAbilities.abilityId, abilityId)))
      .returning();
    return row ? c.body(null, 204) : c.json({ error: notFound }, 404);
  })
  .get('/careers', optionalFilter('careerId'), async (c) => {
    const { careerId } = c.req.valid('query') as { careerId?: number };
    return c.json(await c.var.db.select().from(careerAbilities)
      .where(careerId ? eq(careerAbilities.careerId, careerId) : undefined)
      .orderBy(asc(careerAbilities.careerId), asc(careerAbilities.abilityId)));
  })
  .put('/careers/:careerId/:abilityId', careerKey, validate('json', careerWeightSchema.pick({ weight: true, minLevel: true })), async (c) => {
    const values = { ...c.req.valid('param'), ...c.req.valid('json') };
    const [row] = await c.var.db.insert(careerAbilities).values(values)
      .onConflictDoUpdate({
        target: [careerAbilities.careerId, careerAbilities.abilityId],
        set: { weight: values.weight, minLevel: values.minLevel ?? 0 },
      })
      .returning();
    return c.json(row);
  })
  .delete('/careers/:careerId/:abilityId', careerKey, async (c) => {
    const { careerId, abilityId } = c.req.valid('param');
    const [row] = await c.var.db.delete(careerAbilities)
      .where(and(eq(careerAbilities.careerId, careerId), eq(careerAbilities.abilityId, abilityId)))
      .returning();
    return row ? c.body(null, 204) : c.json({ error: notFound }, 404);
  });

export const admin = new Hono<AppEnv>()
  .use(requireAuth('admin'))
  .route('/teachers', teachers)
  .route('/subjects', crud(subjects, { schema: subjectSchema, notFound: 'Mapel tidak ditemukan', check: checkSubjectParent }))
  .route('/abilities', crud(abilities, { schema: abilitySchema, notFound: 'Kemampuan tidak ditemukan' }))
  .route('/careers', crud(careers, { schema: careerSchema, notFound: 'Karier tidak ditemukan' }))
  .route('/weights', weights);
