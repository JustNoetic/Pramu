import { assessmentItems, careers, subjects } from '@panca-talent/shared/schema';
import { asc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../env';
import { validate } from '../lib/validate';

export const catalog = new Hono<AppEnv>()
  .get('/subjects', async (c) => c.json(await c.var.db.select().from(subjects).orderBy(asc(subjects.id))))
  .get('/assessment-items', async (c) => c.json(await c.var.db.select().from(assessmentItems).orderBy(asc(assessmentItems.sort))))
  .get('/careers', async (c) => c.json(await c.var.db.select().from(careers).orderBy(careers.department, careers.title)))
  .get('/careers/:id', validate('param', z.object({ id: z.coerce.number().int().positive() })), async (c) => {
    const { id } = c.req.valid('param');
    const career = await c.var.db.query.careers.findFirst({
      where: eq(careers.id, id),
      with: { abilities: { with: { ability: true } } },
    });
    return career ? c.json(career) : c.json({ error: 'Karier tidak ditemukan' }, 404);
  });
