import * as schema from '@panca-talent/shared/schema';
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
  expect(await db.$count(schema.abilities)).toBe(data.abilities.length);
  expect(await db.$count(schema.careers)).toBe(data.careers.length);
  expect(await db.$count(schema.subjectAbilities)).toBe(data.subjectAbilities.length);
  expect(await db.$count(schema.careerAbilities)).toBe(data.careers.reduce((n, c) => n + c.abilities.length, 0));

  expect(await db.$count(schema.assessmentItems)).toBe(data.assessmentItems.length);
  expect(await db.$count(schema.itemAbilities)).toBe(data.assessmentItems.reduce((n, i) => n + i.abilities.length, 0));
  expect(await db.$count(schema.assessmentItems, eq(schema.assessmentItems.kind, 'pancawaluya'))).toBe(20);

  const fo = await db.query.subjects.findFirst({ where: eq(schema.subjects.code, 'KKP_FO'), with: { parent: true } });
  expect(fo?.parent?.code).toBe('KKP');
});
