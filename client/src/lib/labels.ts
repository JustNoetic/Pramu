import type { CompetencyType, Department, SubjectGroup, User } from '@pramu/shared';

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

export const competencyTypeLabel: Record<CompetencyType, string> = { hard: 'Teknis', soft: 'Non-teknis' };

export const classLabel = (n: number) => ({ 10: 'X', 11: 'XI', 12: 'XII' })[n] ?? String(n);

export const homeFor = (user: User) => (user.role === 'admin' ? '/admin/mapel' : '/nilai');

export const percent = (n: number) => `${Math.round(n * 100)}`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

export const options = <K extends string>(labels: Record<K, string>) =>
  (Object.entries(labels) as [K, string][]).map(([value, label]) => ({ value, label }));

export { semesterRange } from '@pramu/shared';
