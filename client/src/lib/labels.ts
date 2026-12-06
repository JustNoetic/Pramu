import type { AbilityType, Department, Role, SubjectGroup, User } from '@panca-talent/shared';

export const departmentLabel: Record<Department, string> = {
  front_office: 'Front Office',
  housekeeping: 'Housekeeping',
  fnb_service: 'F&B Service',
  fnb_production: 'F&B Production',
  general: 'Umum',
};

export const subjectGroupLabel: Record<SubjectGroup, string> = {
  umum: 'Umum',
  kejuruan: 'Kejuruan',
  konsentrasi: 'Konsentrasi Keahlian',
  pilihan: 'Pilihan',
  mulok: 'Muatan Lokal',
  pkl: 'PKL',
};

export const abilityTypeLabel: Record<AbilityType, string> = { hard: 'Teknis', soft: 'Non-teknis' };

export const roleLabel: Record<Role, string> = { student: 'Siswa', teacher: 'Guru', admin: 'Admin' };

export const genderLabel = { L: 'Laki-laki', P: 'Perempuan' } as const;

/** Class names used at SMK Negeri 1 Cisarua's Perhotelan program. */
export const classOptions = ['X PH', 'XI PH', 'XII PH'];

export const classLabel = (n: number) => ({ 10: 'X', 11: 'XI', 12: 'XII' })[n] ?? String(n);

export const homeFor = (user: User) => {
  if (user.mustChangePassword) return '/ganti-sandi';
  return { student: '/profil', teacher: '/guru/siswa', admin: '/admin/guru' }[user.role];
};

export const percent = (n: number) => `${Math.round(n * 100)}`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

export const options = <K extends string>(labels: Record<K, string>) =>
  (Object.entries(labels) as [K, string][]).map(([value, label]) => ({ value, label }));

export { semesterRange } from '@panca-talent/shared';
