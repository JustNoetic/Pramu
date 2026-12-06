import type { Department } from '@panca-talent/shared';
import { Link, Navigate } from 'react-router';
import { useMe } from '../api/hooks';
import { Loading } from '../components/ui';
import { departmentLabel, homeFor } from '../lib/labels';

const steps: [string, string, string][] = [
  ['I', 'Asesmen guru', 'Guru menilai karakter Pancawaluya dan kompetensi praktik perhotelan setiap siswa.'],
  ['II', 'Nilai & prestasi', 'Siswa mengisi nilai rapor dan prestasi; guru memverifikasinya.'],
  ['III', 'Rekomendasi karier', 'Peringkat jabatan perhotelan beserta rincian kemampuan yang mendukungnya.'],
];

const departments: [Department, string][] = [
  ['front_office', 'Resepsionis, reservasi, concierge'],
  ['housekeeping', 'Room attendant, laundry, florist'],
  ['fnb_service', 'Waiter, bartender, barista'],
  ['fnb_production', 'Cook helper, commis'],
];

export function HomePage() {
  const { data: user, isPending } = useMe();
  if (isPending) return <Loading />;
  if (user) return <Navigate to={homeFor(user)} replace />;
  return (
    <>
      <section className="hero-full">
        <div className="hero-inner">
          <p className="eyebrow">Perhotelan · SMK Negeri 1 Cisarua</p>
          <h1>Kenali talentamu, temukan karier yang <em>cocok</em></h1>
          <span className="rule" />
          <p className="hero-lead">
            Panca Talent merangkum asesmen karakter Pancawaluya, kompetensi praktik, nilai rapor, dan prestasi,
            lalu mencocokkannya dengan 20 jabatan entry-level di Front Office, Housekeeping, F&amp;B, dan lainnya.
          </p>
          <div className="row">
            <Link to="/masuk" className="btn btn-gold btn-lg">Masuk</Link>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="section-heading">
          <p className="eyebrow">Cara kerja</p>
          <h2>Tiga langkah sederhana</h2>
        </div>
        <ol className="steps-list">
          {steps.map(([n, title, desc]) => (
            <li key={n}>
              <span className="numeral">{n}</span>
              <h3>{title}</h3>
              <p>{desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-section">
        <div className="section-heading">
          <p className="eyebrow">Departemen</p>
          <h2>Jelajahi dunia perhotelan</h2>
        </div>
        <div className="dept-grid">
          {departments.map(([d, roles]) => (
            <figure key={d} className={`dept-card dept-card-${d}`}>
              <figcaption>
                <span>{departmentLabel[d]}</span>
                <small>{roles}</small>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="landing-cta">
        <h2>Siap menemukan jabatan pertamamu?</h2>
        <p className="muted">Akun siswa dibuat oleh guru. Masuk dengan NIS dan kata sandi dari gurumu.</p>
        <Link to="/masuk" className="btn btn-primary btn-lg">Masuk</Link>
      </section>
    </>
  );
}
