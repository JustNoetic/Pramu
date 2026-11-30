import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { existsSync } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app';
import { closeDb, db, isLocalDb, migrateDb } from './db/client';
import { seedIfEmpty } from './db/seed';

const isProd = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) throw new Error('JWT_SECRET belum di-set (min. 32 karakter, lihat server/.env.example)');

// Production: bring the schema up to date and seed a brand-new database before taking traffic.
if (isProd) {
  await migrateDb();
  if (await seedIfEmpty(db)) console.log('Database kosong → seed awal selesai.');
}

const api = createApp({ db, jwtSecret, secureCookie: isProd });

/** Serves the built client from the same origin as the API, so the session cookie stays first-party. */
function withClient(api: Hono<any>) {
  const dist = fileURLToPath(new URL('../../client/dist', import.meta.url));
  if (!existsSync(dist)) throw new Error('client/dist tidak ada: jalankan `npm run build` dulu');
  const root = relative(process.cwd(), dist); // serveStatic resolves root against cwd
  return new Hono()
    .route('/', api)
    .all('/api/*', (c) => c.json({ error: 'Tidak ditemukan' }, 404))
    .use('/assets/*', serveStatic({ root, onFound: (_, c) => c.header('Cache-Control', 'public, max-age=31536000, immutable') }))
    .use('*', serveStatic({ root }))
    .get('*', serveStatic({ root, path: 'index.html' })); // SPA fallback for client routes like /hasil/:id
}

const app = isProd ? withClient(api) : api;
const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port }, (info) =>
  console.log(`${isProd ? 'App' : 'API'}: http://localhost:${info.port}${isProd ? '' : '/api'} (${isLocalDb ? 'PGlite lokal' : 'Postgres'})`));

// Close the DB cleanly so the local PGlite files are left consistent.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void closeDb().finally(() => process.exit(0)));
}
