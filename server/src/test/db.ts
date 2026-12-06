// In-memory Postgres (PGlite) with real migrations applied, for tests.
import { PGlite } from '@electric-sql/pglite';
import * as schema from '@panca-talent/shared/schema';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { fileURLToPath } from 'node:url';
import { seed } from '../db/seed';

export async function createTestDb({ seeded = true } = {}) {
  const db = drizzle({ client: new PGlite(), schema, casing: 'snake_case' });
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)) });
  if (seeded) await seed(db);
  return db;
}
