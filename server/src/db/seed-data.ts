// Seed data (codes, not ids). Source: docs/riset_kurikulum.md. Weights = initial guesses, to be reviewed.
// Agama, Pancasila, Sejarah: graded but not mapped. They don't differentiate between hotel careers.
import type { AbilityType, AssessmentKind, Department, SubjectGroup } from '@panca-talent/shared/schema';

type Subject = { code: string; name: string; group: SubjectGroup; classFrom: number; classTo: number; parent?: string };
type Ability = { code: string; name: string; type: AbilityType; department: Department };
type Career = {
  code: string;
  title: string;
  department: Department;
  kkniLevel: number | null;
  description: string;
  nextPath: string;
  /** [abilityCode, weight, minLevel] */
  abilities: [string, number, number][];
};

export const subjects: Subject[] = [
  { code: 'PAI', name: 'Pendidikan Agama dan Budi Pekerti', group: 'umum', classFrom: 10, classTo: 12 },
  { code: 'PANCASILA', name: 'Pendidikan Pancasila', group: 'umum', classFrom: 10, classTo: 12 },
  { code: 'BINDO', name: 'Bahasa Indonesia', group: 'umum', classFrom: 10, classTo: 12 },
  { code: 'PJOK', name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan', group: 'umum', classFrom: 10, classTo: 11 },
  { code: 'SEJARAH', name: 'Sejarah', group: 'umum', classFrom: 10, classTo: 11 },
  { code: 'SENBUD', name: 'Seni Budaya', group: 'umum', classFrom: 10, classTo: 10 },
  { code: 'MTK', name: 'Matematika', group: 'kejuruan', classFrom: 10, classTo: 12 },
  { code: 'BING', name: 'Bahasa Inggris', group: 'kejuruan', classFrom: 10, classTo: 12 },
  { code: 'INFORMATIKA', name: 'Informatika', group: 'kejuruan', classFrom: 10, classTo: 10 },
  { code: 'IPAS', name: 'Projek IPAS', group: 'kejuruan', classFrom: 10, classTo: 10 },
  { code: 'DDP', name: 'Dasar-dasar Perhotelan', group: 'kejuruan', classFrom: 10, classTo: 10 },
  { code: 'KKP', name: 'Konsentrasi Keahlian Perhotelan', group: 'konsentrasi', classFrom: 11, classTo: 12 },
  { code: 'KKP_FO', name: 'Front Office', group: 'konsentrasi', classFrom: 11, classTo: 12, parent: 'KKP' },
  { code: 'KKP_HK', name: 'Housekeeping & Laundry', group: 'konsentrasi', classFrom: 11, classTo: 12, parent: 'KKP' },
  { code: 'KKP_FBS', name: 'Food & Beverage Service', group: 'konsentrasi', classFrom: 11, classTo: 12, parent: 'KKP' },
  { code: 'KKP_FP', name: 'Food Production', group: 'konsentrasi', classFrom: 11, classTo: 12, parent: 'KKP' },
  { code: 'KKP_HDS', name: 'Hospitality Digital System', group: 'konsentrasi', classFrom: 11, classTo: 12, parent: 'KKP' },
  { code: 'PKK', name: 'Projek Kreatif dan Kewirausahaan', group: 'kejuruan', classFrom: 11, classTo: 12 },
  { code: 'PKL', name: 'Praktik Kerja Lapangan', group: 'pkl', classFrom: 12, classTo: 12 },
];

export const abilities: Ability[] = [
  { code: 'FO_RESV', name: 'Reservasi kamar', type: 'hard', department: 'front_office' },
  { code: 'FO_RECEPTION', name: 'Resepsi & registrasi tamu', type: 'hard', department: 'front_office' },
  { code: 'FO_PORTER', name: 'Layanan porter / bell', type: 'hard', department: 'front_office' },
  { code: 'FO_CASHIER', name: 'Transaksi keuangan tamu', type: 'hard', department: 'front_office' },
  { code: 'FO_INFO', name: 'Informasi fasilitas & layanan hotel', type: 'hard', department: 'front_office' },
  { code: 'FO_PHONE', name: 'Komunikasi telepon', type: 'hard', department: 'front_office' },
  { code: 'HK_ROOM', name: 'Persiapan & pembersihan kamar', type: 'hard', department: 'housekeeping' },
  { code: 'HK_PUBLIC', name: 'Pembersihan area publik & peralatan', type: 'hard', department: 'housekeeping' },
  { code: 'HK_GUEST', name: 'Layanan housekeeping tamu & lost and found', type: 'hard', department: 'housekeeping' },
  { code: 'HK_FLORAL', name: 'Merangkai bunga', type: 'hard', department: 'housekeeping' },
  { code: 'HK_LINEN', name: 'Pengelolaan linen & seragam', type: 'hard', department: 'housekeeping' },
  { code: 'HK_LAUNDRY', name: 'Proses laundry & laundry valet', type: 'hard', department: 'housekeeping' },
  { code: 'FBS_SERVICE', name: 'Layanan makan & minum', type: 'hard', department: 'fnb_service' },
  { code: 'FBS_ROOMSVC', name: 'Room service', type: 'hard', department: 'fnb_service' },
  { code: 'FBS_BEVERAGE', name: 'Pembuatan & penyajian minuman', type: 'hard', department: 'fnb_service' },
  { code: 'FBS_STORE', name: 'Penerimaan & penyimpanan persediaan', type: 'hard', department: 'fnb_service' },
  { code: 'FP_FOOD', name: 'Pengolahan makanan dasar', type: 'hard', department: 'fnb_production' },
  { code: 'GEN_BUSINESS', name: 'Proses bisnis industri perhotelan', type: 'hard', department: 'general' },
  { code: 'GEN_CHSE', name: 'CHSE / K3LH', type: 'hard', department: 'general' },
  { code: 'GEN_DIGITAL', name: 'Literasi digital & sistem hotel (PMS)', type: 'hard', department: 'general' },
  { code: 'GEN_NUMERACY', name: 'Numerasi', type: 'hard', department: 'general' },
  { code: 'GEN_ENTREPRENEUR', name: 'Kewirausahaan', type: 'hard', department: 'general' },
  { code: 'GEN_FITNESS', name: 'Kebugaran & stamina kerja', type: 'hard', department: 'general' },
  { code: 'SOFT_ENGLISH', name: 'Bahasa Inggris', type: 'soft', department: 'general' },
  { code: 'SOFT_COMM', name: 'Komunikasi', type: 'soft', department: 'general' },
  { code: 'SOFT_SERVICE', name: 'Layanan prima & sikap melayani', type: 'soft', department: 'general' },
  { code: 'SOFT_CREATIVITY', name: 'Kreativitas & estetika', type: 'soft', department: 'general' },
  // Fed by Pancawaluya assessments (no subject maps to them)
  { code: 'SOFT_INTEGRITY', name: 'Integritas & disiplin', type: 'soft', department: 'general' },
  { code: 'SOFT_TEAMWORK', name: 'Kerja sama tim', type: 'soft', department: 'general' },
  { code: 'SOFT_INITIATIVE', name: 'Inisiatif & adaptasi', type: 'soft', department: 'general' },
];

const FO = ['FO_RESV', 'FO_RECEPTION', 'FO_PORTER', 'FO_CASHIER', 'FO_INFO', 'FO_PHONE'];
const HK = ['HK_ROOM', 'HK_PUBLIC', 'HK_GUEST', 'HK_FLORAL', 'HK_LINEN', 'HK_LAUNDRY'];
const FBS = ['FBS_SERVICE', 'FBS_ROOMSVC', 'FBS_BEVERAGE', 'FBS_STORE'];
const all = (subject: string, codes: string[], w: number) => codes.map((k): [string, string, number] => [subject, k, w]);

/** [subjectCode, abilityCode, weight] */
export const subjectAbilities: [string, string, number][] = [
  ['BINDO', 'SOFT_COMM', 1],
  ['PJOK', 'GEN_FITNESS', 1],
  ['SENBUD', 'SOFT_CREATIVITY', 1],
  ['MTK', 'GEN_NUMERACY', 1],
  ['BING', 'SOFT_ENGLISH', 1],
  ['INFORMATIKA', 'GEN_DIGITAL', 0.7],
  ['IPAS', 'GEN_CHSE', 0.4],
  ['DDP', 'GEN_BUSINESS', 1],
  ['DDP', 'GEN_CHSE', 0.8],
  ['DDP', 'SOFT_SERVICE', 0.8],
  ['DDP', 'FO_INFO', 0.5],
  // KKP (parent) only counts when the report has no per-element breakdown
  ...all('KKP', [...FO, ...HK, ...FBS], 1),
  ...all('KKP_FO', FO, 1),
  ...all('KKP_HK', HK, 1),
  ...all('KKP_FBS', FBS, 1),
  ['KKP_FP', 'FP_FOOD', 1],
  ['KKP_FP', 'FBS_STORE', 0.5],
  ['KKP_HDS', 'GEN_DIGITAL', 1],
  ['KKP_HDS', 'FO_RESV', 0.4],
  ['KKP_HDS', 'FO_RECEPTION', 0.3],
  ['PKK', 'GEN_ENTREPRENEUR', 1],
  ['PKK', 'SOFT_CREATIVITY', 0.4],
  ['PKL', 'SOFT_SERVICE', 0.5],
  ['PKL', 'GEN_BUSINESS', 0.3],
];

export const careers: Career[] = [
  // Front Office
  {
    code: 'BELL_ATTENDANT', title: 'Bell Attendant / Porter', department: 'front_office', kkniLevel: 2,
    description: 'Membawa barang tamu, mengantar tamu ke kamar, dan memberi informasi fasilitas hotel.',
    nextPath: 'Bell Captain → Concierge',
    abilities: [['FO_PORTER', 1, 0.7], ['GEN_FITNESS', 0.7, 0.65], ['SOFT_SERVICE', 0.6, 0], ['FO_INFO', 0.5, 0], ['SOFT_ENGLISH', 0.4, 0]],
  },
  {
    code: 'FRONT_DESK_AGENT', title: 'Front Desk Agent / Resepsionis', department: 'front_office', kkniLevel: 3,
    description: 'Menangani check-in/check-out, registrasi, dan pembayaran tamu di meja depan.',
    nextPath: 'Senior Front Desk Agent → Front Office Supervisor',
    abilities: [['FO_RECEPTION', 1, 0.75], ['SOFT_ENGLISH', 0.9, 0.7], ['FO_CASHIER', 0.7, 0], ['SOFT_SERVICE', 0.7, 0], ['FO_INFO', 0.6, 0], ['SOFT_COMM', 0.6, 0], ['GEN_DIGITAL', 0.5, 0]],
  },
  {
    code: 'RESERVATION_AGENT', title: 'Reservation Agent', department: 'front_office', kkniLevel: 3,
    description: 'Menerima dan mengelola pemesanan kamar melalui telepon, email, dan sistem reservasi.',
    nextPath: 'Reservation Supervisor → Revenue Analyst',
    abilities: [['FO_RESV', 1, 0.75], ['GEN_DIGITAL', 0.7, 0], ['SOFT_ENGLISH', 0.7, 0.65], ['FO_PHONE', 0.6, 0], ['SOFT_COMM', 0.5, 0], ['GEN_NUMERACY', 0.4, 0]],
  },
  {
    code: 'TELEPHONE_OPERATOR', title: 'Telephone Operator', department: 'front_office', kkniLevel: 2,
    description: 'Menangani panggilan masuk, wake-up call, dan pesan untuk tamu.',
    nextPath: 'Guest Service Agent → Front Office Supervisor',
    abilities: [['FO_PHONE', 1, 0.7], ['SOFT_COMM', 0.8, 0], ['SOFT_ENGLISH', 0.7, 0.65], ['FO_INFO', 0.5, 0]],
  },
  {
    code: 'CONCIERGE', title: 'Concierge', department: 'front_office', kkniLevel: 3,
    description: 'Membantu kebutuhan khusus tamu: informasi wisata, pemesanan transportasi, dan restoran.',
    nextPath: 'Head Concierge → Guest Relations Manager',
    abilities: [['FO_INFO', 1, 0.75], ['SOFT_ENGLISH', 0.9, 0.75], ['SOFT_SERVICE', 0.8, 0], ['SOFT_COMM', 0.7, 0]],
  },
  // Housekeeping
  {
    code: 'ROOM_ATTENDANT', title: 'Room Attendant', department: 'housekeeping', kkniLevel: 2,
    description: 'Membersihkan dan menyiapkan kamar tamu sesuai standar hotel.',
    nextPath: 'Senior Room Attendant → Floor Supervisor',
    abilities: [['HK_ROOM', 1, 0.7], ['GEN_CHSE', 0.7, 0], ['HK_GUEST', 0.6, 0], ['GEN_FITNESS', 0.6, 0], ['SOFT_SERVICE', 0.4, 0]],
  },
  {
    code: 'PUBLIC_AREA_ATTENDANT', title: 'Public Area Attendant', department: 'housekeeping', kkniLevel: 2,
    description: 'Menjaga kebersihan lobi, koridor, toilet umum, dan area publik lainnya.',
    nextPath: 'Public Area Supervisor',
    abilities: [['HK_PUBLIC', 1, 0.7], ['GEN_CHSE', 0.8, 0], ['GEN_FITNESS', 0.6, 0]],
  },
  {
    code: 'LAUNDRY_ATTENDANT', title: 'Laundry Attendant', department: 'housekeeping', kkniLevel: 2,
    description: 'Mencuci, menyetrika, dan merawat linen, seragam, serta pakaian tamu.',
    nextPath: 'Laundry Supervisor',
    abilities: [['HK_LAUNDRY', 1, 0.7], ['HK_LINEN', 0.6, 0], ['GEN_CHSE', 0.5, 0]],
  },
  {
    code: 'LINEN_ATTENDANT', title: 'Linen & Uniform Attendant', department: 'housekeeping', kkniLevel: 2,
    description: 'Mengelola stok, distribusi, dan perbaikan linen serta seragam karyawan.',
    nextPath: 'Linen Supervisor',
    abilities: [['HK_LINEN', 1, 0.7], ['HK_LAUNDRY', 0.5, 0], ['GEN_NUMERACY', 0.3, 0]],
  },
  {
    code: 'FLORIST', title: 'Florist', department: 'housekeeping', kkniLevel: 2,
    description: 'Merangkai bunga untuk kamar, lobi, dan acara hotel.',
    nextPath: 'Head Florist → Wirausaha dekorasi',
    abilities: [['HK_FLORAL', 1, 0.7], ['SOFT_CREATIVITY', 0.9, 0.7]],
  },
  // F&B Service
  {
    code: 'WAITER', title: 'Waiter / Waitress', department: 'fnb_service', kkniLevel: 2,
    description: 'Melayani pesanan makanan dan minuman tamu di restoran.',
    nextPath: 'Captain → Restaurant Supervisor',
    abilities: [['FBS_SERVICE', 1, 0.7], ['SOFT_SERVICE', 0.8, 0], ['SOFT_ENGLISH', 0.5, 0], ['SOFT_COMM', 0.5, 0], ['GEN_FITNESS', 0.4, 0]],
  },
  {
    code: 'ROOM_SERVICE_ATTENDANT', title: 'Room Service Attendant', department: 'fnb_service', kkniLevel: 2,
    description: 'Menerima pesanan dan mengantarkan makanan serta minuman ke kamar tamu.',
    nextPath: 'In-Room Dining Supervisor',
    abilities: [['FBS_ROOMSVC', 1, 0.7], ['FBS_SERVICE', 0.6, 0], ['SOFT_SERVICE', 0.6, 0], ['FO_PHONE', 0.3, 0]],
  },
  {
    code: 'BANQUET_ATTENDANT', title: 'Banquet Attendant', department: 'fnb_service', kkniLevel: 2,
    description: 'Menyiapkan ruang dan melayani tamu pada acara, rapat, dan pernikahan.',
    nextPath: 'Banquet Captain → Banquet Supervisor',
    abilities: [['FBS_SERVICE', 0.9, 0.65], ['GEN_FITNESS', 0.7, 0], ['SOFT_SERVICE', 0.5, 0], ['SOFT_CREATIVITY', 0.4, 0]],
  },
  {
    code: 'BARTENDER', title: 'Bartender', department: 'fnb_service', kkniLevel: 3,
    description: 'Meracik dan menyajikan minuman di bar serta melayani tamu bar.',
    nextPath: 'Head Bartender → Bar Supervisor',
    abilities: [['FBS_BEVERAGE', 1, 0.75], ['SOFT_ENGLISH', 0.6, 0], ['SOFT_SERVICE', 0.6, 0], ['FBS_STORE', 0.3, 0], ['GEN_NUMERACY', 0.3, 0]],
  },
  {
    code: 'BARISTA', title: 'Barista', department: 'fnb_service', kkniLevel: 2,
    description: 'Menyiapkan dan menyajikan kopi serta minuman non-alkohol.',
    nextPath: 'Head Barista → Wirausaha kedai kopi',
    abilities: [['FBS_BEVERAGE', 1, 0.7], ['SOFT_SERVICE', 0.6, 0], ['SOFT_CREATIVITY', 0.4, 0]],
  },
  // F&B Production
  {
    code: 'COOK_HELPER', title: 'Cook Helper', department: 'fnb_production', kkniLevel: 2,
    description: 'Membantu persiapan bahan, kebersihan dapur, dan pengolahan makanan dasar.',
    nextPath: 'Commis → Demi Chef',
    abilities: [['FP_FOOD', 1, 0.65], ['GEN_CHSE', 0.8, 0.7], ['FBS_STORE', 0.5, 0], ['GEN_FITNESS', 0.4, 0]],
  },
  {
    code: 'COMMIS', title: 'Commis', department: 'fnb_production', kkniLevel: 3,
    description: 'Mengolah makanan di satu section dapur di bawah arahan chef.',
    nextPath: 'Demi Chef → Chef de Partie',
    abilities: [['FP_FOOD', 1, 0.75], ['GEN_CHSE', 0.7, 0.7], ['FBS_STORE', 0.4, 0], ['SOFT_CREATIVITY', 0.3, 0]],
  },
  // Lainnya
  {
    code: 'SALES_MARKETING_STAFF', title: 'Sales & Marketing Staff', department: 'general', kkniLevel: 3,
    description: 'Memasarkan kamar, paket, dan fasilitas hotel kepada perusahaan dan tamu.',
    nextPath: 'Sales Executive → Sales Manager',
    abilities: [['SOFT_COMM', 1, 0.75], ['SOFT_ENGLISH', 0.8, 0.7], ['GEN_BUSINESS', 0.7, 0], ['GEN_DIGITAL', 0.5, 0], ['GEN_ENTREPRENEUR', 0.5, 0]],
  },
  {
    code: 'CRUISE_SHIP_STAFF', title: 'Kru Kapal Pesiar (Hotel Division)', department: 'general', kkniLevel: 3,
    description: 'Bekerja di divisi hotel kapal pesiar: kabin, restoran, atau layanan tamu.',
    nextPath: 'Senior Steward → Supervisor divisi hotel',
    abilities: [['SOFT_ENGLISH', 1, 0.8], ['SOFT_SERVICE', 0.8, 0], ['FBS_SERVICE', 0.5, 0], ['HK_ROOM', 0.5, 0], ['GEN_FITNESS', 0.5, 0]],
  },
  {
    code: 'WIRAUSAHA', title: 'Wirausaha Perhotelan', department: 'general', kkniLevel: null,
    description: 'Membangun usaha sendiri: homestay, katering, atau jasa penyelenggaraan acara.',
    nextPath: 'Pemilik usaha → pengembangan jaringan usaha',
    abilities: [['GEN_ENTREPRENEUR', 1, 0.7], ['GEN_BUSINESS', 0.7, 0], ['GEN_NUMERACY', 0.5, 0], ['SOFT_SERVICE', 0.5, 0], ['SOFT_CREATIVITY', 0.4, 0]],
  },
];

type AssessmentItem = {
  code: string;
  kind: AssessmentKind;
  group: string;
  name: string;
  /** [abilityCode, weight]: how the score feeds matching. First guess, to review with teachers. */
  abilities: [string, number][];
};

/** From the school's PANCA TALENT prototype. Order = display order. */
export const assessmentItems: AssessmentItem[] = [
  // Pancawaluya (character), scale 1–4
  { code: 'PW_C1', kind: 'pancawaluya', group: 'Cageur', name: 'Menjaga grooming', abilities: [['SOFT_SERVICE', 0.6]] },
  { code: 'PW_C2', kind: 'pancawaluya', group: 'Cageur', name: 'Menerapkan K3', abilities: [['GEN_CHSE', 1]] },
  { code: 'PW_C3', kind: 'pancawaluya', group: 'Cageur', name: 'Menjaga kebersihan area kerja', abilities: [['GEN_CHSE', 0.7], ['HK_PUBLIC', 0.5]] },
  { code: 'PW_C4', kind: 'pancawaluya', group: 'Cageur', name: 'Menjaga kesiapan fisik', abilities: [['GEN_FITNESS', 1]] },
  { code: 'PW_B1', kind: 'pancawaluya', group: 'Bageur', name: 'Ramah kepada tamu', abilities: [['SOFT_SERVICE', 1], ['SOFT_COMM', 0.5]] },
  { code: 'PW_B2', kind: 'pancawaluya', group: 'Bageur', name: 'Kerja sama tim', abilities: [['SOFT_TEAMWORK', 1]] },
  { code: 'PW_B3', kind: 'pancawaluya', group: 'Bageur', name: 'Menunjukkan empati', abilities: [['SOFT_SERVICE', 0.8]] },
  { code: 'PW_B4', kind: 'pancawaluya', group: 'Bageur', name: 'Peduli terhadap lingkungan', abilities: [['GEN_CHSE', 0.5]] },
  { code: 'PW_N1', kind: 'pancawaluya', group: 'Bener', name: 'Disiplin waktu', abilities: [['SOFT_INTEGRITY', 1]] },
  { code: 'PW_N2', kind: 'pancawaluya', group: 'Bener', name: 'Jujur dan bertanggung jawab', abilities: [['SOFT_INTEGRITY', 1], ['FO_CASHIER', 0.3]] },
  { code: 'PW_N3', kind: 'pancawaluya', group: 'Bener', name: 'Mematuhi SOP', abilities: [['SOFT_INTEGRITY', 0.6], ['GEN_BUSINESS', 0.5]] },
  { code: 'PW_N4', kind: 'pancawaluya', group: 'Bener', name: 'Menjaga privasi tamu', abilities: [['SOFT_INTEGRITY', 0.6], ['FO_RECEPTION', 0.4]] },
  { code: 'PW_P1', kind: 'pancawaluya', group: 'Pinter', name: 'Memahami SOP Front Office', abilities: [['FO_RECEPTION', 0.6], ['FO_RESV', 0.6], ['FO_INFO', 0.6]] },
  { code: 'PW_P2', kind: 'pancawaluya', group: 'Pinter', name: 'Komunikasi bahasa Inggris', abilities: [['SOFT_ENGLISH', 1]] },
  { code: 'PW_P3', kind: 'pancawaluya', group: 'Pinter', name: 'Memahami prosedur hotel', abilities: [['GEN_BUSINESS', 1]] },
  { code: 'PW_P4', kind: 'pancawaluya', group: 'Pinter', name: 'Memecahkan masalah pelayanan', abilities: [['SOFT_SERVICE', 0.6], ['SOFT_INITIATIVE', 0.6]] },
  { code: 'PW_S1', kind: 'pancawaluya', group: 'Singer', name: 'Kecekatan bekerja', abilities: [['GEN_FITNESS', 0.5], ['SOFT_INITIATIVE', 0.5]] },
  { code: 'PW_S2', kind: 'pancawaluya', group: 'Singer', name: 'Kreativitas menyelesaikan masalah', abilities: [['SOFT_CREATIVITY', 1]] },
  { code: 'PW_S3', kind: 'pancawaluya', group: 'Singer', name: 'Inisiatif bekerja', abilities: [['SOFT_INITIATIVE', 1]] },
  { code: 'PW_S4', kind: 'pancawaluya', group: 'Singer', name: 'Beradaptasi dengan situasi', abilities: [['SOFT_INITIATIVE', 0.8]] },
  // Kompetensi (practical skills, assessed by demonstration against SOP), scale 1–4
  { code: 'KP_FO_GREET', kind: 'kompetensi', group: 'Front Office', name: 'Greeting dan welcoming guest', abilities: [['FO_RECEPTION', 0.7], ['SOFT_SERVICE', 0.6]] },
  { code: 'KP_FO_RESV', kind: 'kompetensi', group: 'Front Office', name: 'Melaksanakan reservasi', abilities: [['FO_RESV', 1]] },
  { code: 'KP_FO_CHECKIN', kind: 'kompetensi', group: 'Front Office', name: 'Prosedur check-in', abilities: [['FO_RECEPTION', 1]] },
  { code: 'KP_FO_CHECKOUT', kind: 'kompetensi', group: 'Front Office', name: 'Prosedur check-out dan pembayaran', abilities: [['FO_CASHIER', 1]] },
  { code: 'KP_FO_COMPLAINT', kind: 'kompetensi', group: 'Front Office', name: 'Menangani keluhan tamu', abilities: [['SOFT_SERVICE', 0.8], ['SOFT_COMM', 0.6], ['FO_INFO', 0.4]] },
  { code: 'KP_HK_BED', kind: 'kompetensi', group: 'Housekeeping', name: 'Making bed sesuai standar', abilities: [['HK_ROOM', 1]] },
  { code: 'KP_HK_ROOM', kind: 'kompetensi', group: 'Housekeeping', name: 'Membersihkan kamar sesuai SOP', abilities: [['HK_ROOM', 1], ['HK_PUBLIC', 0.3]] },
  { code: 'KP_FB_TABLE', kind: 'kompetensi', group: 'Food and Beverage', name: 'Table setting dan persiapan pelayanan', abilities: [['FBS_SERVICE', 1]] },
  { code: 'KP_EN_COMM', kind: 'kompetensi', group: 'English for Hospitality', name: 'Komunikasi bahasa Inggris', abilities: [['SOFT_ENGLISH', 1]] },
  { code: 'KP_DH_SYSTEM', kind: 'kompetensi', group: 'Digital Hospitality', name: 'Mengoperasikan sistem reservasi/hotel', abilities: [['GEN_DIGITAL', 1], ['FO_RESV', 0.4]] },
];
