import { beforeAll, describe, expect, it } from 'vitest';
import { adminClient, client, loginAs, setup, studentClient, teacherClient, type TestDb } from '../test/http';

let app: Awaited<ReturnType<typeof setup>>['app'];
let db: TestDb;
let admin: Awaited<ReturnType<typeof adminClient>>;
let teacher: Awaited<ReturnType<typeof teacherClient>>;

beforeAll(async () => {
  ({ db, app } = await setup());
  admin = await adminClient(app, db);
  teacher = await teacherClient(app, db);
});

describe('teachers (admin only)', () => {
  it('create → login with forced password change → edit → reset → delete', async () => {
    const created = await admin('POST', '/admin/teachers', { name: ' Bu Rina ', email: 'Rina@Example.com', password: 'sementara1' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ name: 'Bu Rina', email: 'rina@example.com', mustChangePassword: true });
    const { id } = created.body;

    expect((await admin('POST', '/admin/teachers', { name: 'X', email: 'rina@example.com', password: 'sementara1' })).status).toBe(409);
    expect((await admin('GET', '/admin/teachers')).body.map((t: { email: string }) => t.email)).toContain('rina@example.com');

    const rina = await loginAs(app, 'rina@example.com', 'sementara1');
    expect((await rina('GET', '/teacher/students')).body.code).toBe('password_change_required');
    await rina('POST', '/auth/password', { currentPassword: 'sementara1', newPassword: 'milikrina1' });
    expect((await rina('GET', '/teacher/students')).status).toBe(200);

    expect((await admin('PATCH', `/admin/teachers/${id}`, { name: 'Ibu Rina' })).body.name).toBe('Ibu Rina');
    expect((await admin('PATCH', `/admin/teachers/${id}`, { email: 'guru@example.com' })).status).toBe(409);

    expect((await admin('POST', `/admin/teachers/${id}/reset-password`, { password: 'resetbaru1' })).status).toBe(204);
    expect((await (await loginAs(app, 'rina@example.com', 'resetbaru1'))('GET', '/auth/me')).body.mustChangePassword).toBe(true);

    expect((await admin('DELETE', `/admin/teachers/${id}`)).status).toBe(204);
    expect((await admin('DELETE', `/admin/teachers/${id}`)).status).toBe(404);
  });

  it('is closed to teachers and students', async () => {
    expect((await teacher('GET', '/admin/teachers')).status).toBe(403);
    expect((await teacher('POST', '/admin/teachers', { name: 'X', email: 'x@example.com', password: 'sementara1' })).status).toBe(403);
  });
});

describe('students (teacher or admin)', () => {
  it('create → list → edit → reset → delete', async () => {
    const created = await teacher('POST', '/teacher/students', {
      name: 'Afgan Febriyan Permana', nis: '2324001', password: 'sementara1', className: 'XI PH', gender: 'L',
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ nis: '2324001', className: 'XI PH', gender: 'L', graduationYear: null, mustChangePassword: true });
    const { id } = created.body;

    expect((await teacher('POST', '/teacher/students', { name: 'Dup', nis: '2324001', password: 'sementara1' })).status).toBe(409);
    const bad = await teacher('POST', '/teacher/students', { name: '', nis: 'a b', password: '1' });
    expect(bad.status).toBe(400);
    expect(bad.body.issues).toHaveLength(3);

    expect((await admin('GET', '/teacher/students')).body.map((s: { nis: string }) => s.nis)).toContain('2324001'); // admin too
    expect((await teacher('GET', `/teacher/students/${id}`)).body.name).toBe('Afgan Febriyan Permana');

    const patched = await teacher('PATCH', `/teacher/students/${id}`, { className: 'XII PH', graduationYear: 2026 });
    expect(patched.body).toMatchObject({ className: 'XII PH', graduationYear: 2026, gender: 'L' });

    const student = await loginAs(app, '2324001', 'sementara1');
    await student('POST', '/auth/password', { currentPassword: 'sementara1', newPassword: 'milikafgan1' });
    expect((await student('GET', '/me/profile')).body.className).toBe('XII PH');

    expect((await teacher('POST', `/teacher/students/${id}/reset-password`, { password: 'resetbaru1' })).status).toBe(204);
    await loginAs(app, '2324001', 'resetbaru1');

    expect((await teacher('DELETE', `/teacher/students/${id}`)).status).toBe(204);
    expect((await teacher('GET', `/teacher/students/${id}`)).status).toBe(404);
  });

  it('only touches student accounts', async () => {
    const teachers = (await admin('GET', '/admin/teachers')).body as { id: number }[];
    const teacherId = teachers[0]!.id;
    expect((await teacher('GET', `/teacher/students/${teacherId}`)).status).toBe(404);
    expect((await teacher('DELETE', `/teacher/students/${teacherId}`)).status).toBe(404);
    expect((await teacher('POST', `/teacher/students/${teacherId}/reset-password`, { password: 'resetbaru1' })).status).toBe(404);
  });

  it('is closed to students and guests', async () => {
    const student = await studentClient(app, db, 'S-TUTUP');
    expect((await student('GET', '/teacher/students')).status).toBe(403);
    expect((await client(app)('GET', '/teacher/students')).status).toBe(401);
  });
});
