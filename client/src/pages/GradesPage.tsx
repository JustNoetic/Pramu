import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Grade, RecommendationDetail, Subject, SubjectGroup } from '@panca-talent/shared';
import { Fragment, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/client';
import { useGrades, useSubjects } from '../api/hooks';
import { ErrorBox, Loading, Notice, PageHeader } from '../components/ui';
import { semesterRange, subjectGroupLabel } from '../lib/labels';

const SEMESTERS = [1, 2, 3, 4, 5, 6];
const GROUP_ORDER = Object.keys(subjectGroupLabel) as SubjectGroup[];
const key = (subjectId: number, semester: number) => `${subjectId}:${semester}`;
const isValidScore = (v: string) => v === '' || (/^\d+([.,]\d+)?$/.test(v) && Number(v.replace(',', '.')) <= 100);

export function GradesPage() {
  const subjects = useSubjects();
  const grades = useGrades();
  if (subjects.isPending || grades.isPending) return <Loading />;
  if (subjects.error || grades.error) return <ErrorBox error={subjects.error ?? grades.error} />;
  return <GradesForm subjects={subjects.data} initial={grades.data} />;
}

function GradesForm({ subjects, initial }: { subjects: Subject[]; initial: Grade[] }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [scores, setScores] = useState<Record<string, string>>(() =>
    Object.fromEntries(initial.map((g) => [key(g.subjectId, g.semester), String(g.score)])),
  );
  const parentIds = useMemo(() => new Set(subjects.flatMap((s) => (s.parentId ? [s.parentId] : []))), [subjects]);
  const [detailed, setDetailed] = useState(() => initial.some((g) => subjects.find((s) => s.id === g.subjectId)?.parentId));

  // Detailed report: show sub-mapel instead of their parent; otherwise the reverse.
  const visible = subjects.filter((s) => (detailed ? !parentIds.has(s.id) : !s.parentId));
  const groups = GROUP_ORDER.map((g) => [g, visible.filter((s) => s.group === g)] as const).filter(([, list]) => list.length);
  const invalid = Object.values(scores).some((v) => !isValidScore(v));

  const payload = (): Grade[] =>
    visible.flatMap((s) => {
      const [from, to] = semesterRange(s);
      return SEMESTERS.filter((n) => n >= from && n <= to).flatMap((n) => {
        const v = scores[key(s.id, n)]?.trim();
        return v ? [{ subjectId: s.id, semester: n, score: Number(v.replace(',', '.')) }] : [];
      });
    });

  const save = useMutation({
    mutationFn: async (thenRecommend: boolean) => {
      const saved = await api<Grade[]>('/me/grades', { method: 'PUT', body: { grades: payload() } });
      qc.setQueryData(['me', 'grades'], saved);
      if (!thenRecommend) return { saved, rec: null };
      const rec = await api<RecommendationDetail>('/me/recommendations', { method: 'POST' });
      qc.setQueryData(['me', 'recommendations', rec.id], rec);
      await qc.invalidateQueries({ queryKey: ['me', 'recommendations'], exact: true });
      return { saved, rec };
    },
    onSuccess: ({ rec }) => rec && navigate(`/hasil/${rec.id}`),
  });

  const filled = payload().length;

  return (
    <>
      <PageHeader title="Nilai rapor">
        Isi nilai akhir (0–100) tiap mapel per semester. Kosongkan bila tidak ada. Kolom abu-abu = mapel tidak diajarkan di semester itu.
      </PageHeader>

      <label className="toggle card">
        <input type="checkbox" checked={detailed} onChange={(e) => setDetailed(e.target.checked)} />
        <span>
          <strong>Rapor saya merinci nilai Konsentrasi Keahlian per elemen</strong>
          <span className="muted small"> (Front Office, Housekeeping, F&amp;B Service, …). Hasil lebih akurat bila dirinci.</span>
        </span>
      </label>

      <div className="table-wrap card">
        <table className="grades">
          <thead>
            <tr>
              <th rowSpan={2} className="col-subject">Mata pelajaran</th>
              <th colSpan={2}>Kelas X</th>
              <th colSpan={2}>Kelas XI</th>
              <th colSpan={2}>Kelas XII</th>
              <th rowSpan={2}>Rata-rata</th>
            </tr>
            <tr>{SEMESTERS.map((n) => <th key={n} className="sem">Sem {n}</th>)}</tr>
          </thead>
          <tbody>
            {groups.map(([group, list]) => (
              <Fragment key={group}>
                <tr className="group-row"><th colSpan={8}>{subjectGroupLabel[group]}</th></tr>
                {list.map((s) => {
                  const [from, to] = semesterRange(s);
                  const values = SEMESTERS.map((n) => scores[key(s.id, n)] ?? '').filter((v) => v && isValidScore(v)).map((v) => Number(v.replace(',', '.')));
                  return (
                    <tr key={s.id}>
                      <th scope="row" className="col-subject">{s.name}</th>
                      {SEMESTERS.map((n) => {
                        const k = key(s.id, n);
                        if (n < from || n > to) return <td key={n} className="cell-off" aria-label="Tidak diajarkan" />;
                        const v = scores[k] ?? '';
                        return (
                          <td key={n}>
                            <input
                              className={isValidScore(v) ? '' : 'invalid'}
                              inputMode="decimal"
                              aria-label={`${s.name} semester ${n}`}
                              value={v}
                              onChange={(e) => setScores({ ...scores, [k]: e.target.value })}
                            />
                          </td>
                        );
                      })}
                      <td className="avg">{values.length ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1) : '—'}</td>
                    </tr>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {invalid && <div className="alert alert-error">Ada nilai yang tidak valid (harus angka 0–100).</div>}
      <ErrorBox error={save.error} />
      {save.isSuccess && !save.data.rec && <Notice>{save.data.saved.length} nilai tersimpan.</Notice>}

      <div className="row sticky-actions">
        <span className="muted small">{filled} nilai terisi</span>
        <button className="btn" disabled={invalid || save.isPending} onClick={() => save.mutate(false)}>Simpan</button>
        <button className="btn btn-primary" disabled={invalid || !filled || save.isPending} onClick={() => save.mutate(true)}>
          Simpan &amp; lihat rekomendasi
        </button>
      </div>
    </>
  );
}
