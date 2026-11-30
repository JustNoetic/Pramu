import { profileSchema } from '@pramu/shared';
import { schools, studentProfiles } from '@pramu/shared/schema';
import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { validate } from '../lib/validate';

export const profile = new Hono<AppEnv>()
  .get('/', async (c) => {
    const [row] = await c.var.db.select().from(studentProfiles).where(eq(studentProfiles.userId, c.var.user.id));
    return c.json(row ?? null);
  })
  .put('/', validate('json', profileSchema), async (c) => {
    const input = c.req.valid('json');
    if (input.schoolId != null) {
      const [school] = await c.var.db.select({ id: schools.id }).from(schools).where(eq(schools.id, input.schoolId));
      if (!school) return c.json({ error: 'Sekolah tidak ditemukan' }, 400);
    }
    const values = { ...input, userId: c.var.user.id };
    const [row] = await c.var.db.insert(studentProfiles).values(values)
      .onConflictDoUpdate({ target: studentProfiles.userId, set: values })
      .returning();
    return c.json(row);
  });
