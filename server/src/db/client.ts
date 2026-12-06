// DATABASE_URL set → real Postgres. Unset → embedded PGlite stored in server/.data (Node only, no install).
// PGlite is single-process: stop the server before running db:* scripts against it.
import * as schema from '@panca-talent/shared/schema';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js';
import { migrate as migratePostgres } from 'drizzle-orm/postgres-js/migrator';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';

/** Any Postgres driver (postgres-js or PGlite). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const url = process.env.DATABASE_URL;

/** True when running on the embedded PGlite database (local/demo mode). */
export const isLocalDb = !url;

const sqlClient = url ? postgres(url, { onnotice: () => {} }) : null;
const localDir = fileURLToPath(new URL('../../.data/pglite', import.meta.url));
if (!url) mkdirSync(localDir, { recursive: true }); // PGlite only creates the last path segment
const pglite = url ? null : new PGlite(localDir);
const pgDb = sqlClient && drizzlePostgres({ client: sqlClient, schema, casing: 'snake_case' });
const liteDb = pglite && drizzlePglite({ client: pglite, schema, casing: 'snake_case' });

export const db: Db = (pgDb ?? liteDb)!;

/** Applies drizzle/ migrations (same bookkeeping table as `drizzle-kit migrate`). */
export function migrateDb() {
  const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));
  return pgDb ? migratePostgres(pgDb, { migrationsFolder }) : migratePglite(liteDb!, { migrationsFolder });
}

export const closeDb = () => (sqlClient ? sqlClient.end() : pglite!.close());
