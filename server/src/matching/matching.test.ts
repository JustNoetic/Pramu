import { describe, expect, it } from 'vitest';
import * as seedData from '../db/seed-data';
import { competencyProfile, type GradeEntry, matchCareers, type MatchInput, subjectGrades } from './index';

describe('subjectGrades', () => {
  it('averages semesters and scales to 0–1', () => {
    const g = subjectGrades([{ subjectId: 1, semester: 1, score: 80 }, { subjectId: 1, semester: 2, score: 90 }], []);
    expect(g.get(1)).toBeCloseTo(0.85);
  });

  it('drops a parent only when a child is graded', () => {
    const subjects = [{ id: 1, parentId: null }, { id: 2, parentId: 1 }];
    const parentOnly = subjectGrades([{ subjectId: 1, semester: 3, score: 80 }], subjects);
    expect([...parentOnly.keys()]).toEqual([1]);
    const both = subjectGrades([{ subjectId: 1, semester: 3, score: 80 }, { subjectId: 2, semester: 3, score: 90 }], subjects);
    expect([...both.keys()]).toEqual([2]);
  });
});

describe('competencyProfile', () => {
  it('is the weighted mean of graded subjects only', () => {
    const p = competencyProfile(new Map([[1, 0.9], [2, 0.6]]), [
      { subjectId: 1, competencyId: 10, weight: 1 },
      { subjectId: 2, competencyId: 10, weight: 0.5 },
      { subjectId: 3, competencyId: 10, weight: 1 }, // ungraded: ignored
    ]);
    expect(p.get(10)).toBeCloseTo((0.9 + 0.5 * 0.6) / 1.5);
  });
});

describe('matchCareers', () => {
  const base: Omit<MatchInput, 'grades'> = {
    subjects: [],
    subjectCompetencies: [
      { subjectId: 1, competencyId: 10, weight: 1 },
      { subjectId: 2, competencyId: 20, weight: 1 },
    ],
    careerCompetencies: [
      { careerId: 100, competencyId: 10, weight: 1, minLevel: 0.7 },
      { careerId: 100, competencyId: 20, weight: 1, minLevel: 0 },
      { careerId: 200, competencyId: 20, weight: 1, minLevel: 0.9 },
    ],
  };

  it('computes fit, applies penalty per competency below min, sorts by score', () => {
    const [first, second] = matchCareers({
      ...base,
      grades: [{ subjectId: 1, semester: 1, score: 60 }, { subjectId: 2, semester: 1, score: 80 }],
    });
    // career 100: fit = (0.6 + 0.8)/2 = 0.7, comp10 0.6 < 0.7 → ×0.8 = 0.56
    // career 200: fit = 0.8, 0.8 < 0.9 → ×0.8 = 0.64
    expect(first).toMatchObject({ careerId: 200, fit: 0.8, score: 0.64, belowMinCount: 1 });
    expect(second).toMatchObject({ careerId: 100, fit: 0.7, score: 0.56, belowMinCount: 1 });
  });

  it('treats missing competency as 0 and flags it', () => {
    const [, c100] = matchCareers({ ...base, grades: [{ subjectId: 2, semester: 1, score: 100 }] });
    expect(c100?.breakdown.find((b) => b.competencyId === 10)).toMatchObject({ level: null, belowMin: true });
    expect(c100?.score).toBeCloseTo(0.5 * 0.8);
  });
});

// Sanity check of seed weights: a strong profile should rank its own department first.
describe('seed weights', () => {
  const ids = <T extends { code: string }>(rows: T[]) => new Map(rows.map((r, i) => [r.code, i + 1]));
  const subj = ids(seedData.subjects);
  const comp = ids(seedData.competencies);
  const career = ids(seedData.careers);
  const input: Omit<MatchInput, 'grades'> = {
    subjects: seedData.subjects.map((s) => ({ id: subj.get(s.code)!, parentId: s.parent ? subj.get(s.parent)! : null })),
    subjectCompetencies: seedData.subjectCompetencies.map(([s, k, weight]) => ({ subjectId: subj.get(s)!, competencyId: comp.get(k)!, weight })),
    careerCompetencies: seedData.careers.flatMap((c) =>
      c.competencies.map(([k, weight, minLevel]) => ({ careerId: career.get(c.code)!, competencyId: comp.get(k)!, weight, minLevel })),
    ),
  };
  const departmentOf = (careerId: number) => seedData.careers[careerId - 1]!.department;
  const report = (scores: Record<string, number>, fallback = 75): GradeEntry[] =>
    seedData.subjects.map((s) => ({ subjectId: subj.get(s.code)!, semester: 1, score: scores[s.code] ?? fallback }));

  it('every seed code resolves', () => {
    for (const w of [...input.subjectCompetencies, ...input.careerCompetencies]) expect(w.competencyId).toBeDefined();
  });

  it.each([
    ['front_office', { KKP_FO: 95, BING: 92, BINDO: 90 }],
    ['housekeeping', { KKP_HK: 95, PJOK: 90 }],
    ['fnb_service', { KKP_FBS: 95, BING: 70 }],
    ['fnb_production', { KKP_FP: 95, DDP: 90, IPAS: 90 }],
  ] as const)('strong %s profile ranks %s first', (department, scores) => {
    const [top] = matchCareers({ ...input, grades: report({ ...scores }) });
    expect(departmentOf(top!.careerId)).toBe(department);
  });
});
