/** Kelas X = semester 1–2, XI = 3–4, XII = 5–6. */
export const semesterRange = (s: { classFrom: number; classTo: number }) =>
  [(s.classFrom - 10) * 2 + 1, (s.classTo - 10) * 2 + 2] as const;

type Dated = { id: number; date: string; scores: { itemId: number; score: number }[] };

/**
 * Latest score per item across assessments (newest date wins, then newest id). Used for the student's
 * current profile and, later, for matching: a student who improved is judged on the new score.
 */
export function latestScores(assessments: Dated[]): Map<number, { score: number; date: string }> {
  const sorted = [...assessments].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const latest = new Map<number, { score: number; date: string }>();
  for (const a of sorted) for (const s of a.scores) if (!latest.has(s.itemId)) latest.set(s.itemId, { score: s.score, date: a.date });
  return latest;
}
