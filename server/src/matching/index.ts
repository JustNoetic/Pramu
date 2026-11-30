// Matching engine: pure functions, no DB. Formulas: project_map.md § Matching engine.

export const ALGO_VERSION = 'v1';
/** Score multiplier per competency below the career's minimum. */
export const BELOW_MIN_PENALTY = 0.8;

export type GradeEntry = { subjectId: number; semester: number; score: number };
export type SubjectNode = { id: number; parentId: number | null };
export type SubjectWeight = { subjectId: number; competencyId: number; weight: number };
export type CareerWeight = { careerId: number; competencyId: number; weight: number; minLevel: number };

export type MatchInput = {
  grades: GradeEntry[];
  subjects: SubjectNode[];
  subjectCompetencies: SubjectWeight[];
  careerCompetencies: CareerWeight[];
};

export type CompetencyResult = {
  competencyId: number;
  level: number | null; // null = tidak ada nilai mapel yang mendukung
  weight: number;
  minLevel: number;
  belowMin: boolean;
};

export type CareerMatch = {
  careerId: number;
  score: number;
  fit: number;
  belowMinCount: number;
  breakdown: CompetencyResult[];
};

const round = (n: number) => Math.round(n * 1e4) / 1e4;

/**
 * grade(s,m) = mean of all semester scores / 100.
 * A parent subject is dropped when any of its children is graded (avoids double counting).
 */
export function subjectGrades(grades: GradeEntry[], subjects: SubjectNode[]): Map<number, number> {
  const acc = new Map<number, { sum: number; n: number }>();
  for (const g of grades) {
    const a = acc.get(g.subjectId) ?? { sum: 0, n: 0 };
    a.sum += g.score;
    a.n += 1;
    acc.set(g.subjectId, a);
  }
  const result = new Map<number, number>();
  for (const [id, { sum, n }] of acc) result.set(id, sum / n / 100);
  for (const s of subjects) if (s.parentId !== null && result.has(s.id)) result.delete(s.parentId);
  return result;
}

/** comp(s,k) = Σm w(m,k)·grade(s,m) / Σm w(m,k), over graded subjects only. */
export function competencyProfile(subjectGrade: Map<number, number>, weights: SubjectWeight[]): Map<number, number> {
  const acc = new Map<number, { num: number; den: number }>();
  for (const w of weights) {
    const g = subjectGrade.get(w.subjectId);
    if (g === undefined || w.weight <= 0) continue;
    const a = acc.get(w.competencyId) ?? { num: 0, den: 0 };
    a.num += w.weight * g;
    a.den += w.weight;
    acc.set(w.competencyId, a);
  }
  const result = new Map<number, number>();
  for (const [id, { num, den }] of acc) result.set(id, num / den);
  return result;
}

/**
 * fit(s,c) = Σk w(c,k)·comp(s,k) / Σk w(c,k); missing comp counts as 0.
 * score(s,c) = fit × PENALTY^n, n = competencies with comp < min.
 * Returns careers sorted by score desc.
 */
export function matchCareers(input: MatchInput): CareerMatch[] {
  const profile = competencyProfile(subjectGrades(input.grades, input.subjects), input.subjectCompetencies);

  const byCareer = new Map<number, CareerWeight[]>();
  for (const cw of input.careerCompetencies) {
    const list = byCareer.get(cw.careerId) ?? [];
    list.push(cw);
    byCareer.set(cw.careerId, list);
  }

  const matches: CareerMatch[] = [];
  for (const [careerId, weights] of byCareer) {
    let num = 0;
    let den = 0;
    let belowMinCount = 0;
    const breakdown: CompetencyResult[] = [];
    for (const { competencyId, weight, minLevel } of weights) {
      const level = profile.get(competencyId) ?? null;
      const value = level ?? 0;
      const belowMin = value < minLevel;
      num += weight * value;
      den += weight;
      if (belowMin) belowMinCount++;
      breakdown.push({ competencyId, level: level === null ? null : round(level), weight, minLevel, belowMin });
    }
    const fit = den > 0 ? num / den : 0;
    matches.push({
      careerId,
      score: round(fit * BELOW_MIN_PENALTY ** belowMinCount),
      fit: round(fit),
      belowMinCount,
      breakdown,
    });
  }

  return matches.sort((a, b) => b.score - a.score || a.careerId - b.careerId);
}
