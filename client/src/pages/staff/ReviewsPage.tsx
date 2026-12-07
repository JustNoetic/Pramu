import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Achievement } from '@panca-talent/shared';
import { Link } from 'react-router';
import { api } from '../../api/client';
import { useReviews } from '../../api/hooks';
import { AchievementCard } from '../../components/achievements';
import { ReviewActions } from '../../components/review';
import { ErrorBox, Loading, PageHeader } from '../../components/ui';
import { formatDate } from '../../lib/labels';

/** Teacher's queue: grade semesters and achievements waiting for verification, oldest first. */
export function ReviewsPage() {
  const queue = useReviews();
  const qc = useQueryClient();
  const review = useMutation({
    mutationFn: ({ a, reason }: { a: Achievement; reason?: string }) =>
      api(`/teacher/achievements/${a.id}/${reason ? 'reject' : 'verify'}`, { method: 'POST', body: reason ? { reason } : undefined }),
    onSuccess: (_, { a }) => {
      qc.invalidateQueries({ queryKey: ['reviews'] });
      qc.invalidateQueries({ queryKey: ['student', a.studentId] });
    },
  });

  return (
    <>
      <PageHeader title="Verifikasi">Nilai rapor dan prestasi yang dikirim siswa. Nilai diperiksa per semester di halaman siswa.</PageHeader>
      {queue.isPending ? <Loading /> : !queue.data ? <ErrorBox error={queue.error} /> : (
        <>
          <h2 className="section-title">Nilai rapor ({queue.data.grades.length})</h2>
          {!queue.data.grades.length ? <p className="muted">Tidak ada nilai yang menunggu.</p> : (
            <div className="table-wrap card">
              <table className="data">
                <thead><tr><th>Siswa</th><th>Kelas</th><th>Semester</th><th className="num">Mapel</th><th>Dikirim</th><th /></tr></thead>
                <tbody>
                  {queue.data.grades.map((g) => (
                    <tr key={`${g.studentId}:${g.semester}`}>
                      <td>{g.studentName} <span className="muted small">{g.nis}</span></td>
                      <td>{g.className ?? '—'}</td>
                      <td>Semester {g.semester}</td>
                      <td className="num">{g.count}</td>
                      <td className="small muted">{formatDate(g.submittedAt)}</td>
                      <td className="num"><Link className="btn btn-small" to={`/guru/siswa/${g.studentId}?tab=nilai`}>Periksa</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h2 className="section-title">Prestasi ({queue.data.achievements.length})</h2>
          <ErrorBox error={review.error} />
          {!queue.data.achievements.length ? <p className="muted">Tidak ada prestasi yang menunggu.</p> : (
            <div className="stack">
              {queue.data.achievements.map((a) => (
                <AchievementCard key={a.id} a={a} busy={review.isPending}
                  actions={() => <ReviewActions busy={review.isPending} onVerify={() => review.mutate({ a })} onReject={(reason) => review.mutate({ a, reason })} />}>
                  <p className="small"><Link to={`/guru/siswa/${a.studentId}?tab=prestasi`}>{a.studentName}</Link> <span className="muted">· {a.nis}{a.className && ` · ${a.className}`}</span></p>
                </AchievementCard>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
