import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Grade, GradeSemester, RecommendationDetail, Subject, SubjectGroup } from '@panca-talent/shared';
import { Fragment, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/client';
import { useGrades, useMySemesters, useSubjects } from '../api/hooks';
import { ReviewActions, StatusBadge } from '../components/review';
import { ErrorBox, Loading, Notice, PageHeader } from '../components/ui';
import { formatDate, semesterRange, subjectGroupLabel } from '../lib/labels';

const SEMESTERS = [1, 2, 3, 4, 5, 6];
const GROUP_ORDER = Object.keys(subjectGroupLabel) as SubjectGroup[];
const key = (subjectId: number, semester: number) => `${subjectId}:${semester}`;
const isValidScore = (v: string) => v === '' || (/^\d+([.,]\d+)?$/.test(v) && Number(v.replace(',', '.')) <= 100);

export function GradesPage() {
  const subjects = useSubjects();
  const grades = useGrades();
  const semesters = useMySemesters();
  return (
    <>
      <PageHeader title="Nilai rapor">
        Isi nilai akhir (0–100) tiap mapel per semester. Kosongkan bila tidak ada. Kolom abu-abu = mapel tidak diajarkan di semester itu.
        Guru memverifikasi tiap semester; hanya semester terverifikasi yang dipakai untuk rekomendasi karier.
      </PageHeader>
      {subjects.isPending || grades.isPending || semesters.isPending ? <Loading /> : !subjects.data || !grades.data || !semesters.data ? (
        <ErrorBox error={subjects.error ?? grades.error ?? semesters.error} />
      ) : (
        <GradesForm subjects={subjects.data} initial={grades.data} semesters={semesters.data} />
      )}
    </>
  );
}

/** Grade table. Without `studentId` it is the student's own form (changes await verification); with it, a teacher's (auto-verified). */
export function GradesForm({ subjects, initial, semesters, studentId }: {
  subjects: Subject[];
  initial: Grade[];
  semesters: GradeSemester[];
  studentId?: number;
}) {
  const teacher = studentId !== undefined;
  const statusOf = new Map(semesters.map((s) => [s.semester, s]));
  const rejected = semesters.filter((s) => s.status === 'rejected');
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
    mutationFn: async () => {
      const path = teacher ? `/teacher/students/${studentId}/grades` : '/me/grades';
      const saved = await api<Grade[]>(path, { method: 'PUT', body: { grades: payload() } });
      await qc.invalidateQueries({ queryKey: teacher ? ['student', studentId] : ['me', 'grades'] });
      return saved;
    },
  });
  const recommend = useMutation({
    mutationFn: async () => {
      const rec = await api<RecommendationDetail>('/me/recommendations', { method: 'POST' });
      qc.setQueryData(['me', 'recommendations', rec.id], rec);
      await qc.invalidateQueries({ queryKey: ['me', 'recommendations'], exact: true });
      return rec;
    },
    onSuccess: (rec) => navigate(`/hasil/${rec.id}`),
  });

  const filled = payload().length;
  const anyVerified = semesters.some((s) => s.status === 'verified');

  return (
    <>
      {rejected.map((s) => (
        <div key={s.semester} className="alert alert-error">
          <strong>Semester {s.semester} ditolak{s.reviewerName ? ` oleh ${s.reviewerName}` : ''}:</strong> {s.rejectReason}
          {!teacher && <div className="small">Perbaiki nilainya lalu simpan untuk mengirim ulang.</div>}
        </div>
      ))}

      <label className="toggle card">
        <input type="checkbox" checked={detailed} onChange={(e) => setDetailed(e.target.checked)} />
        <span>
          <strong>{teacher ? 'Rapor' : 'Rapor saya'} merinci nilai Konsentrasi Keahlian per elemen</strong>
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
            {semesters.length > 0 && (
              <tr className="sem-status">
                <th className="col-subject muted small">Status</th>
                {SEMESTERS.map((n) => {
                  const st = statusOf.get(n);
                  return <th key={n}>{st && <StatusBadge status={st.status} short />}</th>;
                })}
                <th />
              </tr>
            )}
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
      <ErrorBox error={save.error ?? recommend.error} />
      {save.isSuccess && (
        <Notice>
          {save.data.length} nilai tersimpan.{' '}
          {teacher ? 'Semester yang Anda ubah langsung terverifikasi.' : 'Semester yang berubah menunggu verifikasi guru.'}
        </Notice>
      )}

      <div className="row sticky-actions">
        <span className="muted small">{filled} nilai terisi</span>
        <button className={teacher ? 'btn btn-primary' : 'btn'} disabled={invalid || save.isPending} onClick={() => save.mutate()}>
          {teacher ? 'Simpan (langsung terverifikasi)' : 'Simpan & kirim untuk verifikasi'}
        </button>
        {!teacher && (
          <button className="btn btn-primary" disabled={!anyVerified || recommend.isPending} onClick={() => recommend.mutate()}
            title={anyVerified ? undefined : 'Belum ada semester terverifikasi'}>
            Lihat rekomendasi
          </button>
        )}
      </div>

      {teacher && <SemesterReview studentId={studentId} semesters={semesters} />}
    </>
  );
}

/** Teacher: verify or reject each semester the student submitted. */
function SemesterReview({ studentId, semesters }: { studentId: number; semesters: GradeSemester[] }) {
  const qc = useQueryClient();
  const review = useMutation({
    mutationFn: ({ semester, reason }: { semester: number; reason?: string }) =>
      api(`/teacher/students/${studentId}/grades/${semester}/${reason ? 'reject' : 'verify'}`, { method: 'POST', body: reason ? { reason } : undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['student', studentId] });
      qc.invalidateQueries({ queryKey: ['reviews'] });
    },
  });
  return (
    <section className="card stack">
      <h2>Verifikasi per semester</h2>
      {!semesters.length ? <p className="muted">Belum ada nilai.</p> : (
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Semester</th><th>Status</th><th>Keterangan</th><th /></tr></thead>
            <tbody>
              {semesters.map((s) => (
                <tr key={s.semester}>
                  <td>Semester {s.semester}</td>
                  <td><StatusBadge status={s.status} /></td>
                  <td className="small">
                    {s.status === 'pending' ? <span className="muted">Dikirim {formatDate(s.submittedAt)}</span> : (
                      <>
                        {s.reviewerName && <span className="muted">{s.reviewerName}{s.reviewedAt && ` · ${formatDate(s.reviewedAt)}`}</span>}
                        {s.rejectReason && <div className="reject-reason">{s.rejectReason}</div>}
                      </>
                    )}
                  </td>
                  <td className="num">
                    {s.status !== 'verified' && (
                      <ReviewActions busy={review.isPending}
                        onVerify={() => review.mutate({ semester: s.semester })}
                        onReject={(reason) => review.mutate({ semester: s.semester, reason })} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ErrorBox error={review.error} />
    </section>
  );
}
