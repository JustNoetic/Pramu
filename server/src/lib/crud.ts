// Generic admin CRUD for tables with a serial `id`: GET / · GET /:id · POST / · PATCH /:id · DELETE /:id.
// Constraint errors (duplicate code, still referenced, ...) are mapped globally in app.onError.
import { asc, eq } from 'drizzle-orm';
import type { AnyPgColumn, PgTable } from 'drizzle-orm/pg-core';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import type { AppEnv } from '../env';
import { validate } from './validate';

type IdTable = PgTable & { id: AnyPgColumn };
type Row = Record<string, unknown>;

type Options<S extends z.ZodObject> = {
  schema: S;
  notFound: string;
  /** Extra checks that need the DB. Return an error message, or null when valid. */
  check?: (db: Db, input: Partial<z.infer<S>>, id?: number) => Promise<string | null>;
};

export const idParam = validate('param', z.object({ id: z.coerce.number().int().positive() }));

export function crud<T extends IdTable, S extends z.ZodObject>(table: T, { schema, notFound, check }: Options<S>) {
  const byId = (id: number) => eq(table.id, id);
  type Insert = T['$inferInsert'];

  return new Hono<AppEnv>()
    .get('/', async (c) => c.json((await c.var.db.select().from(table as PgTable).orderBy(asc(table.id))) as Row[]))
    .get('/:id', idParam, async (c) => {
      const [row] = (await c.var.db.select().from(table as PgTable).where(byId(c.req.valid('param').id))) as Row[];
      return row ? c.json(row) : c.json({ error: notFound }, 404);
    })
    .post('/', validate('json', schema), async (c) => {
      const input = c.req.valid('json') as z.infer<S>;
      const problem = await check?.(c.var.db, input);
      if (problem) return c.json({ error: problem }, 400);
      const [row] = (await c.var.db.insert(table).values(input as Insert).returning()) as Row[];
      return c.json(row!, 201);
    })
    .patch('/:id', idParam, validate('json', schema.partial()), async (c) => {
      const { id } = c.req.valid('param');
      const input = c.req.valid('json') as Partial<z.infer<S>>;
      if (!Object.keys(input).length) return c.json({ error: 'Tidak ada perubahan' }, 400);
      const problem = await check?.(c.var.db, input, id);
      if (problem) return c.json({ error: problem }, 400);
      const [row] = (await c.var.db.update(table).set(input as Partial<Insert>).where(byId(id)).returning()) as Row[];
      return row ? c.json(row) : c.json({ error: notFound }, 404);
    })
    .delete('/:id', idParam, async (c) => {
      const [row] = await c.var.db.delete(table).where(byId(c.req.valid('param').id)).returning({ id: table.id });
      return row ? c.body(null, 204) : c.json({ error: notFound }, 404);
    });
}
