import { zValidator } from '@hono/zod-validator';
import { careers, subjects } from '@talenta/shared/schema';
import { asc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { db } from '../db/client';

export const catalog = new Hono()
  .get('/subjects', async (c) => c.json(await db.select().from(subjects).orderBy(asc(subjects.id))))
  .get('/careers', async (c) => c.json(await db.select().from(careers).orderBy(careers.department, careers.title)))
  .get('/careers/:id', zValidator('param', z.object({ id: z.coerce.number().int().positive() })), async (c) => {
    const { id } = c.req.valid('param');
    const career = await db.query.careers.findFirst({
      where: eq(careers.id, id),
      with: { competencies: { with: { competency: true } } },
    });
    return career ? c.json(career) : c.json({ error: 'Karier tidak ditemukan' }, 404);
  });
