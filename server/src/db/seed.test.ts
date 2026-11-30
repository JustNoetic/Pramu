import * as schema from '@pramu/shared/schema';
import { eq } from 'drizzle-orm';
import { expect, it } from 'vitest';
import { createTestDb } from '../test/db';
import * as data from './seed-data';
import { seed } from './seed';

it('migrations apply and seed is idempotent', async () => {
  const db = await createTestDb({ seeded: false });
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
