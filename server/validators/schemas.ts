import { z } from 'zod';

export const AGE_GROUPS = ['Dewasa Muda', 'Paruh Baya', 'Lansia'] as const;
export const GENDERS = ['Laki-laki', 'Perempuan'] as const;
export const MEDICATION_CATEGORIES = [
  'CCB',
  'ACE Inhibitor',
  'ARB',
  'Beta Blocker',
  'Diuretik',
  'Kombinasi (FDC)',
] as const;
export const CAPSULE_VARIANTS = [
  'blue-white',
  'cream-slate',
  'yogurt-white',
  'berry-cream',
  'navy-slate',
  'slate-light',
] as const;

export const scientificReferenceSchema = z.object({
  id: z.string().min(1).max(80).optional(),
  title: z.string().trim().min(2, 'Judul sumber referensi wajib diisi.').max(250),
  institutionOrAuthor: z.string().trim().min(2, 'Institusi/penulis referensi wajib diisi.').max(200),
  year: z.number().int().min(1990).max(2030),
  urlOrDoi: z
    .string()
    .trim()
    .max(300)
    .optional()
    .refine(
      (val) => !val || val.startsWith('https://') || val.startsWith('http://') || val.startsWith('10.'),
      'URL harus diawali http(s):// atau DOI diawali 10.'
    ),
  reviewedAt: z.string().nullable().optional(),
  validationStatus: z.enum(['pending_review', 'validated']).optional(),
  reviewerName: z.string().trim().max(150).optional(),
});

export const respondentLoginSchema = z.object({
  code: z.string().trim().min(2, 'Masukkan kode responden terlebih dahulu.').max(32),
});

export const respondentCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^(R-\d{3,}|[A-Z]{2,6}-\d{2,5}|TC-[A-Z0-9]{4,10})$/,
      'Format kode responden harus seperti HTN-001, R-007, atau TC-84K2M.'
    )
    .optional(),
  generateAnonymousCode: z.boolean().optional(),
  label: z.string().trim().max(120).optional().default(''),
  ageGroup: z.enum(AGE_GROUPS).optional().default('Paruh Baya'),
  gender: z.enum(GENDERS).optional().default('Perempuan'),
  pretestScore: z.number().min(0).max(100).nullable().optional().default(null),
  posttestScore: z.number().min(0).max(100).nullable().optional().default(null),
  scoreNotes: z.string().trim().max(500).optional().default(''),
});

export const respondentBatchCreateSchema = z.object({
  count: z.number().int().min(1, 'Minimal 1 peserta.').max(150, 'Maksimal 150 peserta per batch.'),
  prefix: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,6}$/, 'Awalan kode harus 2–6 huruf kapital (contoh: HTN).')
    .optional()
    .default('HTN'),
  mode: z.enum(['sequential', 'random']).optional().default('sequential'),
  startNumber: z.number().int().min(1).max(9000).optional().default(1),
  labelPrefix: z.string().trim().max(80).optional().default('Peserta Uji Coba'),
  ageGroup: z.enum(AGE_GROUPS).optional().default('Paruh Baya'),
  gender: z.enum(GENDERS).optional().default('Perempuan'),
});

export const respondentUpdateSchema = z.object({
  status: z.enum(['active', 'inactive']).optional(),
  label: z.string().trim().min(1).max(120).optional(),
  ageGroup: z.enum(AGE_GROUPS).optional(),
  gender: z.enum(GENDERS).optional(),
  pretestScore: z.number().min(0).max(100).nullable().optional(),
  posttestScore: z.number().min(0).max(100).nullable().optional(),
  scoreNotes: z.string().trim().max(500).optional(),
  resetConsent: z.boolean().optional(),
  resetReason: z.string().trim().max(300).optional(),
});

export const educationCreateSchema = z.object({
  title: z.string().trim().min(3, 'Judul materi minimal 3 karakter.').max(150),
  subtitle: z.string().trim().max(220).optional().default(''),
  summary: z.string().trim().min(10, 'Ringkasan materi minimal 10 karakter.').max(1500),
  content: z.array(z.string().trim().min(1).max(3000)).max(20).optional().default([]),
  keyTakeaways: z.array(z.string().trim().min(1).max(600)).max(15).optional().default([]),
  imageUrl: z.string().trim().max(300).optional(),
  imageAlt: z.string().trim().max(250).optional(),
  references: z.array(scientificReferenceSchema).max(20).optional().default([]),
});

export const educationUpdateSchema = z.object({
  title: z.string().trim().min(3).max(150).optional(),
  subtitle: z.string().trim().max(220).optional(),
  summary: z.string().trim().min(10).max(1500).optional(),
  content: z.array(z.string().trim().min(1).max(3000)).max(20).optional(),
  keyTakeaways: z.array(z.string().trim().min(1).max(600)).max(15).optional(),
  imageUrl: z.string().trim().max(300).optional(),
  imageAlt: z.string().trim().max(250).optional(),
  references: z.array(scientificReferenceSchema).max(20).optional(),
  validated: z.boolean().optional(),
  validatedBy: z.string().trim().max(150).optional(),
});

export const medicationCreateSchema = z.object({
  name: z.string().trim().min(2, 'Nama obat wajib diisi.').max(120),
  genericName: z.string().trim().max(150).optional(),
  category: z.enum(MEDICATION_CATEGORIES).default('CCB'),
  capsuleVariant: z.enum(CAPSULE_VARIANTS).optional().default('blue-white'),
  commonStrengths: z.array(z.string().trim().min(1).max(60)).max(10).optional().default([]),
  shortSummary: z.string().trim().min(5, 'Ringkasan obat wajib diisi.').max(800),
  indication: z.string().trim().max(1000).optional().default(''),
  mechanism: z.string().trim().max(2000).optional().default(''),
  generalUsage: z.string().trim().max(2000).optional().default(''),
  commonSideEffects: z.array(z.string().trim().min(1).max(400)).max(20).optional().default([]),
  contraindications: z.array(z.string().trim().min(1).max(400)).max(20).optional().default([]),
  specialPrecautions: z.array(z.string().trim().min(1).max(400)).max(20).optional().default([]),
  drugInteractions: z.array(z.string().trim().min(1).max(500)).max(20).optional().default([]),
  pregnancyWarning: z.string().trim().max(800).optional().default(''),
  seekDoctorWhen: z.array(z.string().trim().min(1).max(400)).max(20).optional().default([]),
  references: z.array(scientificReferenceSchema).max(20).optional().default([]),
});

export const medicationUpdateSchema = medicationCreateSchema.partial().extend({
  validated: z.boolean().optional(),
  validatedBy: z.string().trim().max(150).optional(),
});

export const knowledgeBaseCreateSchema = z.object({
  title: z.string().trim().min(3, 'Judul referensi wajib diisi.').max(200),
  source: z.string().trim().min(2, 'Sumber referensi wajib diisi.').max(200),
  category: z.string().trim().min(2).max(100).optional().default('Umum'),
  content: z.string().trim().min(10, 'Isi referensi wajib diisi.').max(6000),
  references: z.array(scientificReferenceSchema).max(20).optional().default([]),
  active: z.boolean().optional().default(true),
});

export const knowledgeBaseUpdateSchema = knowledgeBaseCreateSchema.partial().extend({
  validationStatus: z.enum(['pending_review', 'validated']).optional(),
  reviewedBy: z.string().trim().max(150).optional(),
});

export const flaggedReviewSchema = z.object({
  status: z.enum(['pending', 'reviewed']).optional(),
  reviewerNotes: z.string().trim().max(1000).optional(),
});

export const CHAT_MODES = ['general', 'medication', 'lifestyle', 'doctor_prep'] as const;

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1, 'Pertanyaan tidak boleh kosong.').max(1000, 'Pertanyaan maksimal 1000 karakter.'),
  mode: z.enum(CHAT_MODES).optional().default('general'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(2000),
      })
    )
    .max(12)
    .optional()
    .default([]),
});

export const ARTICLE_CATEGORIES = [
  'Dasar Hipertensi',
  'Gaya Hidup',
  'Kepatuhan Obat',
  'Pengukuran Tensi',
] as const;

export const TIP_CATEGORIES = [
  'Pola Makan',
  'Aktivitas Fisik',
  'Kepatuhan Obat',
  'Pemantauan',
] as const;

export const healthArticleCreateSchema = z.object({
  category: z.enum(ARTICLE_CATEGORIES).default('Dasar Hipertensi'),
  title: z.string().trim().min(5, 'Judul artikel minimal 5 karakter.').max(180),
  summary: z.string().trim().min(10, 'Ringkasan artikel minimal 10 karakter.').max(600),
  content: z.array(z.string().trim().min(1).max(3000)).min(1).max(20),
  keyPoints: z.array(z.string().trim().min(1).max(500)).max(12).optional().default([]),
  readTimeMinutes: z.number().int().min(1).max(30).optional().default(3),
  imageUrl: z.string().trim().max(300).optional(),
  imageAlt: z.string().trim().max(250).optional(),
  references: z.array(scientificReferenceSchema).max(15).optional().default([]),
  published: z.boolean().optional().default(true),
});

export const healthArticleUpdateSchema = healthArticleCreateSchema.partial();

export const dailyTipCreateSchema = z.object({
  title: z.string().trim().min(4, 'Judul tips minimal 4 karakter.').max(160),
  description: z.string().trim().min(8, 'Deskripsi tips minimal 8 karakter.').max(500),
  category: z.enum(TIP_CATEGORIES).default('Pola Makan'),
  source: z.string().trim().min(2, 'Sumber rujukan tips wajib diisi.').max(200),
  active: z.boolean().optional().default(true),
});

export const dailyTipUpdateSchema = dailyTipCreateSchema.partial();

export const referenceBookUploadSchema = z.object({
  title: z.string().trim().min(2, 'Judul buku acuan minimal 2 karakter.').max(200),
  authorOrPublisher: z.string().trim().min(2, 'Penulis atau penerbit buku wajib diisi.').max(200),
  year: z.number().int().min(1980).max(2035).optional().default(new Date().getFullYear()),
  category: z.string().trim().min(2).max(100).optional().default('Buku Acuan Klinis'),
  description: z.string().trim().max(2000).optional().default(''),
  fileName: z
    .string()
    .trim()
    .min(3, 'Nama berkas tidak valid.')
    .max(255)
    .refine(
      (name) => /\.(pdf|txt|md)$/i.test(name),
      'Format berkas yang didukung hanya PDF (.pdf), Teks (.txt), atau Markdown (.md).'
    ),
  mimeType: z.string().trim().max(120).optional().default('application/pdf'),
  base64Data: z
    .string()
    .min(4, 'Isi berkas buku tidak boleh kosong.')
    .max(21_000_000, 'Ukuran berkas melebihi batas maksimum 15 MB.'),
  activeForAi: z.boolean().optional().default(true),
  showAsReference: z.boolean().optional().default(true),
  syncToModules: z.boolean().optional().default(true),
});

export const referenceBookUpdateSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  authorOrPublisher: z.string().trim().min(2).max(200).optional(),
  year: z.number().int().min(1980).max(2035).optional(),
  category: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(2000).optional(),
  activeForAi: z.boolean().optional(),
  showAsReference: z.boolean().optional(),
  usedAsModuleBasis: z.boolean().optional(),
  validationStatus: z.enum(['pending_review', 'validated']).optional(),
  reviewedBy: z.string().trim().max(150).optional(),
});

export const bpLogCreateSchema = z.object({
  systolic: z.number().int().min(50, 'Sistolik tidak valid.').max(300, 'Sistolik maksimal 300 mmHg.'),
  diastolic: z.number().int().min(30, 'Diastolik tidak valid.').max(200, 'Diastolik maksimal 200 mmHg.'),
  pulse: z.number().int().min(25).max(220).nullable().optional().default(null),
  period: z.enum(['Pagi', 'Siang', 'Malam']).optional().default('Pagi'),
  notes: z.string().trim().max(280).optional().default(''),
});

function normalizeTimeOfDayValue(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return trimmed;
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

export const ALARM_SOUND_IDS = [
  'chime-soft',
  'ring-bell',
  'bird-song',
  'bell-classic',
  'melody-morning',
  'temple-gong',
  'music-box',
  'digital-beep',
  'marimba-warm',
  'piano-calm',
  'pulse-gentle',
] as const;

export const medicationScheduleCreateSchema = z.object({
  drugName: z.string().trim().min(2, 'Nama obat minimal 2 huruf wajib diisi.').max(120),
  doseLabel: z.string().trim().min(1, 'Dosis/kekuatan wajib diisi.').max(80),
  timeOfDay: z.preprocess(
    normalizeTimeOfDayValue,
    z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Format jam harus HH:MM (misalnya 07:00).')
  ),
  mealRule: z.string().trim().max(120).optional().default('Jam konsisten setiap hari'),
  soundId: z.enum(ALARM_SOUND_IDS).optional().default('chime-soft'),
  enabled: z.boolean().optional().default(true),
});

export const medicationScheduleUpdateSchema = z.object({
  drugName: z.string().trim().min(2).max(120).optional(),
  doseLabel: z.string().trim().min(1).max(80).optional(),
  timeOfDay: z.preprocess(
    normalizeTimeOfDayValue,
    z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Format jam harus HH:MM.')
  ).optional(),
  mealRule: z.string().trim().max(120).optional(),
  soundId: z.enum(ALARM_SOUND_IDS).optional(),
  enabled: z.boolean().optional(),
  markTakenToday: z.boolean().optional(),
});

export const quizSubmitSchema = z.object({
  answers: z.array(z.number().int().min(0).max(10)).min(1).max(10),
});

function sanitizeWhatsappDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export const researchSettingsUpdateSchema = z.object({
  studyTitle: z.string().trim().min(5, 'Judul penelitian minimal 5 karakter.').max(200).optional(),
  researcherName: z.string().trim().min(2, 'Nama peneliti wajib diisi.').max(140).optional(),
  institutionName: z.string().trim().min(2, 'Nama institusi wajib diisi.').max(180).optional(),
  ethicsApprovalNumber: z.string().trim().max(140).optional(),
  contactWhatsapp: z
    .string()
    .trim()
    .max(30)
    .transform((v) => sanitizeWhatsappDigits(v))
    .refine(
      (v) => v === '' || (v.length >= 9 && v.length <= 16),
      'Nomor WhatsApp harus berisi 9–16 digit angka (contoh: 081234567890 atau 6281234567890).'
    )
    .optional(),
});

export const guestTrackerSyncSchema = z.object({
  bpLogs: z
    .array(
      bpLogCreateSchema.extend({
        createdAt: z.string().max(64).optional(),
      })
    )
    .max(100)
    .optional()
    .default([]),
  schedules: z.array(medicationScheduleCreateSchema).max(30).optional().default([]),
});

