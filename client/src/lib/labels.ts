import type {
  AbilityType, AchievementField, AchievementLevel, AssessmentKind, Department, ReviewStatus, Role, SubjectGroup, TalentInterest, User,
} from '@panca-talent/shared';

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

export const kindLabel: Record<AssessmentKind, string> = { pancawaluya: 'Pancawaluya', kompetensi: 'Kompetensi' };

/** Assessment scale 1–4 (school's rubric). */
export const scoreLabel: Record<number, string> = { 1: 'Perlu bimbingan', 2: 'Mulai berkembang', 3: 'Kompeten', 4: 'Sangat berkembang' };

/** The five Pancawaluya values, in order. */
export const pancawaluya: [string, string][] = [
  ['Cageur', 'Sehat, bersih, menjaga keselamatan'],
  ['Bageur', 'Ramah, peduli, empati'],
  ['Bener', 'Jujur, disiplin, bertanggung jawab'],
  ['Pinter', 'Berpengetahuan dan kompeten'],
  ['Singer', 'Terampil, cekatan, kreatif'],
];

export const interestLabel: Record<TalentInterest, string> = {
  front_office: 'Front Office',
  housekeeping: 'Housekeeping',
  fnb: 'Food and Beverage',
  english: 'English for Hospitality',
  digital: 'Digital Hospitality',
  unidentified: 'Belum teridentifikasi',
};

export const reviewStatusLabel: Record<ReviewStatus, string> = { pending: 'Menunggu verifikasi', verified: 'Terverifikasi', rejected: 'Ditolak' };

export const achievementFieldLabel: Record<AchievementField, string> = {
  front_office: 'Front Office',
  housekeeping: 'Housekeeping',
  fnb: 'Food & Beverage',
  academic: 'Akademik',
  non_academic: 'Nonakademik',
};

export const achievementLevelLabel: Record<AchievementLevel, string> = {
  school: 'Sekolah',
  regency: 'Kabupaten/Kota',
  province: 'Provinsi',
  national: 'Nasional',
  international: 'Internasional',
  industry: 'Industri',
};

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const formatDay = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', { dateStyle: 'medium' });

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
