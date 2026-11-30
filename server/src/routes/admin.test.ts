import { careers, competencies, subjects } from '@pramu/shared/schema';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import { adminClient, client, setup, type TestDb } from '../test/http';

let app: Awaited<ReturnType<typeof setup>>['app'];
let db: TestDb;
let api: Awaited<ReturnType<typeof adminClient>>;
const idOf = async (table: typeof subjects | typeof competencies | typeof careers, code: string) =>
  (await db.select({ id: table.id }).from(table).where(eq(table.code, code)))[0]!.id;

beforeAll(async () => {
  ({ db, app } = await setup());
  api = await adminClient(app, db);
});

describe('access', () => {
  it('requires admin role', async () => {
    expect((await client(app)('GET', '/admin/subjects')).status).toBe(401);
    const student = client(app);
    await student('POST', '/auth/register', { email: 'murid@example.com', password: 'rahasia123' });
    expect((await student('GET', '/admin/subjects')).status).toBe(403);
  });
});

describe('crud', () => {
  it('create → read → patch → delete a competency', async () => {
    const created = await api('POST', '/admin/competencies', { code: 'SOFT_TEAMWORK', name: 'Kerja tim', type: 'soft', department: 'general' });
    expect(created.status).toBe(201);
    const { id } = created.body;

    expect((await api('GET', `/admin/competencies/${id}`)).body.name).toBe('Kerja tim');
    const patched = await api('PATCH', `/admin/competencies/${id}`, { name: 'Kerja sama tim' });
    expect(patched.body).toMatchObject({ id, code: 'SOFT_TEAMWORK', name: 'Kerja sama tim' });

    expect((await api('DELETE', `/admin/competencies/${id}`)).status).toBe(204);
    expect((await api('GET', `/admin/competencies/${id}`)).status).toBe(404);
    expect((await api('DELETE', `/admin/competencies/${id}`)).status).toBe(404);
  });

  it('maps validation and constraint errors', async () => {
    const base = { name: 'X', type: 'soft', department: 'general' };
    expect((await api('POST', '/admin/competencies', { ...base, code: 'huruf kecil' })).status).toBe(400);
    expect((await api('POST', '/admin/competencies', { ...base, code: 'FO_RESV' })).status).toBe(409); // duplicate code
    expect((await api('PATCH', '/admin/careers/1', {})).status).toBe(400); // nothing to change
    // class_from > class_to: passes Zod, rejected by DB check
    expect((await api('POST', '/admin/subjects', { code: 'TEST', name: 'Tes', group: 'pilihan', classFrom: 12, classTo: 11 })).status).toBe(400);
    expect((await api('POST', '/admin/schools', { npsn: '123', name: 'SMK', city: 'Bandung' })).status).toBe(400);
    expect((await api('POST', '/admin/schools', { npsn: '20219876', name: 'SMKN 1 Contoh', city: 'Bandung' })).status).toBe(201);
    expect((await client(app)('GET', '/schools')).body.map((s: { npsn: string }) => s.npsn)).toContain('20219876'); // public list
  });

  it('enforces one level of subject nesting', async () => {
    const kkp = await idOf(subjects, 'KKP');
    const fo = await idOf(subjects, 'KKP_FO');
    const sub = { name: 'Sub', group: 'konsentrasi', classFrom: 11, classTo: 12 };
    expect((await api('POST', '/admin/subjects', { ...sub, code: 'SUB_OK', parentId: kkp })).status).toBe(201);
    expect((await api('POST', '/admin/subjects', { ...sub, code: 'SUB_DEEP', parentId: fo })).body.error).toContain('sub-mapel');
    expect((await api('POST', '/admin/subjects', { ...sub, code: 'SUB_NONE', parentId: 9999 })).status).toBe(400);
    expect((await api('PATCH', `/admin/subjects/${kkp}`, { parentId: kkp })).status).toBe(400);
    expect((await api('PATCH', `/admin/subjects/${kkp}`, { parentId: await idOf(subjects, 'DDP') })).body.error).toContain('punya sub-mapel');
  });

  it('refuses to delete a subject that has grades', async () => {
    const student = client(app);
    await student('POST', '/auth/register', { email: 'nilai@example.com', password: 'rahasia123' });
    const ddp = await idOf(subjects, 'DDP');
    await student('PUT', '/me/grades', { grades: [{ subjectId: ddp, semester: 1, score: 80 }] });
    const res = await api('DELETE', `/admin/subjects/${ddp}`);
    expect(res.status).toBe(409);
    expect((await student('GET', '/me/grades')).body).toHaveLength(1);
  });
});

describe('weights', () => {
  it('upserts, filters, and deletes subject weights', async () => {
    const mtk = await idOf(subjects, 'MTK');
    const k = await idOf(competencies, 'GEN_BUSINESS');
    const path = `/admin/weights/subjects/${mtk}/${k}`;
    expect((await api('PUT', path, { weight: 0.3 })).body).toMatchObject({ subjectId: mtk, competencyId: k, weight: 0.3 });
    expect((await api('PUT', path, { weight: 0.6 })).body.weight).toBeCloseTo(0.6);

    const list = await api('GET', `/admin/weights/subjects?subjectId=${mtk}`);
    expect(list.body.map((w: { competencyId: number }) => w.competencyId)).toContain(k);
    expect(list.body.every((w: { subjectId: number }) => w.subjectId === mtk)).toBe(true);

    expect((await api('DELETE', path)).status).toBe(204);
    expect((await api('DELETE', path)).status).toBe(404);
  });

  it('validates career weights and references', async () => {
    const career = await idOf(careers, 'BARISTA');
    const k = await idOf(competencies, 'SOFT_ENGLISH');
    const put = await api('PUT', `/admin/weights/careers/${career}/${k}`, { weight: 0.5, minLevel: 0.6 });
    expect(put.body).toMatchObject({ careerId: career, competencyId: k, minLevel: 0.6 });
    expect((await api('PUT', `/admin/weights/careers/${career}/${k}`, { weight: 1.5 })).status).toBe(400);
    expect((await api('PUT', `/admin/weights/careers/9999/${k}`, { weight: 0.5 })).status).toBe(400); // unknown career
  });
});
