import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type Profile, profileSchema } from '@pramu/shared';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client';
import { useProfile, useSchools } from '../api/hooks';
import { ErrorBox, Field, Loading, Notice, PageHeader } from '../components/ui';

const fieldLabels: Record<string, string> = { fullName: 'Nama lengkap', graduationYear: 'Tahun lulus', gender: 'Jenis kelamin', schoolId: 'Sekolah' };

export function ProfilePage() {
  const profile = useProfile();
  const schools = useSchools();
  if (profile.isPending || schools.isPending) return <Loading />;
  if (profile.error || schools.error) return <ErrorBox error={profile.error ?? schools.error} />;
  return <ProfileForm initial={profile.data} schools={schools.data} />;
}

function ProfileForm({ initial, schools }: { initial: Profile | null; schools: { id: number; name: string; city: string }[] }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    fullName: initial?.fullName ?? '',
    graduationYear: String(initial?.graduationYear ?? new Date().getFullYear()),
    gender: initial?.gender ?? '',
    schoolId: initial?.schoolId ? String(initial.schoolId) : '',
  });
  const [localError, setLocalError] = useState<Error | null>(null);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  const save = useMutation({
    mutationFn: (body: unknown) => api<Profile>('/me/profile', { method: 'PUT', body }),
    onSuccess: (data) => qc.setQueryData(['me', 'profile'], data),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = profileSchema.safeParse({
      fullName: form.fullName,
      graduationYear: Number(form.graduationYear),
      gender: form.gender || null,
      schoolId: form.schoolId ? Number(form.schoolId) : null,
    });
    if (!parsed.success) {
      const label = (key: PropertyKey | undefined) => fieldLabels[String(key)] ?? String(key);
      return setLocalError(new Error(parsed.error.issues.map((i) => `${label(i.path[0])}: ${i.message}`).join(' · ')));
    }
    setLocalError(null);
    save.mutate(parsed.data);
  };

  return (
    <>
      <PageHeader title="Profil">Data diri singkat. Nilai rapor diisi di langkah berikutnya.</PageHeader>
      <form className="card stack narrow" onSubmit={onSubmit} noValidate>
        <Field label="Nama lengkap">
          <input value={form.fullName} onChange={set('fullName')} autoComplete="name" />
        </Field>
        <div className="grid-2">
          <Field label="Tahun lulus">
            <input type="number" inputMode="numeric" value={form.graduationYear} onChange={set('graduationYear')} />
          </Field>
          <Field label="Jenis kelamin">
            <select value={form.gender} onChange={set('gender')}>
              <option value="">Tidak diisi</option>
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </Field>
        </div>
        <Field label="Sekolah" hint={schools.length ? undefined : 'Daftar sekolah belum diisi admin.'}>
          <select value={form.schoolId} onChange={set('schoolId')} disabled={!schools.length}>
            <option value="">Tidak diisi</option>
            {schools.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.city})</option>)}
          </select>
        </Field>
        <ErrorBox error={localError ?? save.error} />
        {save.isSuccess && <Notice>Profil tersimpan. <Link to="/nilai">Lanjut isi nilai rapor →</Link></Notice>}
        <div className="row">
          <button className="btn btn-primary" disabled={save.isPending}>Simpan profil</button>
        </div>
      </form>
    </>
  );
}
