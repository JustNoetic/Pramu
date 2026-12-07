import { subjects, users } from '@panca-talent/shared/schema';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import { adminClient, client as makeClient, createUser, loginAs, PASSWORD, setup, studentClient, teacherClient, type TestDb } from './test/http';

let app: Awaited<ReturnType<typeof setup>>['app'];
let db: TestDb;
let subjectId: Map<string, number>;
const client = () => makeClient(app);

beforeAll(async () => {
  ({ db, app } = await setup());
  subjectId = new Map((await db.select().from(subjects)).map((s) => [s.code, s.id]));
});

describe('auth', () => {
  it('logs in staff by email (any case) and students by NIS', async () => {
    await createUser(db, { role: 'teacher', email: 'siti@example.com', name: 'Siti' });
    await createUser(db, { role: 'student', nis: '12345', name: 'Budi' });

    const staff = client();
    const res = await staff('POST', '/auth/login', { login: ' Siti@Example.com ', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ role: 'teacher', name: 'Siti', email: 'siti@example.com', nis: null });
    expect(res.body.passwordHash).toBeUndefined();
    expect((await staff('GET', '/auth/me')).body.name).toBe('Siti');
    expect((await staff('POST', '/auth/logout')).status).toBe(204);
    expect((await staff('GET', '/auth/me')).status).toBe(401);

    expect((await client()('POST', '/auth/login', { login: '12345', password: PASSWORD })).body).toMatchObject({ role: 'student', nis: '12345' });
  });

  it('rejects wrong credentials and has no self-registration', async () => {
    const api = client();
    expect((await api('POST', '/auth/login', { login: 'siti@example.com', password: 'salah12345' })).status).toBe(401);
    expect((await api('POST', '/auth/login', { login: '99999', password: PASSWORD })).status).toBe(401);
    expect((await api('POST', '/auth/login', { login: '', password: '' })).body.issues).toHaveLength(2);
    expect((await api('POST', '/auth/register', { email: 'x@example.com', password: PASSWORD })).status).toBe(404);
  });

  it('protects /me and rejects tampered tokens', async () => {
    expect((await client()('GET', '/me/grades')).status).toBe(401);
    const res = await app.request('/api/me/grades', { headers: { cookie: 'token=abc.def.ghi' } });
    expect(res.status).toBe(401);
  });

  it('ends the session of a deleted account', async () => {
    await createUser(db, { role: 'student', nis: 'HAPUS1' });
    const login = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ login: 'HAPUS1', password: PASSWORD }),
    });
    const cookie = login.headers.get('set-cookie')!.split(';')[0]!;
    await db.delete(users).where(eq(users.nis, 'HAPUS1'));

    for (const path of ['/api/auth/me', '/api/me/grades']) {
      const res = await app.request(path, { headers: { cookie } });
      expect(res.status).toBe(401);
      expect(res.headers.get('set-cookie')).toMatch(/^token=;.*Max-Age=0/);
    }
  });

  it('applies role changes to existing sessions', async () => {
    const api = await adminClient(app, db, 'turun@example.com');
    expect((await api('GET', '/admin/subjects')).status).toBe(200);
    await db.update(users).set({ role: 'teacher' }).where(eq(users.email, 'turun@example.com'));
    expect((await api('GET', '/admin/subjects')).status).toBe(403);
    expect((await api('GET', '/auth/me')).body.role).toBe('teacher');
  });

  it('keeps staff out of student routes', async () => {
    const api = await adminClient(app, db);
    expect((await api('GET', '/me/grades')).status).toBe(403);
  });
});

describe('password change', () => {
  it('is required before anything else when the account was given a password', async () => {
    await createUser(db, { role: 'student', nis: 'BARU1', mustChangePassword: true });
    const api = await loginAs(app, 'BARU1');

    expect((await api('GET', '/auth/me')).body.mustChangePassword).toBe(true);
    const blocked = await api('GET', '/me/profile');
    expect(blocked.status).toBe(403);
    expect(blocked.body.code).toBe('password_change_required');

    expect((await api('POST', '/auth/password', { currentPassword: 'salah', newPassword: 'sandibaru1' })).status).toBe(400);
    expect((await api('POST', '/auth/password', { currentPassword: PASSWORD, newPassword: PASSWORD })).status).toBe(400);
    expect((await api('POST', '/auth/password', { currentPassword: PASSWORD, newPassword: 'pendek' })).status).toBe(400);

    const changed = await api('POST', '/auth/password', { currentPassword: PASSWORD, newPassword: 'sandibaru1' });
    expect(changed.status).toBe(200);
    expect(changed.body.mustChangePassword).toBe(false);
    expect((await api('GET', '/me/profile')).status).toBe(200);
    await loginAs(app, 'BARU1', 'sandibaru1');
  });
});

describe('student flow', () => {
  it('profile → grades → recommendation', async () => {
    const api = await studentClient(app, db, '2024001');

    expect((await api('GET', '/me/profile')).body).toMatchObject({ nis: '2024001', className: null });
    expect((await api('PUT', '/me/profile', { name: 'Ganti' })).status).toBe(404); // read-only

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

    // Unverified grades don't count
    expect((await api('POST', '/me/recommendations')).body.error).toContain('belum diverifikasi');
    const teacher = await teacherClient(app, db, 'wali@example.com');
    for (const semester of [1, 2, 3, 4]) {
      expect((await teacher('POST', `/teacher/students/${api.id}/grades/${semester}/verify`)).status).toBe(204);
    }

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
    const other = await studentClient(app, db, '2024002');
    expect((await other('GET', `/me/recommendations/${rec.body.id}`)).status).toBe(404);
  });
});
