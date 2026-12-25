import { hashPassword } from '../auth.ts';
import type {
  AdminAccountRecord,
  BloodPressureLog,
  DirectChatMessage,
  EducationModule,
  EducationVideo,
  MedicationSchedule,
  QuestionnaireInstrument,
  QuestionnaireItem,
  QuestionnaireSubmission,
  Respondent,
  VideoViewLog,
} from '../../src/types.ts';
import { MODULE_QUIZZES } from './clinicalAdditions.ts';

export const DEMO_ADMIN_NAME = 'Tim Pengembang TensiCare';

export interface AdminTeamMember {
  email: string;
  name: string;
  roleTitle: string;
}

export const TENSICARE_ADMIN_TEAM: AdminTeamMember[] = [
  {
    email: 'bulepotan47@gmail.com',
    name: 'Syahrul Ramdhani',
    roleTitle: 'Admin · Tim Pengembang TensiCare',
  },
  {
    email: 'andikka2005@gmail.com',
    name: 'Andika Bella P.P.',
    roleTitle: 'Admin · Tim Pengembang TensiCare',
  },
  {
    email: 'snowypalter@gmail.com',
    name: 'Nur Abdullah Kholiq',
    roleTitle: 'Admin · Tim Pengembang TensiCare',
  },
  {
    email: 'nopaldhoclo@gmail.com',
    name: 'Nur Abdullah Kholiq',
    roleTitle: 'Admin · Tim Pengembang TensiCare',
  },
];

export function findAdminTeamMember(identifier: string): AdminTeamMember | undefined {
  const norm = identifier.trim().toLowerCase();
  if (!norm) return undefined;
  return TENSICARE_ADMIN_TEAM.find((m) => m.email.toLowerCase() === norm);
}

export function createSeedAdminAccount(): AdminAccountRecord {
  const { salt, hash } = hashPassword('TRIOKANDATENSICARE');
  return {
    email: 'admin@tensicare.id',
    name: DEMO_ADMIN_NAME,
    roleTitle: 'Admin · Andika, Nur Abdullah & Syahrul',
    salt,
    hash,
    tokenVersion: 1,
    updatedAt: new Date().toISOString(),
  };
}

export const EXTRA_EDUCATION_MODULES: EducationModule[] = [
  {
    id: 'edu-7',
    order: 7,
    title: 'Cara Minum Obat Antihipertensi & Jadwal Harian',
    subtitle:
      'Menentukan waktu minum paling aman (pagi, siang, malam) dan aturan bila dosis terlewat',
    summary:
      'Setiap golongan obat antihipertensi memiliki waktu konsumsi ideal dan aturan aman saat satu jadwal terlewat agar tekanan darah tetap stabil tanpa efek samping berlebih.',
    content: [
      'Menjaga jarak antar dosis pada jam yang relatif sama setiap hari membantu kadar obat tetap stabil dalam pembuluh darah sepanjang 24 jam. Kaitkan jadwal minum obat dengan rutinitas harian seperti sesudah sarapan atau sebelum tidur, serta manfaatkan fitur alarm di Pantau Obat TensiCare.',
      'Waktu minum bergantung pada jenis obat: Diuretik (seperti Hydrochlorothiazide) dianjurkan diminum pagi hari agar buang air kecil tidak mengganggu tidur malam; Captopril idealnya diminum 1 jam sebelum makan agar penyerapannya optimal; sedangkan tablet lepas lambat (Nifedipine OROS) wajib ditelan utuh tanpa dibelah atau digerus.',
      'Jika Anda lupa minum 1 dosis dan jadwal berikutnya masih jauh (> 6–8 jam), segera minum 1 dosis tersebut. Namun bila sudah dekat dengan jadwal berikutnya, lewati dosis yang terlewat dan JANGAN PERNAH menggandakan 2 dosis sekaligus karena dapat menurunkan tekanan darah terlalu drastis.',
    ],
    keyTakeaways: [
      'Minum obat di jam yang sama setiap hari dan gunakan alarm pengingat agar tidak terlewat.',
      'Diuretik lebih nyaman diminum pagi hari; Captopril diminum saat perut kosong (1 jam sebelum makan).',
      'Bila lupa minum dan sudah dekat jadwal berikutnya, lewati dosis terlupa—jangan pernah menggandakan dosis.',
    ],
    quizQuestions: MODULE_QUIZZES['edu-7'],
    imageUrl: '/src/assets/images/patient_middle_aged_couple_1796460489193.jpg',
    imageAlt: 'Ilustrasi jadwal minum obat harian pasien hipertensi',
    references: [
      {
        id: 'ref-bpom-edu7',
        title: 'Pusat Informasi Obat Nasional (PIO Nas) — Aturan Pakai Obat Kardiovaskular',
        institutionOrAuthor: 'Badan Pengawas Obat dan Makanan RI (BPOM RI)',
        year: 2023,
        urlOrDoi: 'https://pionas.pom.go.id',
        reviewedAt: '2026-01-15T08:00:00.000Z',
        validationStatus: 'validated',
        reviewerName: 'Tim Farmasi Klinis TensiCare',
      },
    ],
    validated: true,
    validationStatus: 'validated',
    validatedBy: 'Tim Farmasi Klinis TensiCare',
    validatedAt: '2026-01-15T08:00:00.000Z',
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
  {
    id: 'edu-8',
    order: 8,
    title: 'Efek Samping Obat & Kapan ke Fasilitas Kesehatan',
    subtitle:
      'Membedakan keluhan adaptasi ringan dengan reaksi serius yang memerlukan pertolongan segera',
    summary:
      'Mengenal efek samping umum obat tekanan darah dan tanda bahaya medis membantu pasien tetap patuh menjalani terapi dengan aman bersama keluarga.',
    content: [
      'Sebagian pasien dapat merasakan keluhan adaptasi ringan di awal pengobatan—misalnya batuk kering akibat golongan ACE Inhibitor (Captopril, Lisinopril), bengkak ringan di pergelangan kaki akibat CCB (Amlodipine), atau sering buang air kecil akibat Diuretik. Jangan menghentikan obat sendiri; catat keluhan dan diskusikan dengan dokter atau apoteker.',
      'Perhatikan reaksi serius yang membutuhkan pertolongan darurat segera di IGD atau hubungi 119: pembengkakan mendadak pada bibir, lidah, wajah, atau tenggorokan (angioedema), sesak napas berat, nyeri dada menekan, pusing hampir pingsan, atau denyut nadi turun sangat lambat (< 50 kali/menit) pada pemakai Beta Blocker.',
      'Libatkan anggota keluarga untuk mencatat waktu munculnya keluhan serta daftar lengkap obat/jamu yang diminum agar dokter dan apoteker dapat menilai penyesuaian terapi yang paling aman saat kontrol rutin.',
    ],
    keyTakeaways: [
      'Jangan menghentikan obat sepihak akibat efek samping ringan; konsultasikan dengan dokter untuk penyesuaian aman.',
      'Bengkak mendadak di bibir/lidah atau sesak napas adalah tanda darurat yang wajib segera dibawa ke IGD.',
      'Pastikan dokter dan apoteker mengetahui riwayat asma atau rencana kehamilan sebelum memilih golongan obat.',
    ],
    quizQuestions: MODULE_QUIZZES['edu-8'],
    imageUrl: '/src/assets/images/education_blood_vessel_1796460488260.jpg',
    imageAlt: 'Ilustrasi pemantauan keamanan terapi pembuluh darah',
    references: [
      {
        id: 'ref-perhi-edu8',
        title: 'Konsensus Penatalaksanaan Hipertensi — Pemantauan Keamanan Terapi',
        institutionOrAuthor: 'Perhimpunan Dokter Hipertensi Indonesia (PERHI / InaSH)',
        year: 2021,
        urlOrDoi: 'https://www.inash.or.id',
        reviewedAt: '2026-01-15T08:00:00.000Z',
        validationStatus: 'validated',
        reviewerName: 'Tim Farmasi Klinis TensiCare',
      },
    ],
    validated: true,
    validationStatus: 'validated',
    validatedBy: 'Tim Farmasi Klinis TensiCare',
    validatedAt: '2026-01-15T08:00:00.000Z',
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
];

export function createExtraDemoRespondents(): Respondent[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'resp-7',
      code: 'R-007',
      label: 'Peserta 07 (Kelompok Aplikasi)',
      fullName: 'Slamet Riyadi (Dummy)',
      age: 58,
      ageGroup: 'Paruh Baya',
      gender: 'Laki-laki',
      educationLevel: 'SMA/SMK',
      treatmentDuration: '3 tahun',
      lastSystolic: 142,
      lastDiastolic: 88,
      comorbidStatus: 'dengan_komorbid',
      comorbidities: ['Dislipidemia'],
      researchGroup: 'Aplikasi',
      assignedMedications: [
        {
          id: 'am-resp-7-1',
          medicationId: 'med-1',
          drugName: 'Amlodipine',
          category: 'CCB',
          dose: '5 mg',
          schedule: '1x1 pagi (07:00)',
          active: true,
        },
      ],
      isDummy: true,
      status: 'active',
      consented: true,
      consentedAt: '2026-08-12T08:00:00.000Z',
      lastActiveAt: now,
      pretestScore: 55,
      posttestScore: 85,
      scoreNotes: 'Aktif menggunakan alarm obat pagi dan mencatat HBPM.',
      completedModules: ['edu-1', 'edu-2', 'edu-3'],
      tokenVersion: 1,
      createdAt: '2026-08-12T08:00:00.000Z',
    },
    {
      id: 'resp-8',
      code: 'R-008',
      label: 'Peserta 08 (Kelompok Leaflet)',
      fullName: 'Aminah Lestari (Dummy)',
      age: 63,
      ageGroup: 'Lansia',
      gender: 'Perempuan',
      educationLevel: 'SMP',
      treatmentDuration: '5 tahun',
      lastSystolic: 156,
      lastDiastolic: 94,
      comorbidStatus: 'dengan_komorbid',
      comorbidities: ['Diabetes Melitus'],
      researchGroup: 'Leaflet',
      assignedMedications: [
        {
          id: 'am-resp-8-1',
          medicationId: 'med-1',
          drugName: 'Amlodipine',
          category: 'CCB',
          dose: '5 mg',
          schedule: '1x1 pagi (07:00)',
          active: true,
        },
      ],
      isDummy: true,
      status: 'active',
      consented: true,
      consentedAt: '2026-08-12T08:00:00.000Z',
      lastActiveAt: now,
      pretestScore: 45,
      posttestScore: 65,
      scoreNotes: 'Perlu pendampingan keluarga untuk jadwal obat malam.',
      completedModules: ['edu-1'],
      tokenVersion: 1,
      createdAt: '2026-08-12T08:00:00.000Z',
    },
    {
      id: 'resp-9',
      code: 'R-009',
      label: 'Peserta 09 (Kelompok Aplikasi)',
      fullName: 'Rudi Hartono (Dummy)',
      age: 49,
      ageGroup: 'Paruh Baya',
      gender: 'Laki-laki',
      educationLevel: 'S1',
      treatmentDuration: '2 tahun',
      lastSystolic: 132,
      lastDiastolic: 82,
      comorbidStatus: 'tanpa_komorbid',
      comorbidities: [],
      researchGroup: 'Aplikasi',
      assignedMedications: [
        {
          id: 'am-resp-9-1',
          medicationId: 'med-1',
          drugName: 'Amlodipine',
          category: 'CCB',
          dose: '5 mg',
          schedule: '1x1 pagi (07:00)',
          active: true,
        },
      ],
      isDummy: true,
      status: 'active',
      consented: true,
      consentedAt: '2026-09-12T08:00:00.000Z',
      lastActiveAt: now,
      pretestScore: 65,
      posttestScore: 95,
      scoreNotes: 'Kepatuhan tinggi setelah mengaktifkan pengingat jadwal.',
      completedModules: ['edu-1', 'edu-2', 'edu-3', 'edu-4'],
      tokenVersion: 1,
      createdAt: '2026-09-12T08:00:00.000Z',
    },
    {
      id: 'resp-10',
      code: 'R-010',
      label: 'Peserta 10 (Kelompok Leaflet)',
      fullName: 'Sri Wahyuni (Dummy)',
      age: 66,
      ageGroup: 'Lansia',
      gender: 'Perempuan',
      educationLevel: 'SD',
      treatmentDuration: '6 tahun',
      lastSystolic: 162,
      lastDiastolic: 98,
      comorbidStatus: 'dengan_komorbid',
      comorbidities: ['Osteoartritis'],
      researchGroup: 'Leaflet',
      assignedMedications: [
        {
          id: 'am-resp-10-1',
          medicationId: 'med-1',
          drugName: 'Amlodipine',
          category: 'CCB',
          dose: '5 mg',
          schedule: '1x1 pagi (07:00)',
          active: true,
        },
      ],
      isDummy: true,
      status: 'active',
      consented: true,
      consentedAt: '2026-09-12T08:00:00.000Z',
      lastActiveAt: now,
      pretestScore: 40,
      posttestScore: 60,
      scoreNotes: 'Diberi edukasi tambahan menghindari obat nyeri OAINS bebas.',
      completedModules: ['edu-1', 'edu-6'],
      tokenVersion: 1,
      createdAt: '2026-09-12T08:00:00.000Z',
    },
    {
      id: 'resp-11',
      code: 'R-011',
      label: 'Peserta 11 (Kelompok Aplikasi)',
      fullName: 'Agus Setiawan (Dummy)',
      age: 52,
      ageGroup: 'Paruh Baya',
      gender: 'Laki-laki',
      educationLevel: 'D3',
      treatmentDuration: '1 tahun 4 bulan',
      lastSystolic: 134,
      lastDiastolic: 84,
      comorbidStatus: 'tanpa_komorbid',
      comorbidities: [],
      researchGroup: 'Aplikasi',
      assignedMedications: [
        {
          id: 'am-resp-11-1',
          medicationId: 'med-1',
          drugName: 'Amlodipine',
          category: 'CCB',
          dose: '5 mg',
          schedule: '1x1 pagi (07:00)',
          active: true,
        },
      ],
      isDummy: true,
      status: 'active',
      consented: true,
      consentedAt: '2026-09-12T08:00:00.000Z',
      lastActiveAt: now,
      pretestScore: 60,
      posttestScore: 90,
      scoreNotes: 'Memahami aturan cara ukur tensi di rumah.',
      completedModules: ['edu-1', 'edu-4', 'edu-5'],
      tokenVersion: 1,
      createdAt: '2026-09-12T08:00:00.000Z',
    },
    {
      id: 'resp-12',
      code: 'R-012',
      label: 'Peserta 12 (Kelompok Aplikasi)',
      fullName: 'Kartini Suryani (Dummy)',
      age: 61,
      ageGroup: 'Lansia',
      gender: 'Perempuan',
      educationLevel: 'SMA/SMK',
      treatmentDuration: '3 tahun 6 bulan',
      lastSystolic: 146,
      lastDiastolic: 90,
      comorbidStatus: 'dengan_komorbid',
      comorbidities: ['Diabetes Melitus'],
      researchGroup: 'Aplikasi',
      assignedMedications: [
        {
          id: 'am-resp-12-1',
          medicationId: 'med-1',
          drugName: 'Amlodipine',
          category: 'CCB',
          dose: '5 mg',
          schedule: '1x1 pagi (07:00)',
          active: true,
        },
      ],
      isDummy: true,
      status: 'active',
      consented: true,
      consentedAt: '2026-10-12T08:00:00.000Z',
      lastActiveAt: now,
      pretestScore: 50,
      posttestScore: 80,
      scoreNotes: 'Sering membaca ulang panduan lupa dosis obat.',
      completedModules: ['edu-1', 'edu-7'],
      tokenVersion: 1,
      createdAt: '2026-10-12T08:00:00.000Z',
    },
  ];
}

const CLINICAL_DEMO_PROFILES: Record<string, Partial<Respondent>> = {
  'R-001': {
    fullName: 'Hendra Kusuma (Dummy)',
    age: 54,
    educationLevel: 'SMA/SMK',
    treatmentDuration: '1 tahun 6 bulan',
    lastSystolic: 148,
    lastDiastolic: 92,
    comorbidStatus: 'tanpa_komorbid',
    comorbidities: [],
    researchGroup: 'Leaflet',
    isDummy: true,
    assignedMedications: [
      {
        id: 'am-r1-1',
        medicationId: 'med-1',
        drugName: 'Amlodipine',
        category: 'CCB',
        dose: '5 mg',
        schedule: '1x1 pagi sesudah makan (07:00)',
        active: true,
      },
    ],
  },
  'R-002': {
    fullName: 'Dewi Anggraini (Dummy)',
    age: 44,
    educationLevel: 'S1',
    treatmentDuration: '10 bulan',
    lastSystolic: 136,
    lastDiastolic: 84,
    comorbidStatus: 'dengan_komorbid',
    comorbidities: ['ISK'],
    researchGroup: 'Aplikasi',
    isDummy: true,
    assignedMedications: [
      {
        id: 'am-r2-1',
        medicationId: 'med-7',
        drugName: 'Bisoprolol',
        category: 'Beta Blocker',
        dose: '2.5 mg',
        schedule: '1x1 pagi (07:30)',
        active: true,
      },
    ],
  },
  'R-003': {
    fullName: 'Budi Santoso (Dummy)',
    email: 'budi@pasien.id',
    phone: '0812-0000-0103',
    age: 62,
    educationLevel: 'SMA/SMK',
    treatmentDuration: '4 tahun',
    lastSystolic: 138,
    lastDiastolic: 86,
    comorbidStatus: 'dengan_komorbid',
    comorbidities: ['Diabetes Melitus'],
    researchGroup: 'Aplikasi',
    isDummy: true,
    assignedMedications: [
      {
        id: 'am-r3-1',
        medicationId: 'med-1',
        drugName: 'Amlodipine',
        category: 'CCB',
        dose: '10 mg',
        schedule: '1x1 pagi sesudah sarapan (07:00)',
        active: true,
      },
      {
        id: 'am-r3-2',
        medicationId: 'med-4',
        drugName: 'Candesartan',
        category: 'ARB',
        dose: '8 mg',
        schedule: '1x1 malam sebelum tidur (21:00)',
        active: true,
      },
    ],
  },
  'R-004': {
    fullName: 'Siti Aminah (Dummy)',
    email: 'siti@pasien.id',
    phone: '0812-0000-0104',
    age: 65,
    educationLevel: 'SMP',
    treatmentDuration: '5 tahun',
    lastSystolic: 144,
    lastDiastolic: 88,
    comorbidStatus: 'dengan_komorbid',
    comorbidities: ['Penyakit Ginjal Ringan'],
    researchGroup: 'Aplikasi',
    isDummy: true,
    assignedMedications: [
      {
        id: 'am-r4-1',
        medicationId: 'med-3',
        drugName: 'Lisinopril',
        category: 'ACE Inhibitor',
        dose: '10 mg',
        schedule: '1x1 pagi (07:00)',
        active: true,
      },
    ],
  },
  'R-005': {
    fullName: 'Ratna Sari (Dummy)',
    age: 51,
    educationLevel: 'D3',
    treatmentDuration: '2 tahun',
    lastSystolic: 128,
    lastDiastolic: 80,
    comorbidStatus: 'tanpa_komorbid',
    comorbidities: [],
    researchGroup: 'Aplikasi',
    isDummy: true,
    assignedMedications: [
      {
        id: 'am-r5-1',
        medicationId: 'med-6',
        drugName: 'Hydrochlorothiazide',
        category: 'Diuretik',
        dose: '12.5 mg',
        schedule: '1x1 pagi (07:00)',
        active: true,
      },
    ],
  },
  'R-006': {
    fullName: 'Bagus Pratama (Dummy)',
    age: 41,
    educationLevel: 'S1',
    treatmentDuration: '6 bulan',
    lastSystolic: 138,
    lastDiastolic: 86,
    comorbidStatus: 'tanpa_komorbid',
    comorbidities: [],
    researchGroup: 'Leaflet',
    isDummy: true,
    assignedMedications: [
      {
        id: 'am-r6-1',
        medicationId: 'med-2',
        drugName: 'Captopril',
        category: 'ACE Inhibitor',
        dose: '25 mg',
        schedule: '2x1 sebelum makan',
        active: true,
      },
    ],
  },
};

export function enrichRespondentWithClinicalDemoData(r: Respondent): boolean {
  const profile = CLINICAL_DEMO_PROFILES[r.code.toUpperCase()];
  if (!profile) return false;

  let mutated = false;
  if (!r.fullName && profile.fullName) {
    r.fullName = profile.fullName;
    mutated = true;
  }
  if (!r.email && profile.email) {
    r.email = profile.email;
    mutated = true;
  }
  if (!r.phone && profile.phone) {
    r.phone = profile.phone;
    mutated = true;
  }
  if ((r.age === undefined || r.age === null) && typeof profile.age === 'number') {
    r.age = profile.age;
    mutated = true;
  }
  if (!r.educationLevel && profile.educationLevel) {
    r.educationLevel = profile.educationLevel;
    mutated = true;
  }
  if (!r.treatmentDuration && profile.treatmentDuration) {
    r.treatmentDuration = profile.treatmentDuration;
    mutated = true;
  }
  if ((r.lastSystolic === undefined || r.lastSystolic === null) && profile.lastSystolic) {
    r.lastSystolic = profile.lastSystolic;
    mutated = true;
  }
  if ((r.lastDiastolic === undefined || r.lastDiastolic === null) && profile.lastDiastolic) {
    r.lastDiastolic = profile.lastDiastolic;
    mutated = true;
  }
  if (!r.comorbidStatus && profile.comorbidStatus) {
    r.comorbidStatus = profile.comorbidStatus;
    mutated = true;
  }
  if (!Array.isArray(r.comorbidities) && profile.comorbidities) {
    r.comorbidities = profile.comorbidities;
    mutated = true;
  }
  if (!r.researchGroup && profile.researchGroup) {
    r.researchGroup = profile.researchGroup;
    mutated = true;
  }
  if (r.isDummy === undefined && profile.isDummy !== undefined) {
    r.isDummy = profile.isDummy;
    mutated = true;
  }
  if ((!Array.isArray(r.assignedMedications) || r.assignedMedications.length === 0) && profile.assignedMedications) {
    r.assignedMedications = profile.assignedMedications.map((m) => ({ ...m }));
    mutated = true;
  }
  if ((r.code === 'R-003' || r.code === 'R-004') && !r.passwordHash) {
    const { salt, hash } = hashPassword('PasienTensiCare2026!');
    r.passwordSalt = salt;
    r.passwordHash = hash;
    mutated = true;
  }

  return mutated;
}

export function createSeedQuestionnaireItems(): QuestionnaireItem[] {
  return [
    {
      id: 'mmas-1',
      instrument: 'mmas8',
      order: 1,
      question: 'Apakah Anda terkadang lupa meminum obat tekanan darah Anda?',
      type: 'yesno',
      options: ['Ya', 'Tidak'],
      correctIndex: 1,
      isExample: true,
    },
    {
      id: 'mmas-2',
      instrument: 'mmas8',
      order: 2,
      question: 'Dalam 2 minggu terakhir, adakah hari ketika Anda tidak meminum obat hipertensi?',
      type: 'yesno',
      options: ['Ya', 'Tidak'],
      correctIndex: 1,
      isExample: true,
    },
    {
      id: 'mmas-3',
      instrument: 'mmas8',
      order: 3,
      question:
        'Pernahkah Anda mengurangi atau menghentikan obat tanpa memberi tahu dokter karena merasa kondisi lebih buruk?',
      type: 'yesno',
      options: ['Ya', 'Tidak'],
      correctIndex: 1,
      isExample: true,
    },
    {
      id: 'mmas-4',
      instrument: 'mmas8',
      order: 4,
      question:
        'Saat bepergian atau meninggalkan rumah, apakah Anda terkadang lupa membawa obat?',
      type: 'yesno',
      options: ['Ya', 'Tidak'],
      correctIndex: 1,
      isExample: true,
    },
    {
      id: 'mmas-5',
      instrument: 'mmas8',
      order: 5,
      question: 'Apakah Anda meminum obat tekanan darah Anda kemarin?',
      type: 'yesno',
      options: ['Ya', 'Tidak'],
      correctIndex: 0,
      isExample: true,
    },
    {
      id: 'mmas-6',
      instrument: 'mmas8',
      order: 6,
      question:
        'Ketika merasa tekanan darah Anda sudah terkendali, apakah Anda terkadang berhenti minum obat?',
      type: 'yesno',
      options: ['Ya', 'Tidak'],
      correctIndex: 1,
      isExample: true,
    },
    {
      id: 'mmas-7',
      instrument: 'mmas8',
      order: 7,
      question:
        'Apakah Anda merasa terganggu atau terbebani untuk mengikuti jadwal minum obat setiap hari?',
      type: 'yesno',
      options: ['Ya', 'Tidak'],
      correctIndex: 1,
      isExample: true,
    },
    {
      id: 'mmas-8',
      instrument: 'mmas8',
      order: 8,
      question:
        'Seberapa sering Anda kesulitan mengingat untuk meminum seluruh obat hipertensi Anda?',
      type: 'choice',
      options: [
        'Tidak pernah / sangat jarang',
        'Sekali-sekali',
        'Terkadang',
        'Biasanya',
        'Selalu',
      ],
      correctIndex: 0,
      optionWeights: [1, 0.75, 0.5, 0.25, 0],
      isExample: true,
    },
    {
      id: 'hkls-1',
      instrument: 'hkls',
      order: 1,
      question: 'Tekanan darah tinggi (hipertensi) selalu menimbulkan keluhan pusing atau sakit kepala.',
      type: 'choice',
      options: ['Benar', 'Salah', 'Tidak tahu'],
      correctIndex: 1,
      isExample: true,
    },
    {
      id: 'hkls-2',
      instrument: 'hkls',
      order: 2,
      question: 'Tekanan darah >= 140/90 mmHg pada pengukuran berulang termasuk kategori hipertensi.',
      type: 'choice',
      options: ['Benar', 'Salah', 'Tidak tahu'],
      correctIndex: 0,
      isExample: true,
    },
    {
      id: 'hkls-3',
      instrument: 'hkls',
      order: 3,
      question:
        'Penderita hipertensi harus mengonsumsi obat secara teratur seumur hidup sesuai anjuran dokter.',
      type: 'choice',
      options: ['Benar', 'Salah', 'Tidak tahu'],
      correctIndex: 0,
      isExample: true,
    },
    {
      id: 'hkls-4',
      instrument: 'hkls',
      order: 4,
      question:
        'Jika tekanan darah sudah normal kembali, obat antihipertensi boleh langsung dihentikan sendiri.',
      type: 'choice',
      options: ['Benar', 'Salah', 'Tidak tahu'],
      correctIndex: 1,
      isExample: true,
    },
    {
      id: 'hkls-5',
      instrument: 'hkls',
      order: 5,
      question:
        'Konsumsi garam dapur maksimal yang dianjurkan adalah 1 sendok teh (5 gram) per hari.',
      type: 'choice',
      options: ['Benar', 'Salah', 'Tidak tahu'],
      correctIndex: 0,
      isExample: true,
    },
    {
      id: 'hkls-6',
      instrument: 'hkls',
      order: 6,
      question: 'Kebiasaan merokok tidak berpengaruh terhadap tekanan darah maupun jantung.',
      type: 'choice',
      options: ['Benar', 'Salah', 'Tidak tahu'],
      correctIndex: 1,
      isExample: true,
    },
    {
      id: 'hkls-7',
      instrument: 'hkls',
      order: 7,
      question: 'Tekanan darah tinggi yang tidak terkontrol dapat merusak otak (stroke) dan ginjal.',
      type: 'choice',
      options: ['Benar', 'Salah', 'Tidak tahu'],
      correctIndex: 0,
      isExample: true,
    },
    {
      id: 'hkls-8',
      instrument: 'hkls',
      order: 8,
      question:
        'Olahraga aerobik ringan seperti jalan kaki 30 menit sehari membantu mengontrol tekanan darah.',
      type: 'choice',
      options: ['Benar', 'Salah', 'Tidak tahu'],
      correctIndex: 0,
      isExample: true,
    },
    {
      id: 'hkls-9',
      instrument: 'hkls',
      order: 9,
      question:
        'Makanan kaleng, mi instan, dan ikan asin mengandung natrium tinggi yang dapat menaikkan tensi.',
      type: 'choice',
      options: ['Benar', 'Salah', 'Tidak tahu'],
      correctIndex: 0,
      isExample: true,
    },
    {
      id: 'hkls-10',
      instrument: 'hkls',
      order: 10,
      question:
        'Penderita hipertensi aman mengonsumsi obat pegal linu / antinyeri bebas tanpa tanya apoteker.',
      type: 'choice',
      options: ['Benar', 'Salah', 'Tidak tahu'],
      correctIndex: 1,
      isExample: true,
    },
    {
      id: 'hkls-11',
      instrument: 'hkls',
      order: 11,
      question:
        'Mengukur tensi sebaiknya dilakukan setelah duduk tenang 5 menit dengan lengan sejajar jantung.',
      type: 'choice',
      options: ['Benar', 'Salah', 'Tidak tahu'],
      correctIndex: 0,
      isExample: true,
    },
    {
      id: 'hkls-12',
      instrument: 'hkls',
      order: 12,
      question:
        'Bila lupa minum satu jadwal obat dan sudah dekat jadwal berikut, dosis boleh digandakan.',
      type: 'choice',
      options: ['Benar', 'Salah', 'Tidak tahu'],
      correctIndex: 1,
      isExample: true,
    },
  ];
}

export function classifyMmas8Score(score: number): string {
  if (score >= 8) return 'Kepatuhan Tinggi';
  if (score >= 6) return 'Kepatuhan Sedang';
  return 'Kepatuhan Rendah';
}

export function classifyHklsScore(score: number, maxScore = 12): string {
  const pct = maxScore > 0 && score <= maxScore ? (score / maxScore) * 100 : score;
  if (pct >= 80) return 'Pengetahuan Baik';
  if (pct >= 60) return 'Pengetahuan Cukup';
  return 'Pengetahuan Kurang';
}

export function computeQuestionnaireScore(
  items: QuestionnaireItem[],
  instrument: QuestionnaireInstrument,
  answers: Record<string, number>
): { score: number; maxScore: number; category: string } {
  const filtered = items.filter((item) => item.instrument === instrument);
  let total = 0;

  for (const item of filtered) {
    const selected = answers[item.id];
    if (typeof selected !== 'number' || !Number.isFinite(selected)) continue;
    if (Array.isArray(item.optionWeights) && item.optionWeights.length > 0) {
      total += item.optionWeights[selected] ?? 0;
    } else if (selected === item.correctIndex) {
      total += 1;
    }
  }

  const maxScore = filtered.length;
  const roundedScore = Math.round(total * 100) / 100;
  const category =
    instrument === 'mmas8'
      ? classifyMmas8Score(roundedScore)
      : classifyHklsScore(roundedScore, maxScore);

  return {
    score: roundedScore,
    maxScore,
    category,
  };
}

export function createSeedSubmissions(respondents: Respondent[]): QuestionnaireSubmission[] {
  const findId = (code: string) => respondents.find((r) => r.code === code)?.id || code;
  const entries: Array<{
    code: string;
    mmasPre: number;
    mmasPost: number;
    hklsPre: number;
    hklsPost: number;
    hklsPostMax?: number;
  }> = [
    { code: 'R-003', mmasPre: 4.5, mmasPost: 7.5, hklsPre: 55, hklsPost: 85 },
    { code: 'R-004', mmasPre: 4.25, mmasPost: 7, hklsPre: 50, hklsPost: 80 },
    { code: 'R-005', mmasPre: 6, mmasPost: 8, hklsPre: 70, hklsPost: 90 },
    { code: 'R-006', mmasPre: 5, mmasPost: 6.25, hklsPre: 60, hklsPost: 10 },
  ];

  const out: QuestionnaireSubmission[] = [];
  for (const e of entries) {
    const respId = findId(e.code);
    out.push(
      {
        id: `sub-seed-mmas-pre-${e.code}`,
        respondentId: respId,
        respondentCode: e.code,
        instrument: 'mmas8',
        phase: 'pretest',
        answers: {},
        score: e.mmasPre,
        maxScore: 8,
        category: classifyMmas8Score(e.mmasPre),
        submittedAt: '2026-09-10T09:30:00.000Z',
        isDummy: true,
      },
      {
        id: `sub-seed-mmas-post-${e.code}`,
        respondentId: respId,
        respondentCode: e.code,
        instrument: 'mmas8',
        phase: 'posttest',
        answers: {},
        score: e.mmasPost,
        maxScore: 8,
        category: classifyMmas8Score(e.mmasPost),
        submittedAt: '2026-12-05T09:30:00.000Z',
        isDummy: true,
      },
      {
        id: `sub-seed-hkls-pre-${e.code}`,
        respondentId: respId,
        respondentCode: e.code,
        instrument: 'hkls',
        phase: 'pretest',
        answers: {},
        score: e.hklsPre,
        maxScore: 12,
        category: classifyHklsScore(e.hklsPre, 12),
        submittedAt: '2026-09-11T09:30:00.000Z',
        isDummy: true,
      },
      {
        id: `sub-seed-hkls-post-${e.code}`,
        respondentId: respId,
        respondentCode: e.code,
        instrument: 'hkls',
        phase: 'posttest',
        answers: {},
        score: e.hklsPost,
        maxScore: 12,
        category: classifyHklsScore(e.hklsPost, 12),
        submittedAt: '2026-12-06T09:30:00.000Z',
        isDummy: true,
      }
    );
  }
  return out;
}

export function createExtraDemoSubmissions(respondents: Respondent[]): QuestionnaireSubmission[] {
  const findId = (code: string) => respondents.find((r) => r.code === code)?.id || code;
  const rows: Array<{
    code: string;
    mmasPre: number;
    mmasPost: number;
    hklsPre: number;
    hklsPost: number;
    preAt: string;
    postAt: string;
  }> = [
    {
      code: 'R-007',
      mmasPre: 4.75,
      mmasPost: 7.25,
      hklsPre: 7,
      hklsPost: 11,
      preAt: '2026-08-12T09:30:00.000Z',
      postAt: '2026-10-14T09:30:00.000Z',
    },
    {
      code: 'R-008',
      mmasPre: 3.5,
      mmasPost: 5.25,
      hklsPre: 5,
      hklsPost: 8,
      preAt: '2026-08-12T09:30:00.000Z',
      postAt: '2026-10-14T09:30:00.000Z',
    },
    {
      code: 'R-009',
      mmasPre: 5.5,
      mmasPost: 8,
      hklsPre: 8,
      hklsPost: 12,
      preAt: '2026-09-12T09:30:00.000Z',
      postAt: '2026-11-14T09:30:00.000Z',
    },
    {
      code: 'R-010',
      mmasPre: 3.25,
      mmasPost: 4.5,
      hklsPre: 4,
      hklsPost: 7,
      preAt: '2026-09-12T09:30:00.000Z',
      postAt: '2026-11-14T09:30:00.000Z',
    },
    {
      code: 'R-011',
      mmasPre: 5,
      mmasPost: 7.75,
      hklsPre: 7,
      hklsPost: 11,
      preAt: '2026-09-12T09:30:00.000Z',
      postAt: '2026-11-14T09:30:00.000Z',
    },
    {
      code: 'R-012',
      mmasPre: 4,
      mmasPost: 6.75,
      hklsPre: 6,
      hklsPost: 10,
      preAt: '2026-10-12T09:30:00.000Z',
      postAt: '2026-12-14T09:30:00.000Z',
    },
  ];

  const out: QuestionnaireSubmission[] = [];
  for (const row of rows) {
    const respId = findId(row.code);
    out.push(
      {
        id: `sub-extra-mmas-pre-${row.code}`,
        respondentId: respId,
        respondentCode: row.code,
        instrument: 'mmas8',
        phase: 'pretest',
        answers: {},
        score: row.mmasPre,
        maxScore: 8,
        category: classifyMmas8Score(row.mmasPre),
        submittedAt: row.preAt,
        isDummy: true,
      },
      {
        id: `sub-extra-mmas-post-${row.code}`,
        respondentId: respId,
        respondentCode: row.code,
        instrument: 'mmas8',
        phase: 'posttest',
        answers: {},
        score: row.mmasPost,
        maxScore: 8,
        category: classifyMmas8Score(row.mmasPost),
        submittedAt: row.postAt,
        isDummy: true,
      },
      {
        id: `sub-extra-hkls-pre-${row.code}`,
        respondentId: respId,
        respondentCode: row.code,
        instrument: 'hkls',
        phase: 'pretest',
        answers: {},
        score: row.hklsPre,
        maxScore: 12,
        category: classifyHklsScore(row.hklsPre, 12),
        submittedAt: row.preAt,
        isDummy: true,
      },
      {
        id: `sub-extra-hkls-post-${row.code}`,
        respondentId: respId,
        respondentCode: row.code,
        instrument: 'hkls',
        phase: 'posttest',
        answers: {},
        score: row.hklsPost,
        maxScore: 12,
        category: classifyHklsScore(row.hklsPost, 12),
        submittedAt: row.postAt,
        isDummy: true,
      }
    );
  }
  return out;
}

export function createSeedBpLogs(respondents: Respondent[]): BloodPressureLog[] {
  const findId = (code: string) => respondents.find((r) => r.code === code)?.id || code;
  const r3 = findId('R-003');
  const r4 = findId('R-004');
  const r8 = findId('R-008');
  return [
    {
      id: 'bp-seed-R-003-1',
      respondentId: r3,
      respondentCode: 'R-003',
      systolic: 146,
      diastolic: 92,
      pulse: 78,
      period: 'Pagi',
      notes: 'Catatan demo HBPM di rumah',
      classification: 'Hipertensi Derajat 1',
      isAlert: false,
      createdAt: '2026-12-18T07:15:00.000Z',
    },
    {
      id: 'bp-seed-R-003-2',
      respondentId: r3,
      respondentCode: 'R-003',
      systolic: 140,
      diastolic: 88,
      pulse: 76,
      period: 'Malam',
      notes: 'Catatan demo HBPM di rumah',
      classification: 'Hipertensi Derajat 1',
      isAlert: false,
      createdAt: '2026-12-20T20:15:00.000Z',
    },
    {
      id: 'bp-seed-R-003-3',
      respondentId: r3,
      respondentCode: 'R-003',
      systolic: 136,
      diastolic: 84,
      pulse: 74,
      period: 'Pagi',
      notes: 'Catatan demo HBPM di rumah',
      classification: 'Normal-Tinggi',
      isAlert: false,
      createdAt: '2026-12-22T07:15:00.000Z',
    },
    {
      id: 'bp-seed-R-003-4',
      respondentId: r3,
      respondentCode: 'R-003',
      systolic: 134,
      diastolic: 82,
      pulse: 72,
      period: 'Pagi',
      notes: 'Catatan demo HBPM di rumah',
      classification: 'Normal-Tinggi',
      isAlert: false,
      createdAt: '2026-12-24T07:15:00.000Z',
    },
    {
      id: 'bp-seed-R-004-1',
      respondentId: r4,
      respondentCode: 'R-004',
      systolic: 152,
      diastolic: 94,
      pulse: 80,
      period: 'Pagi',
      notes: 'Catatan demo HBPM di rumah',
      classification: 'Hipertensi Derajat 1',
      isAlert: false,
      createdAt: '2026-12-19T07:15:00.000Z',
    },
    {
      id: 'bp-seed-R-004-2',
      respondentId: r4,
      respondentCode: 'R-004',
      systolic: 144,
      diastolic: 88,
      pulse: 77,
      period: 'Malam',
      notes: 'Catatan demo HBPM di rumah',
      classification: 'Hipertensi Derajat 1',
      isAlert: false,
      createdAt: '2026-12-22T20:15:00.000Z',
    },
    {
      id: 'bp-seed-R-008-1',
      respondentId: r8,
      respondentCode: 'R-008',
      systolic: 164,
      diastolic: 98,
      pulse: 84,
      period: 'Pagi',
      notes: 'Catatan demo HBPM di rumah',
      classification: 'Hipertensi Derajat 2',
      isAlert: false,
      createdAt: '2026-12-21T07:15:00.000Z',
    },
    {
      id: 'bp-seed-R-008-2',
      respondentId: r8,
      respondentCode: 'R-008',
      systolic: 156,
      diastolic: 94,
      pulse: 81,
      period: 'Malam',
      notes: 'Catatan demo HBPM di rumah',
      classification: 'Hipertensi Derajat 1',
      isAlert: false,
      createdAt: '2026-12-23T20:15:00.000Z',
    },
  ];
}

export function createSeedMedicationSchedules(respondents: Respondent[]): MedicationSchedule[] {
  const findId = (code: string) => respondents.find((r) => r.code === code)?.id || code;
  const r3 = findId('R-003');
  const r4 = findId('R-004');
  const todayStr = new Date().toISOString().slice(0, 10);

  return [
    {
      id: 'sch-seed-r3-1',
      respondentId: r3,
      respondentCode: 'R-003',
      drugName: 'Amlodipine',
      doseLabel: '10 mg (1 tablet)',
      timeOfDay: '07:00',
      mealRule: 'Pagi sesudah sarapan',
      soundId: 'chime-soft',
      enabled: true,
      lastTakenDate: todayStr,
      takenHistoryDates: [todayStr],
      createdAt: '2026-12-19T11:55:48.655Z',
    },
    {
      id: 'sch-seed-r3-2',
      respondentId: r3,
      respondentCode: 'R-003',
      drugName: 'Candesartan',
      doseLabel: '8 mg (1 tablet)',
      timeOfDay: '21:00',
      mealRule: 'Malam sebelum tidur',
      soundId: 'piano-calm',
      enabled: true,
      lastTakenDate: null,
      takenHistoryDates: [],
      createdAt: '2026-12-19T11:55:48.655Z',
    },
    {
      id: 'sch-seed-r4-1',
      respondentId: r4,
      respondentCode: 'R-004',
      drugName: 'Lisinopril',
      doseLabel: '10 mg (1 tablet)',
      timeOfDay: '07:00',
      mealRule: 'Pagi setelah sarapan ringan',
      soundId: 'chime-soft',
      enabled: true,
      lastTakenDate: todayStr,
      takenHistoryDates: [todayStr],
      createdAt: '2026-12-20T11:55:48.655Z',
    },
  ];
}

export function createSeedVideos(): EducationVideo[] {
  const stamp = new Date().toISOString();
  return [
    {
      id: 'vid-1',
      title: 'Mengenal TensiCare & Cara Pakai Portal Pasien',
      description:
        'Panduan singkat fitur edukasi hipertensi, mode ramah lansia, dan pemantauan jadwal minum obat harian.',
      category: 'Dasar Hipertensi',
      videoUrl: '/video/tensicare-intro.mp4',
      durationLabel: '0:45',
      isExample: true,
      viewCount: 18,
      viewerCodes: ['R-003', 'R-004', 'R-005', 'R-007', 'R-009'],
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: 'vid-2',
      title: 'Panduan Pasien: Membaca Buku Edukasi & Alarm Obat',
      description:
        'Langkah praktis mengikuti modul bergambar, kuis pemahaman, serta menyetel pengingat minum obat tepat waktu.',
      category: 'Kepatuhan Obat',
      videoUrl: '/video/tensicare-panduan-pasien.mp4',
      durationLabel: '0:50',
      isExample: true,
      viewCount: 14,
      viewerCodes: ['R-003', 'R-004', 'R-009', 'R-011'],
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: 'vid-3',
      title: 'Keamanan Obat Antihipertensi & Tanya Asisten AI',
      description:
        'Memahami cara kerja obat antihipertensi secara visual, hal yang perlu diwaspadai, dan konsultasi awal aman.',
      category: 'Efek Samping',
      videoUrl: '/video/tensicare-obat-ai.mp4',
      durationLabel: '0:55',
      isExample: true,
      viewCount: 11,
      viewerCodes: ['R-003', 'R-005', 'R-012'],
      createdAt: stamp,
      updatedAt: stamp,
    },
  ];
}

export function createSeedVideoLogs(respondents: Respondent[]): VideoViewLog[] {
  const findId = (code: string) => respondents.find((r) => r.code === code)?.id || code;
  return [
    {
      id: 'vlog-seed-1',
      videoId: 'vid-1',
      videoTitle: 'Mengenal TensiCare & Cara Pakai Portal Pasien',
      respondentId: findId('R-003'),
      respondentCode: 'R-003',
      researchGroup: 'Aplikasi',
      watchedAt: '2026-12-24T11:55:48.655Z',
    },
    {
      id: 'vlog-seed-2',
      videoId: 'vid-2',
      videoTitle: 'Panduan Pasien: Membaca Buku Edukasi & Alarm Obat',
      respondentId: findId('R-004'),
      respondentCode: 'R-004',
      researchGroup: 'Aplikasi',
      watchedAt: '2026-12-23T11:55:48.655Z',
    },
    {
      id: 'vlog-seed-3',
      videoId: 'vid-1',
      videoTitle: 'Mengenal TensiCare & Cara Pakai Portal Pasien',
      respondentId: findId('R-005'),
      respondentCode: 'R-005',
      researchGroup: 'Aplikasi',
      watchedAt: '2026-12-22T11:55:48.655Z',
    },
    {
      id: 'vlog-seed-4',
      videoId: 'vid-2',
      videoTitle: 'Panduan Pasien: Membaca Buku Edukasi & Alarm Obat',
      respondentId: findId('R-009'),
      respondentCode: 'R-009',
      researchGroup: 'Aplikasi',
      watchedAt: '2026-12-21T11:55:48.655Z',
    },
  ];
}

export function createSeedDirectMessages(respondents: Respondent[]): DirectChatMessage[] {
  const r3Id = respondents.find((r) => r.code === 'R-003')?.id || 'resp-3';
  return [
    {
      id: 'dm-seed-1',
      respondentId: r3Id,
      respondentCode: 'R-003',
      senderRole: 'patient',
      senderName: 'Budi Santoso (Dummy)',
      content:
        'Selamat pagi, saya ingin memastikan apakah Amlodipine 10 mg tetap diminum bila tensi pagi ini 134/82 mmHg?',
      readByAdmin: true,
      readByPatient: true,
      createdAt: '2026-12-22T11:55:48.655Z',
      isDummy: true,
    },
    {
      id: 'dm-seed-2',
      respondentId: r3Id,
      respondentCode: 'R-003',
      senderRole: 'admin',
      senderName: DEMO_ADMIN_NAME,
      content:
        'Selamat pagi Bapak Budi. Betul, obat tetap dilanjutkan sesuai jadwal dokter karena hasil 134/82 mmHg menunjukkan obat sedang bekerja baik. Tetap catat tensi harian dan kontrol sesuai jadwal ya.',
      readByAdmin: true,
      readByPatient: true,
      createdAt: '2026-12-22T12:25:48.655Z',
      isDummy: true,
    },
  ];
}
