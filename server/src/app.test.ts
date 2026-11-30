import { subjects, users } from '@pramu/shared/schema';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import { adminClient, client as makeClient, setup, type TestDb } from './test/http';

let app: Awaited<ReturnType<typeof setup>>['app'];
let db: TestDb;
let subjectId: Map<string, number>;
const client = () => makeClient(app);

beforeAll(async () => {
  ({ db, app } = await setup());
  subjectId = new Map((await db.select().from(subjects)).map((s) => [s.code, s.id]));
});

const creds = { email: 'Siti@Example.com', password: 'rahasia123' };

describe('auth', () => {
  it('register → session → logout', async () => {
    const api = client();
    const reg = await api('POST', '/auth/register', creds);
    expect(reg.status).toBe(201);
    expect(reg.body).toMatchObject({ email: 'siti@example.com', role: 'student' });
    expect(reg.body.passwordHash).toBeUndefined();

    expect((await api('GET', '/auth/me')).body.email).toBe('siti@example.com');
    expect((await api('POST', '/auth/logout')).status).toBe(204);
    expect((await api('GET', '/auth/me')).status).toBe(401);
  });

  it('rejects duplicate email, bad password, invalid input', async () => {
    const api = client();
    expect((await api('POST', '/auth/register', creds)).status).toBe(409);
    expect((await api('POST', '/auth/login', { ...creds, password: 'salah12345' })).status).toBe(401);
    expect((await api('POST', '/auth/login', { email: 'tidakada@example.com', password: 'rahasia123' })).status).toBe(401);
    const bad = await api('POST', '/auth/register', { email: 'bukan-email', password: '123' });
    expect(bad.status).toBe(400);
    expect(bad.body.issues.length).toBe(2);
  });

  it('protects /me and rejects tampered tokens', async () => {
    expect((await client()('GET', '/me/grades')).status).toBe(401);
    const res = await app.request('/api/me/grades', { headers: { cookie: 'token=abc.def.ghi' } });
    expect(res.status).toBe(401);
  });

  it('ends the session of a deleted account', async () => {
    const reg = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'hapus@example.com', password: 'rahasia123' }),
    });
    const cookie = reg.headers.get('set-cookie')!.split(';')[0]!;
    await db.delete(users).where(eq(users.email, 'hapus@example.com'));

    for (const path of ['/api/auth/me', '/api/me/grades']) {
      const res = await app.request(path, { headers: { cookie } });
      expect(res.status).toBe(401);
      expect(res.headers.get('set-cookie')).toMatch(/^token=;.*Max-Age=0/);
    }
  });

  it('applies role changes to existing sessions', async () => {
    const api = await adminClient(app, db, 'turun@example.com');
    expect((await api('GET', '/admin/subjects')).status).toBe(200);
    await db.update(users).set({ role: 'student' }).where(eq(users.email, 'turun@example.com'));
    expect((await api('GET', '/admin/subjects')).status).toBe(403);
    expect((await api('GET', '/auth/me')).body.role).toBe('student');
  });

  it('blocks admins from student routes', async () => {
    const api = await adminClient(app, db);
    expect((await api('GET', '/me/grades')).status).toBe(403);
  });
});

describe('student flow', () => {
  it('profile → grades → recommendation', async () => {
    const api = client();
    await api('POST', '/auth/login', creds);

    expect((await api('GET', '/me/profile')).body).toBeNull();
    const prof = await api('PUT', '/me/profile', { fullName: '  Siti Aminah ', graduationYear: 2026, gender: 'P' });
    expect(prof.status).toBe(200);
    expect(prof.body.fullName).toBe('Siti Aminah');
    expect((await api('PUT', '/me/profile', { fullName: 'Siti', graduationYear: 2026, schoolId: 999 })).status).toBe(400);

    expect((await api('POST', '/me/recommendations')).status).toBe(400); // no grades yet

    const id = (code: string) => subjectId.get(code)!;
    const wrongSemester = await api('PUT', '/me/grades', { grades: [{ subjectId: id('DDP'), semester: 3, score: 90 }] });
    expect(wrongSemester.status).toBe(400);
    expect(wrongSemester.body.issues[0].message).toContain('semester 1–2');

    const grades = [
      { subjectId: id('DDP'), semester: 1, score: 85 },
      { subjectId: id('DDP'), semester: 2, score: 87 },
      { subjectId: id('BING'), semester: 3, score: 93 },
      { subjectId: id('BINDO'), semester: 3, score: 90 },
      { subjectId: id('KKP_FO'), semester: 3, score: 95 },
      { subjectId: id('KKP_FO'), semester: 4, score: 94 },
      { subjectId: id('KKP_HK'), semester: 3, score: 70 },
      { subjectId: id('KKP_FBS'), semester: 3, score: 72 },
    ];
    const saved = await api('PUT', '/me/grades', { grades });
    expect(saved.status).toBe(200);
    expect(saved.body).toHaveLength(grades.length);

    // PUT replaces the full set
    expect((await api('PUT', '/me/grades', { grades: grades.slice(0, 2) })).body).toHaveLength(2);
    await api('PUT', '/me/grades', { grades });

    const rec = await api('POST', '/me/recommendations');
    expect(rec.status).toBe(201);
    expect(rec.body.algoVersion).toBe('v1');
    expect(rec.body.items).toHaveLength(20);
    expect(rec.body.items[0]).toMatchObject({ rank: 1, career: { department: 'front_office' } });
    expect(rec.body.items[0].breakdown[0]).toHaveProperty('name');

    const listed = await api('GET', '/me/recommendations');
    expect(listed.body.map((r: { id: number }) => r.id)).toEqual([rec.body.id]);
    expect((await api('GET', `/me/recommendations/${rec.body.id}`)).body.items).toHaveLength(20);

    // Other students can't read it
    const other = client();
    await other('POST', '/auth/register', { email: 'budi@example.com', password: 'rahasia123' });
    expect((await other('GET', `/me/recommendations/${rec.body.id}`)).status).toBe(404);
  });
});
