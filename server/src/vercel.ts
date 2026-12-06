// Vercel serverless entry: bundled by scripts/build-vercel.mjs into one file. Postgres (Neon) only.
// Instances are short-lived and many may run at once, so this uses Neon's pooled URL; the pooler
// shares server connections between clients, so prepared statements are off.
import { getRequestListener } from '@hono/node-server';
import * as schema from '@panca-talent/shared/schema';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { createApp } from './app';

const url = process.env.DATABASE_URL;
const jwtSecret = process.env.JWT_SECRET;
if (!url) throw new Error('DATABASE_URL belum di-set (Vercel → Settings → Environment Variables)');
if (!jwtSecret || jwtSecret.length < 32) throw new Error('JWT_SECRET belum di-set (min. 32 karakter)');

const sql = postgres(url, { prepare: false, max: 5, idle_timeout: 20, onnotice: () => {} });
const db = drizzle({ client: sql, schema, casing: 'snake_case' });

export default getRequestListener(createApp({ db, jwtSecret, secureCookie: true }).fetch);
