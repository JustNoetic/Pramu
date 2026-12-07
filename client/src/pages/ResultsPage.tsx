import { Link, Navigate } from 'react-router';
import { useRecommendations } from '../api/hooks';
import { ErrorBox, Loading, PageHeader } from '../components/ui';
import { formatDate } from '../lib/labels';

export function ResultsPage() {
  const { data, isPending, error } = useRecommendations();
  if (isPending) return <Loading />;
  if (error) return <ErrorBox error={error} />;

  if (!data.length) {
    return (
      <>
        <PageHeader title="Hasil rekomendasi" />
        <div className="card empty">
          <p>Belum ada hasil. Isi nilai rapor dan tunggu verifikasi guru, lalu hitung rekomendasi.</p>
          <Link to="/nilai" className="btn btn-primary">Isi nilai rapor</Link>
        </div>
      </>
    );
  }
  if (data.length === 1) return <Navigate to={`/hasil/${data[0]!.id}`} replace />;

  return (
    <>
      <PageHeader title="Riwayat hasil">Setiap perhitungan disimpan, jadi kamu bisa membandingkan hasil setelah nilai berubah.</PageHeader>
      <ul className="card list">
        {data.map((r, i) => (
          <li key={r.id}>
            <Link to={`/hasil/${r.id}`}>{formatDate(r.createdAt)}</Link>
            {i === 0 && <span className="chip">Terbaru</span>}
          </li>
        ))}
      </ul>
    </>
  );
}
