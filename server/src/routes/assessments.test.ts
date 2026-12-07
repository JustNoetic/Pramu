import { latestScores } from '@panca-talent/shared';
import { assessmentItems } from '@panca-talent/shared/schema';
import { beforeAll, describe, expect, it } from 'vitest';
import { adminClient, client, setup, studentClient, teacherClient, type TestDb } from '../test/http';

let app: Awaited<ReturnType<typeof setup>>['app'];
let db: TestDb;
let teacher: Awaited<ReturnType<typeof teacherClient>>;
let student: Awaited<ReturnType<typeof studentClient>>;
let item: Map<string, number>;

beforeAll(async () => {
  ({ db, app } = await setup());
  teacher = await teacherClient(app, db);
  student = await studentClient(app, db, '2324101');
  item = new Map((await db.select().from(assessmentItems)).map((i) => [i.code, i.id]));
});

const pancawaluya = (date: string, scores: [string, number][], note: string | null = 'Perlu latihan grooming') => ({
  kind: 'pancawaluya',
  date,
  note,
  scores: scores.map(([code, score]) => ({ itemId: item.get(code)!, score })),
});

describe('assessment items', () => {
  it('lists the seeded Pancawaluya and Kompetensi items in display order', async () => {
    const res = await client(app)('GET', '/assessment-items');
    expect(res.body).toHaveLength(30);
    expect(res.body[0]).toMatchObject({ code: 'PW_C1', kind: 'pancawaluya', group: 'Cageur' });
    expect(res.body.filter((i: { kind: string }) => i.kind === 'kompetensi')).toHaveLength(10);
  });
});

describe('assessments', () => {
  it('teacher records one form per student with a score per indicator', async () => {
    const res = await teacher('POST', `/teacher/students/${student.id}/assessments`, pancawaluya('2026-08-01', [['PW_C1', 2], ['PW_B1', 3]]));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ kind: 'pancawaluya', date: '2026-08-01', teacherName: 'Pengguna Tes', note: 'Perlu latihan grooming' });
    expect(res.body.scores.map((s: { score: number }) => s.score)).toEqual([2, 3]);
  });

  it('validates scores, items and kind', async () => {
    const path = `/teacher/students/${student.id}/assessments`;
    expect((await teacher('POST', path, pancawaluya('2026-08-02', [['PW_C1', 5]]))).status).toBe(400);
    expect((await teacher('POST', path, pancawaluya('2026-08-02', []))).status).toBe(400);
    expect((await teacher('POST', path, pancawaluya('kemarin', [['PW_C1', 3]]))).status).toBe(400);
    expect((await teacher('POST', path, pancawaluya('2026-08-02', [['PW_C1', 3], ['PW_C1', 4]]))).body.error).toContain('dua kali');
    expect((await teacher('POST', path, pancawaluya('2026-08-02', [['KP_FO_RESV', 3]]))).body.error).toContain('tidak sesuai');
    expect((await teacher('POST', path, { ...pancawaluya('2026-08-02', []), scores: [{ itemId: 9999, score: 3 }] })).body.error).toContain('tidak dikenal');
    expect((await teacher('POST', '/teacher/students/9999/assessments', pancawaluya('2026-08-02', [['PW_C1', 3]]))).status).toBe(404);
  });

  it('records Kompetensi with optional evidence links', async () => {
    const res = await teacher('POST', `/teacher/students/${student.id}/assessments`, {
      kind: 'kompetensi',
      date: '2026-08-03',
      scores: [
        { itemId: item.get('KP_FO_CHECKIN')!, score: 4, evidenceUrl: 'https://drive.example.com/video' },
        { itemId: item.get('KP_HK_BED')!, score: 3, evidenceUrl: '' },
      ],
    });
    expect(res.status).toBe(201);
    expect(res.body.note).toBeNull();
    expect(res.body.scores).toEqual([
      { itemId: item.get('KP_FO_CHECKIN'), score: 4, evidenceUrl: 'https://drive.example.com/video' },
      { itemId: item.get('KP_HK_BED'), score: 3, evidenceUrl: null },
    ]);
    const bad = { kind: 'kompetensi', date: '2026-08-03', scores: [{ itemId: item.get('KP_HK_BED')!, score: 3, evidenceUrl: 'bukan url' }] };
    expect((await teacher('POST', `/teacher/students/${student.id}/assessments`, bad)).status).toBe(400);
  });

  it('edits (replacing the score set) and deletes; any teacher or admin may', async () => {
    const created = (await teacher('POST', `/teacher/students/${student.id}/assessments`, pancawaluya('2026-09-01', [['PW_C1', 1]]))).body;
    const other = await teacherClient(app, db, 'guru2@example.com');
    const edited = await other('PUT', `/teacher/assessments/${created.id}`, pancawaluya('2026-09-02', [['PW_C1', 4], ['PW_S3', 3]], null));
    expect(edited.status).toBe(200);
    expect(edited.body).toMatchObject({ date: '2026-09-02', note: null, teacherName: 'Pengguna Tes' });
    expect(edited.body.scores).toHaveLength(2);
    expect((await other('PUT', `/teacher/assessments/${created.id}`, { ...pancawaluya('2026-09-02', []), kind: 'kompetensi', scores: [{ itemId: item.get('KP_HK_BED')!, score: 3 }] })).status).toBe(400);

    const admin = await adminClient(app, db);
    expect((await admin('GET', `/teacher/assessments/${created.id}`)).body.id).toBe(created.id);
    expect((await admin('DELETE', `/teacher/assessments/${created.id}`)).status).toBe(204);
    expect((await admin('GET', `/teacher/assessments/${created.id}`)).status).toBe(404);
  });

  it('students see their own assessments without teacher notes, and cannot write', async () => {
    const mine = await student('GET', '/me/assessments');
    expect(mine.status).toBe(200);
    expect(mine.body.length).toBeGreaterThan(0);
    expect(mine.body.every((a: object) => !('note' in a))).toBe(true);
    expect((await student('GET', '/me/assessments?kind=kompetensi')).body.every((a: { kind: string }) => a.kind === 'kompetensi')).toBe(true);

    const other = await studentClient(app, db, '2324102');
    expect((await other('GET', '/me/assessments')).body).toEqual([]);
    expect((await student('POST', `/teacher/students/${student.id}/assessments`, pancawaluya('2026-08-01', [['PW_C1', 4]]))).status).toBe(403);
  });

  it('teacher list filters by kind and is newest first', async () => {
    const list = (await teacher('GET', `/teacher/students/${student.id}/assessments?kind=pancawaluya`)).body as { date: string; kind: string }[];
    expect(list.every((a) => a.kind === 'pancawaluya')).toBe(true);
    expect(list.map((a) => a.date)).toEqual([...list.map((a) => a.date)].sort().reverse());
  });
});

describe('latestScores', () => {
  it('keeps the newest score per item', () => {
    const latest = latestScores([
      { id: 1, date: '2026-08-01', scores: [{ itemId: 1, score: 1 }, { itemId: 2, score: 2 }] },
      { id: 2, date: '2026-09-01', scores: [{ itemId: 1, score: 4 }] },
      { id: 3, date: '2026-09-01', scores: [{ itemId: 1, score: 3 }] }, // same date, newer id wins
    ]);
    expect(latest.get(1)).toEqual({ score: 3, date: '2026-09-01' });
    expect(latest.get(2)).toEqual({ score: 2, date: '2026-08-01' });
  });
});

describe('talent mapping', () => {
  const mapping = { date: '2026-08-10', interest: 'front_office', potential: 'Komunikatif', recommendation: 'Ikut lomba resepsionis', note: 'Rahasia guru' };

  it('teacher writes, student reads without the note', async () => {
    const created = await teacher('POST', `/teacher/students/${student.id}/talent-mappings`, mapping);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ ...mapping, teacherName: 'Pengguna Tes' });

    expect((await teacher('POST', `/teacher/students/${student.id}/talent-mappings`, { ...mapping, interest: 'astronot' })).status).toBe(400);
    expect((await teacher('POST', `/teacher/students/${student.id}/talent-mappings`, { ...mapping, potential: ' ' })).status).toBe(400);

    const updated = await teacher('PUT', `/teacher/talent-mappings/${created.body.id}`, { ...mapping, interest: 'english', note: '' });
    expect(updated.body).toMatchObject({ interest: 'english', note: null });

    const mine = (await student('GET', '/me/talent-mappings')).body;
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ interest: 'english', recommendation: 'Ikut lomba resepsionis' });
    expect('note' in mine[0]).toBe(false);
    expect((await student('PUT', `/teacher/talent-mappings/${created.body.id}`, mapping)).status).toBe(403);

    expect((await teacher('DELETE', `/teacher/talent-mappings/${created.body.id}`)).status).toBe(204);
    expect((await teacher('DELETE', `/teacher/talent-mappings/${created.body.id}`)).status).toBe(404);
  });
});
