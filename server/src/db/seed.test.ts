// Applies real migrations to in-memory Postgres (PGlite) and runs the seed twice.
import { PGlite } from '@electric-sql/pglite';
import * as schema from '@talenta/shared/schema';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import * as data from './seed-data';
import { seed } from './seed';

it('migrations apply and seed is idempotent', async () => {
  const db = drizzle({ client: new PGlite(), schema, casing: 'snake_case' });
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)) });

  await seed(db);
  await seed(db);

  expect(await db.$count(schema.subjects)).toBe(data.subjects.length);
  expect(await db.$count(schema.competencies)).toBe(data.competencies.length);
  expect(await db.$count(schema.careers)).toBe(data.careers.length);
  expect(await db.$count(schema.subjectCompetencies)).toBe(data.subjectCompetencies.length);
  expect(await db.$count(schema.careerCompetencies)).toBe(data.careers.reduce((n, c) => n + c.competencies.length, 0));

  const fo = await db.query.subjects.findFirst({ where: eq(schema.subjects.code, 'KKP_FO'), with: { parent: true } });
  expect(fo?.parent?.code).toBe('KKP');
});
