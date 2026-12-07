import { classOptions, genderLabel, options } from '../../lib/labels';
import { AdminResource } from '../admin/AdminResource';

const passwordHint = 'Sementara, min. 8 karakter. Wajib diganti saat login pertama.';

export function AdminTeachers() {
  return <AdminResource path="/admin/teachers" title="Guru" noun="guru" resetPassword fields={[
    { key: 'name', label: 'Nama', type: 'text' },
    { key: 'email', label: 'Email', type: 'text', hint: 'Dipakai untuk login' },
    { key: 'password', label: 'Kata sandi', type: 'password', createOnly: true, hint: passwordHint },
  ]} description="Akun guru. Guru mendaftarkan siswa dan mengisi asesmen." />;
}

export function TeacherStudents() {
  return <AdminResource path="/teacher/students" title="Data siswa" noun="siswa" resetPassword searchable
    rowLink={(row) => `/guru/siswa/${row.id}`} fields={[
    { key: 'nis', label: 'NIS', type: 'text', hint: 'Dipakai siswa untuk login' },
    { key: 'name', label: 'Nama', type: 'text' },
    { key: 'className', label: 'Kelas', type: 'select', nullable: true, options: classOptions.map((c) => ({ value: c, label: c })) },
    { key: 'gender', label: 'Jenis kelamin', type: 'select', nullable: true, options: options(genderLabel) },
    { key: 'graduationYear', label: 'Tahun lulus', type: 'number', nullable: true, column: false },
    { key: 'password', label: 'Kata sandi', type: 'password', createOnly: true, hint: passwordHint },
  ]} description="Siswa Perhotelan SMK Negeri 1 Cisarua. Buka siswa untuk mengisi asesmen dan talent mapping. Hanya guru yang bisa mendaftarkan akun siswa." />;
}
