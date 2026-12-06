import type { Subject } from '@panca-talent/shared';
import { useList } from '../../api/hooks';
import { abilityTypeLabel, classLabel, departmentLabel, options, subjectGroupLabel } from '../../lib/labels';
import { AdminResource, type FieldDef } from './AdminResource';

const classOptions = [10, 11, 12].map((n) => ({ value: n, label: `Kelas ${classLabel(n)}` }));
const codeHint = 'Huruf besar, angka, _';

export function AdminSubjects() {
  const subjects = useList<Subject>('/admin/subjects');
  const parents = (subjects.data ?? []).filter((s) => !s.parentId).map((s) => ({ value: s.id, label: s.name }));
  const fields: FieldDef[] = [
    { key: 'code', label: 'Kode', type: 'text', hint: codeHint },
    { key: 'name', label: 'Nama', type: 'text' },
    { key: 'group', label: 'Kelompok', type: 'select', options: options(subjectGroupLabel) },
    { key: 'classFrom', label: 'Dari kelas', type: 'select', options: classOptions },
    { key: 'classTo', label: 'Sampai kelas', type: 'select', options: classOptions },
    { key: 'parentId', label: 'Induk (sub-mapel dari)', type: 'select', options: parents, nullable: true, hint: 'Hanya untuk rincian Konsentrasi Keahlian' },
  ];
  return <AdminResource path="/admin/subjects" catalogKey="subjects" title="Mata pelajaran" noun="mapel" fields={fields}
    description="Mapel yang muncul di form nilai rapor. Mapel yang sudah punya nilai siswa tidak bisa dihapus." />;
}

export function AdminAbilities() {
  return <AdminResource path="/admin/abilities" title="Kemampuan" noun="kemampuan" fields={[
    { key: 'code', label: 'Kode', type: 'text', hint: codeHint },
    { key: 'name', label: 'Nama', type: 'text' },
    { key: 'type', label: 'Jenis', type: 'select', options: options(abilityTypeLabel) },
    { key: 'department', label: 'Departemen', type: 'select', options: options(departmentLabel) },
  ]} description="Dimensi pencocokan karier: jembatan antara nilai (mapel, asesmen) dan karier. Hubungkan lewat halaman Bobot." />;
}

export function AdminCareers() {
  return <AdminResource path="/admin/careers" catalogKey="careers" labelKey="title" title="Karier" noun="karier" fields={[
    { key: 'code', label: 'Kode', type: 'text', hint: codeHint },
    { key: 'title', label: 'Jabatan', type: 'text' },
    { key: 'department', label: 'Departemen', type: 'select', options: options(departmentLabel) },
    { key: 'kkniLevel', label: 'Jenjang KKNI', type: 'number', nullable: true, hint: 'Kosongkan bila di luar KKNI' },
    { key: 'description', label: 'Deskripsi', type: 'textarea', column: false },
    { key: 'nextPath', label: 'Jenjang karier', type: 'textarea', column: false },
  ]} description="Karier yang dihitung kecocokannya. Karier yang sudah muncul di hasil siswa tidak bisa dihapus." />;
}
