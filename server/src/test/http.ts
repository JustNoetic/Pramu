// Test HTTP client: calls app.request and keeps the session cookie between calls.
import { users } from '@pramu/shared/schema';
import { eq } from 'drizzle-orm';
import { createApp } from '../app';
import { createTestDb } from './db';

type App = ReturnType<typeof createApp>;
export type TestDb = Awaited<ReturnType<typeof createTestDb>>;

export async function setup() {
  const db = await createTestDb();
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret-test-secret', secureCookie: false });
  return { db, app };
}

export function client(app: App) {
  let cookie = '';
  return async (method: string, path: string, body?: unknown) => {
    const res = await app.request(`/api${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(cookie && { cookie }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie')?.split(';')[0];
    if (set !== undefined) cookie = set.endsWith('=') ? '' : set;
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };
}

/** Registers a user and promotes it to admin in the DB. */
export async function adminClient(app: App, db: TestDb, email = 'admin@example.com') {
  const api = client(app);
  const creds = { email, password: 'rahasia123' };
  await api('POST', '/auth/register', creds);
  await db.update(users).set({ role: 'admin' }).where(eq(users.email, email));
  return api;
}
