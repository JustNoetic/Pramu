import * as schema from '@talenta/shared/schema';
import { drizzle } from 'drizzle-orm/postgres-js';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import postgres from 'postgres';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL belum di-set (lihat server/.env.example)');

export const db = drizzle({ client: postgres(url), schema, casing: 'snake_case' });

/** Any Postgres driver (postgres-js in app, PGlite in tests). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
