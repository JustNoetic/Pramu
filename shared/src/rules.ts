/** Kelas X = semester 1–2, XI = 3–4, XII = 5–6. */
export const semesterRange = (s: { classFrom: number; classTo: number }) =>
  [(s.classFrom - 10) * 2 + 1, (s.classTo - 10) * 2 + 2] as const;
