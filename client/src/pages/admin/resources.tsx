import type { Subject } from '@pramu/shared';
import { useAdminList } from '../../api/hooks';
import { classLabel, competencyTypeLabel, departmentLabel, options, subjectGroupLabel } from '../../lib/labels';
import { AdminResource, type FieldDef } from './AdminResource';

const classOptions = [10, 11, 12].map((n) => ({ value: n, label: `Kelas ${classLabel(n)}` }));
const codeHint = 'Huruf besar, angka, _';

export function AdminSubjects() {
  const subjects = useAdminList<Subject>('subjects');
  const parents = (subjects.data ?? []).filter((s) => !s.parentId).map((s) => ({ value: s.id, label: s.name }));
  const fields: FieldDef[] = [
    { key: 'code', label: 'Kode', type: 'text', hint: codeHint },
    { key: 'name', label: 'Nama', type: 'text' },
    { key: 'group', label: 'Kelompok', type: 'select', options: options(subjectGroupLabel) },
    { key: 'classFrom', label: 'Dari kelas', type: 'select', options: classOptions },
    { key: 'classTo', label: 'Sampai kelas', type: 'select', options: classOptions },
    { key: 'parentId', label: 'Induk (sub-mapel dari)', type: 'select', options: parents, nullable: true, hint: 'Hanya untuk rincian Konsentrasi Keahlian' },
  ];
  return <AdminResource path="subjects" title="Mata pelajaran" noun="mapel" fields={fields}
    description="Mapel yang muncul di form nilai rapor. Mapel yang sudah punya nilai siswa tidak bisa dihapus." />;
}

export function AdminCompetencies() {
  return <AdminResource path="competencies" title="Kompetensi" noun="kompetensi" fields={[
    { key: 'code', label: 'Kode', type: 'text', hint: codeHint },
    { key: 'name', label: 'Nama', type: 'text' },
    { key: 'type', label: 'Jenis', type: 'select', options: options(competencyTypeLabel) },
    { key: 'department', label: 'Departemen', type: 'select', options: options(departmentLabel) },
  ]} description="Jembatan antara mapel dan karier. Hubungkan lewat halaman Bobot." />;
}

export function AdminCareers() {
  return <AdminResource path="careers" title="Karier" noun="karier" fields={[
    { key: 'code', label: 'Kode', type: 'text', hint: codeHint },
    { key: 'title', label: 'Jabatan', type: 'text' },
    { key: 'department', label: 'Departemen', type: 'select', options: options(departmentLabel) },
    { key: 'kkniLevel', label: 'Jenjang KKNI', type: 'number', nullable: true, hint: 'Kosongkan bila di luar KKNI' },
    { key: 'description', label: 'Deskripsi', type: 'textarea', column: false },
    { key: 'nextPath', label: 'Jenjang karier', type: 'textarea', column: false },
  ]} description="Karier yang dihitung kecocokannya. Karier yang sudah muncul di hasil siswa tidak bisa dihapus." />;
}

export function AdminSchools() {
  return <AdminResource path="schools" title="Sekolah" noun="sekolah" fields={[
    { key: 'npsn', label: 'NPSN', type: 'text', hint: '8 digit' },
    { key: 'name', label: 'Nama sekolah', type: 'text' },
    { key: 'city', label: 'Kota/Kabupaten', type: 'text' },
  ]} description="Pilihan sekolah di profil siswa." />;
}
