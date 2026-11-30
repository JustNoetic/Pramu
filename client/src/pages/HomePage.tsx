import type { Department } from '@pramu/shared';
import { Link, Navigate } from 'react-router';
import { useMe } from '../api/hooks';
import { Loading } from '../components/ui';
import { departmentLabel, homeFor } from '../lib/labels';

const steps: [string, string, string][] = [
  ['I', 'Isi profil', 'Nama, sekolah, dan tahun lulus.'],
  ['II', 'Masukkan nilai rapor', 'Nilai setiap mapel untuk semester 1–6.'],
  ['III', 'Lihat rekomendasi', 'Peringkat jabatan beserta rincian kompetensi yang mendukungnya.'],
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
          <p className="eyebrow">Untuk lulusan SMK Perhotelan</p>
          <h1>Karier perhotelan yang <em>cocok</em> dengan nilai rapormu</h1>
          <span className="rule" />
          <p className="hero-lead">
            Masukkan nilai rapor semester 1–6, dan Pramu mencocokkannya dengan kompetensi 20 jabatan entry-level
            di Front Office, Housekeeping, F&amp;B, dan lainnya.
          </p>
          <div className="row">
            <Link to="/daftar" className="btn btn-gold btn-lg">Mulai sekarang</Link>
            <Link to="/masuk" className="btn btn-outline-light btn-lg">Sudah punya akun</Link>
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
        <Link to="/daftar" className="btn btn-primary btn-lg">Daftar gratis</Link>
      </section>
    </>
  );
}
