import { Link } from 'react-router';
import { useProfile } from '../api/hooks';
import { ErrorBox, Loading, PageHeader } from '../components/ui';
import { genderLabel } from '../lib/labels';

export function ProfilePage() {
  const profile = useProfile();
  if (profile.isPending) return <Loading />;
  if (profile.error) return <ErrorBox error={profile.error} />;
  const p = profile.data;
  const rows: [string, string | number | null][] = [
    ['Nama', p.name],
    ['NIS', p.nis],
    ['Kelas', p.className],
    ['Jenis kelamin', p.gender && genderLabel[p.gender]],
    ['Tahun lulus', p.graduationYear],
  ];

  return (
    <>
      <PageHeader title="Profil">Data dirimu dikelola oleh guru. Hubungi guru bila ada yang perlu diperbaiki.</PageHeader>
      <div className="card narrow">
        <dl className="facts">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value ?? <span className="muted">Belum diisi</span>}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="row"><Link to="/nilai" className="btn btn-primary">Isi nilai rapor →</Link></p>
    </>
  );
}
