import { Link, Navigate } from 'react-router';
import { useMe } from '../api/hooks';
import { Loading } from '../components/ui';
import { homeFor } from '../lib/labels';

export function HomePage() {
  const { data: user, isPending } = useMe();
  if (isPending) return <Loading />;
  if (user) return <Navigate to={homeFor(user)} replace />;
  return (
    <section className="hero">
      <h1>Karier perhotelan yang cocok dengan nilai rapormu</h1>
      <p>
        Untuk lulusan SMK Perhotelan. Masukkan nilai rapor semester 1–6, dan Pramu mencocokkannya dengan
        kompetensi 20 jabatan entry-level di Front Office, Housekeeping, F&amp;B, dan lainnya.
      </p>
      <div className="row">
        <Link to="/daftar" className="btn btn-primary">Mulai sekarang</Link>
        <Link to="/masuk" className="btn">Sudah punya akun</Link>
      </div>
    </section>
  );
}
