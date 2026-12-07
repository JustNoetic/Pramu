import { subjects } from '@panca-talent/shared/schema';
import { beforeAll, describe, expect, it } from 'vitest';
import { setup, studentClient, teacherClient, type TestDb } from '../test/http';
import { changedSemesters } from './grades';

let app: Awaited<ReturnType<typeof setup>>['app'];
let db: TestDb;
let teacher: Awaited<ReturnType<typeof teacherClient>>;
let subjectId: Map<string, number>;

beforeAll(async () => {
  ({ db, app } = await setup());
  teacher = await teacherClient(app, db);
  subjectId = new Map((await db.select().from(subjects)).map((s) => [s.code, s.id]));
});

const g = (code: string, semester: number, score: number) => ({ subjectId: subjectId.get(code)!, semester, score });
const statusOf = (rows: { semester: number; status: string }[]) => Object.fromEntries(rows.map((r) => [r.semester, r.status]));

describe('changedSemesters', () => {
  it('compares the (subject, score) set per semester, ignoring order', () => {
    const before = [{ subjectId: 1, semester: 1, score: 80 }, { subjectId: 2, semester: 1, score: 70 }, { subjectId: 1, semester: 2, score: 90 }];
    expect(changedSemesters(before, [...before].reverse())).toEqual([]);
    expect(changedSemesters(before, [before[0]!, before[1]!, { subjectId: 1, semester: 2, score: 91 }])).toEqual([2]);
    expect(changedSemesters(before, [before[2]!, { subjectId: 1, semester: 3, score: 85 }])).toEqual([1, 3]);
  });
});

describe('grade verification', () => {
  it('student edits go to pending; the teacher verifies or rejects per semester', async () => {
    const student = await studentClient(app, db, 'G-001');
    const base = [g('DDP', 1, 85), g('DDP', 2, 87), g('BING', 3, 90)];
    await student('PUT', '/me/grades', { grades: base });
    expect(statusOf((await student('GET', '/me/grades/semesters')).body)).toEqual({ 1: 'pending', 2: 'pending', 3: 'pending' });

    const sem = (n: number) => `/teacher/students/${student.id}/grades/${n}`;
    expect((await teacher('POST', `${sem(1)}/verify`)).status).toBe(204);
    expect((await teacher('POST', `${sem(2)}/verify`)).status).toBe(204);
    expect((await teacher('POST', `${sem(3)}/reject`, { reason: '' })).status).toBe(400);
    expect((await teacher('POST', `${sem(3)}/reject`, { reason: 'Nilai B. Inggris tidak sesuai rapor' })).status).toBe(204);
    expect((await teacher('POST', `${sem(5)}/verify`)).status).toBe(404); // no grades in semester 5

    const semesters = (await student('GET', '/me/grades/semesters')).body;
    expect(statusOf(semesters)).toEqual({ 1: 'verified', 2: 'verified', 3: 'rejected' });
    expect(semesters[2]).toMatchObject({ rejectReason: 'Nilai B. Inggris tidak sesuai rapor', reviewerName: 'Pengguna Tes' });

    // Changing semester 2 and fixing 3 resubmits only those; semester 1 stays verified.
    await student('PUT', '/me/grades', { grades: [g('DDP', 1, 85), g('DDP', 2, 88), g('BING', 3, 80)] });
    const after = (await student('GET', '/me/grades/semesters')).body;
    expect(statusOf(after)).toEqual({ 1: 'verified', 2: 'pending', 3: 'pending' });
    expect(after[2].rejectReason).toBeNull();

    // Removing a semester's grades removes its status.
    await student('PUT', '/me/grades', { grades: [g('DDP', 1, 85), g('DDP', 2, 88)] });
    expect(statusOf((await student('GET', '/me/grades/semesters')).body)).toEqual({ 1: 'verified', 2: 'pending' });
  });

  it("teacher corrections are verified at once and students can't verify", async () => {
    const student = await studentClient(app, db, 'G-002');
    await student('PUT', '/me/grades', { grades: [g('DDP', 1, 70)] });
    expect((await student('POST', `/teacher/students/${student.id}/grades/1/verify`)).status).toBe(403);

    const res = await teacher('PUT', `/teacher/students/${student.id}/grades`, { grades: [g('DDP', 1, 75), g('DDP', 2, 80)] });
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(statusOf((await teacher('GET', `/teacher/students/${student.id}/grades/semesters`)).body)).toEqual({ 1: 'verified', 2: 'verified' });
  });

  it('recommendations use verified semesters only', async () => {
    const student = await studentClient(app, db, 'G-003');
    await student('PUT', '/me/grades', { grades: [g('KKP_FO', 3, 95), g('KKP_HK', 4, 95)] });
    expect((await student('POST', '/me/recommendations')).status).toBe(400);
    await teacher('POST', `/teacher/students/${student.id}/grades/3/verify`);
    const rec = (await student('POST', '/me/recommendations')).body;
    expect(rec.items[0].career.department).toBe('front_office'); // housekeeping grade (semester 4) not counted yet
  });
});

describe('achievements', () => {
  const lomba = { name: 'LKS Hotel Receptionist', field: 'front_office', level: 'regency', result: 'Juara 2', date: '2026-10-12', evidenceUrl: 'https://example.com/sertifikat.pdf' };

  it('student submits → teacher rejects → student fixes → teacher verifies', async () => {
    const student = await studentClient(app, db, 'P-001');
    const created = await student('POST', '/me/achievements', { ...lomba, evidenceUrl: '' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ status: 'pending', evidenceUrl: null, reviewerName: null });
    const { id } = created.body;

    expect((await student('POST', '/me/achievements', { ...lomba, level: 'galaksi' })).status).toBe(400);
    expect((await student('POST', `/teacher/achievements/${id}/verify`)).status).toBe(403);

    const rejected = await teacher('POST', `/teacher/achievements/${id}/reject`, { reason: 'Lampirkan sertifikat' });
    expect(rejected.body).toMatchObject({ status: 'rejected', rejectReason: 'Lampirkan sertifikat' });

    const fixed = await student('PUT', `/me/achievements/${id}`, lomba);
    expect(fixed.body).toMatchObject({ status: 'pending', rejectReason: null, evidenceUrl: lomba.evidenceUrl });

    const queue = (await teacher('GET', '/teacher/reviews')).body;
    expect(queue.achievements.map((a: { id: number }) => a.id)).toContain(id);
    expect(queue.achievements.find((a: { id: number }) => a.id === id)).toMatchObject({ nis: 'P-001', studentName: 'Pengguna Tes' });

    const verified = await teacher('POST', `/teacher/achievements/${id}/verify`);
    expect(verified.body).toMatchObject({ status: 'verified', reviewerName: 'Pengguna Tes' });
    expect((await teacher('GET', '/teacher/reviews')).body.achievements.map((a: { id: number }) => a.id)).not.toContain(id);

    // Editing a verified record sends it back for review
    expect((await student('PUT', `/me/achievements/${id}`, { ...lomba, result: 'Juara 1' })).body.status).toBe('pending');
  });

  it('teacher entries are verified; students only see and touch their own', async () => {
    const owner = await studentClient(app, db, 'P-002');
    const other = await studentClient(app, db, 'P-003');
    const created = await teacher('POST', `/teacher/students/${owner.id}/achievements`, lomba);
    expect(created.body.status).toBe('verified');
    const { id } = created.body;

    expect((await owner('GET', '/me/achievements')).body.map((a: { id: number }) => a.id)).toEqual([id]);
    expect((await other('GET', '/me/achievements')).body).toEqual([]);
    expect((await other('PUT', `/me/achievements/${id}`, lomba)).status).toBe(404);
    expect((await other('DELETE', `/me/achievements/${id}`)).status).toBe(404);

    expect((await teacher('GET', `/teacher/students/${owner.id}/achievements`)).body).toHaveLength(1);
    expect((await owner('DELETE', `/me/achievements/${id}`)).status).toBe(204);
    expect((await teacher('GET', `/teacher/students/${owner.id}/achievements`)).body).toHaveLength(0);
  });
});

describe('review queue', () => {
  it('lists pending grade semesters with student info and grade counts', async () => {
    const student = await studentClient(app, db, 'Q-001');
    await student('PUT', '/me/grades', { grades: [g('DDP', 1, 80), g('MTK', 1, 75), g('DDP', 2, 82)] });
    const queue = (await teacher('GET', '/teacher/reviews')).body;
    const mine = queue.grades.filter((r: { nis: string }) => r.nis === 'Q-001');
    expect(mine.map((r: { semester: number; count: number }) => [r.semester, r.count])).toEqual([[1, 2], [2, 1]]);
  });
});
