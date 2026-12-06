// Test HTTP client: calls app.request and keeps the session cookie between calls.
import { type Role, studentProfiles, users } from '@panca-talent/shared/schema';
import { createApp } from '../app';
import { hashPassword } from '../lib/auth';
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

export const PASSWORD = 'rahasia123';

type NewUser = { role: Role; name?: string; email?: string; nis?: string; mustChangePassword?: boolean };

/** Inserts an account directly (there is no self-registration). Returns its id. */
export async function createUser(db: TestDb, { role, name = 'Pengguna Tes', email, nis, mustChangePassword = false }: NewUser) {
  const [row] = await db.insert(users)
    .values({ role, name, email, nis, mustChangePassword, passwordHash: await hashPassword(PASSWORD) })
    .returning({ id: users.id });
  if (role === 'student') await db.insert(studentProfiles).values({ userId: row!.id });
  return row!.id;
}

/** A client logged in as `login` (email or NIS). */
export async function loginAs(app: App, login: string, password = PASSWORD) {
  const api = client(app);
  const res = await api('POST', '/auth/login', { login, password });
  if (res.status !== 200) throw new Error(`login ${login} gagal: ${res.status}`);
  return api;
}

export async function adminClient(app: App, db: TestDb, email = 'admin@example.com') {
  await createUser(db, { role: 'admin', email });
  return loginAs(app, email);
}

export async function teacherClient(app: App, db: TestDb, email = 'guru@example.com') {
  await createUser(db, { role: 'teacher', email });
  return loginAs(app, email);
}

export async function studentClient(app: App, db: TestDb, nis: string) {
  const id = await createUser(db, { role: 'student', nis });
  return Object.assign(await loginAs(app, nis), { id });
}
