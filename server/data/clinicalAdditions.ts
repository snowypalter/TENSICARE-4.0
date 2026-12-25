import type {
  MedicationMonograph,
  ModuleQuizQuestion,
  ScientificReference,
} from '../../src/types.ts';

function makeAddRef(
  id: string,
  title: string,
  institutionOrAuthor: string,
  year: number,
  urlOrDoi?: string
): ScientificReference {
  return {
    id,
    title,
    institutionOrAuthor,
    year,
    urlOrDoi,
    reviewedAt: '2026-01-15T08:00:00.000Z',
    validationStatus: 'validated',
    reviewerName: 'Tim Farmasi Klinis TensiCare',
  };
}

const REF_BPOM_ADD = makeAddRef(
  'ref-bpom-pionas-add',
  'Pusat Informasi Obat Nasional (PIO Nas) — Monografi Obat Kardiovaskular',
  'Badan Pengawas Obat dan Makanan Republik Indonesia (BPOM RI)',
  2023,
  'https://pionas.pom.go.id'
);

const REF_PERHI_ADD = makeAddRef(
  'ref-perhi-add',
  'Konsensus Penatalaksanaan Hipertensi',
  'Perhimpunan Dokter Hipertensi Indonesia (PERHI / InaSH)',
  2021,
  'https://www.inash.or.id'
);

const REF_WHO_ADD = makeAddRef(
  'ref-who-add',
  'Guideline for the pharmacological treatment of hypertension in adults',
  'World Health Organization (WHO)',
  2021,
  'https://www.who.int/publications/i/item/9789240033986'
);

export const MODULE_QUIZZES: Record<string, ModuleQuizQuestion[]> = {
  'edu-1': [
    {
      id: 'q-edu1-1',
      question:
        'Berdasarkan konsensus PERHI/InaSH (2021), seseorang didiagnosis hipertensi apabila tekanan darah berulang di fasilitas kesehatan mencapai angka berapa?',
      options: [
        '< 120/80 mmHg',
        '120–129 / 80–84 mmHg',
        '>= 140/90 mmHg',
        'Semua angka di atas 100 mmHg',
      ],
      correctIndex: 2,
      explanation:
        'Diagnosis hipertensi umumnya ditegakkan saat tekanan darah mencapai >= 140/90 mmHg pada pengukuran berulang yang benar.',
    },
    {
      id: 'q-edu1-2',
      question: 'Mengapa hipertensi sering dijuluki sebagai "silent killer"?',
      options: [
        'Karena selalu menyebabkan sakit kepala berat sejak hari pertama',
        'Karena sering tidak menimbulkan gejala awal namun perlahan merusak jantung, otak, ginjal, dan mata',
        'Karena hanya bisa dideteksi lewat pemeriksaan darah laboratorium',
        'Karena otomatis sembuh sendiri tanpa pengobatan',
      ],
      correctIndex: 1,
      explanation:
        'Banyak pasien tidak merasakan keluhan apa pun di tahap awal sementara tekanan tinggi perlahan membebani organ target.',
    },
  ],
  'edu-2': [
    {
      id: 'q-edu2-1',
      question:
        'Berapakah batas maksimal konsumsi garam harian yang dianjurkan Kemenkes RI dan WHO?',
      options: [
        '1 sendok makan (15 gram) per hari',
        '1 sendok teh (5 gram atau ~2.000 mg natrium) per hari',
        '3 sendok teh (15 gram) per hari',
        'Tidak perlu dibatasi asalkan minum air putih',
      ],
      correctIndex: 1,
      explanation:
        'Asupan garam dianjurkan maksimal 5 gram atau sekitar 1 sendok teh per hari termasuk natrium dari bumbu dan makanan olahan.',
    },
    {
      id: 'q-edu2-2',
      question:
        'Manakah yang termasuk faktor risiko hipertensi yang DAPAT dikendalikan sehari-hari?',
      options: [
        'Bertambahnya usia dan riwayat genetik keluarga',
        'Konsumsi garam tinggi, merokok, dan kurang aktivitas fisik',
        'Jenis kelamin lahir dan usia di atas 60 tahun',
        'Riwayat penyakit keluarga di masa lalu',
      ],
      correctIndex: 1,
      explanation:
        'Pola makan rendah garam, berhenti merokok, menjaga berat badan, serta olahraga rutin dapat dimodifikasi untuk membantu kendali tensi.',
    },
  ],
  'edu-3': [
    {
      id: 'q-edu3-1',
      question:
        'Tindakan paling tepat bila tekanan darah >= 180/120 mmHg disertai nyeri dada atau bicara pelo mendadak adalah:',
      options: [
        'Minum dosis ganda obat antihipertensi lalu tidur',
        'Segera menuju Instalasi Gawat Darurat (IGD) atau hubungi 119',
        'Menunggu 2–3 hari di rumah hingga keluhan hilang sendiri',
        'Hanya minum air rebusan tanpa pemeriksaan medis',
      ],
      correctIndex: 1,
      explanation:
        'Tekanan darah >= 180/120 mmHg disertai tanda gangguan organ merupakan kegawatdaruratan medis yang wajib ditangani segera di IGD.',
    },
  ],
  'edu-4': [
    {
      id: 'q-edu4-1',
      question:
        'Hal apa yang perlu dihindari minimal 30 menit sebelum mengukur tekanan darah?',
      options: [
        'Duduk bersandar di kursi',
        'Kopi/kafein, merokok, dan aktivitas fisik berat',
        'Mengosongkan kandung kemih',
        'Melepas jaket tebal di lengan atas',
      ],
      correctIndex: 1,
      explanation:
        'Kafein, nikotin rokok, dan aktivitas berat dapat menaikkan angka tekanan darah sementara sehingga hasil menjadi kurang akurat.',
    },
  ],
  'edu-5': [
    {
      id: 'q-edu5-1',
      question:
        'Berapa anjuran durasi aktivitas fisik aerobik sedang per minggu dalam gerakan CERDIK Kemenkes RI?',
      options: [
        '15 menit per bulan',
        'Minimal 150 menit per minggu (misal 30 menit/hari selama 5 hari)',
        'Hanya saat merasa pusing',
        'Olahraga berat 3 jam sekaligus tanpa pemanasan',
      ],
      correctIndex: 1,
      explanation:
        'Aktivitas aerobik sedang seperti jalan cepat 30 menit per hari (150 menit/minggu) membantu pembuluh darah lebih lentur.',
    },
  ],
  'edu-6': [
    {
      id: 'q-edu6-1',
      question:
        'Jika hasil pengukuran tensi sudah kembali normal setelah rutin minum obat dokter, apa langkah yang benar?',
      options: [
        'Langsung menghentikan semua obat tanpa konsultasi',
        'Tetap melanjutkan obat sesuai jadwal karena angka normal bukti obat sedang bekerja',
        'Mengurangi dosis menjadi setengah tablet sendiri',
        'Menggantinya dengan obat nyeri warung',
      ],
      correctIndex: 1,
      explanation:
        'Obat antihipertensi menjaga kestabilan tekanan darah; menghentikan sepihak justru dapat memicu tekanan darah naik kembali.',
    },
  ],
  'edu-7': [
    {
      id: 'q-edu7-1',
      question:
        'Apa aturan paling aman jika Anda lupa minum 1 dosis obat dan waktunya sudah mendekati jadwal berikutnya?',
      options: [
        'Minum 2 tablet sekaligus agar dosis terkejar',
        'Lewati dosis yang terlewat dan minum 1 dosis saja pada jadwal normal berikutnya',
        'Hentikan pengobatan selama seminggu',
        'Membelah tablet pelepasan lambat menjadi dua',
      ],
      correctIndex: 1,
      explanation:
        'Jangan pernah menggandakan dosis sekaligus karena berisiko menyebabkan penurunan tekanan darah berlebihan (hipotensi).',
    },
  ],
  'edu-8': [
    {
      id: 'q-edu8-1',
      question:
        'Efek samping mana yang merupakan TANDA BAHAYA sehingga Anda harus segera ke IGD?',
      options: [
        'Bibir, lidah, atau tenggorokan membengkak mendadak dan sulit bernapas',
        'Sering buang air kecil di pagi hari setelah minum diuretik',
        'Ingin minum air putih lebih banyak',
        'Cangkang tablet OROS terlihat utuh di feses',
      ],
      correctIndex: 0,
      explanation:
        'Pembengkakan bibir/lidah/tenggorokan (angioedema) adalah reaksi serius yang memerlukan pertolongan gawat darurat segera.',
    },
  ],
};

export const MEDICATION_STRENGTHS_MAP: Record<string, string[]> = {
  'med-1': ['5 mg', '10 mg'],
  'med-2': ['12.5 mg', '25 mg', '50 mg'],
  'med-3': ['5 mg', '10 mg', '20 mg'],
  'med-4': ['8 mg', '16 mg', '32 mg'],
  'med-5': ['80 mg', '160 mg'],
  'med-6': ['12.5 mg', '25 mg'],
  'med-7': ['2.5 mg', '5 mg', '10 mg'],
  'med-8': ['30 mg OROS', '60 mg OROS'],
  'med-9': ['5/80 mg', '5/160 mg', '10/160 mg'],
};

export const ADDITIONAL_MEDICATIONS: MedicationMonograph[] = [
  {
    id: 'med-8',
    name: 'Nifedipine OROS',
    genericName: 'Nifedipine Sustained Release (OROS)',
    category: 'CCB',
    capsuleVariant: 'blue-white',
    commonStrengths: ['30 mg OROS', '60 mg OROS'],
    shortSummary:
      'Tablet pelepas lambat sekali sehari yang melebarkan pembuluh darah secara bertahap dan HARUS ditelan utuh tanpa dibelah atau digerus.',
    indication:
      'Hipertensi esensial dan pencegahan angina pektoris stabil kronik sesuai resep dokter.',
    mechanism:
      'Menghambat kanal kalsium tipe-L pada otot polos pembuluh darah arteri secara terkendali selama 24 jam melalui teknologi pelepasan osmotik (OROS), sehingga tekanan darah turun perlahan tanpa lonjakan mendadak.',
    generalUsage:
      'Diminum 1 kali sehari pada jam yang sama setiap hari, dengan atau tanpa makanan. Telan tablet UTUH dengan segelas air putih; JANGAN dibelah, dikunyah, atau digerus. Cangkang tablet kosong dapat terlihat di feses dan hal itu normal.',
    commonSideEffects: [
      'Bengkak ringan di pergelangan kaki',
      'Sakit kepala ringan atau rasa hangat di wajah pada awal pemakaian',
      'Pusing ringan saat berdiri cepat',
    ],
    contraindications: [
      'Alergi terhadap Nifedipine atau golongan dihidropiridin lainnya',
      'Syok kardiogenik atau stenosis aorta berat',
      'Kantung/sumbatan saluran cerna berat (khusus sediaan OROS)',
    ],
    specialPrecautions: [
      'Jangan mengonsumsi jus grapefruit dalam jumlah besar karena dapat meningkatkan kadar obat dalam darah.',
      'Jangan pernah membelah atau menghancurkan tablet OROS agar tidak terjadi penurunan tensi drastis.',
    ],
    drugInteractions: [
      'Penghambat CYP3A4 kuat (klaritromisin, ketokonazol) dapat meningkatkan kadar Nifedipine.',
      'Kombinasi dengan obat penurun tensi lain atau nitrat dapat memperkuat penurunan tekanan darah.',
    ],
    pregnancyWarning:
      'Konsultasikan dengan dokter; hanya digunakan pada kehamilan atas pertimbangan ketat dokter spesialis.',
    seekDoctorWhen: [
      'Nyeri dada bertambah berat setelah awal pemakaian obat',
      'Pusing berat hampir pingsan atau jantung berdebar sangat cepat',
      'Bengkak kaki meluas disertai sesak napas',
    ],
    references: [REF_BPOM_ADD, REF_PERHI_ADD],
    validated: true,
    validationStatus: 'validated',
    validatedBy: 'Tim Farmasi Klinis TensiCare',
    validatedAt: '2026-01-15T08:00:00.000Z',
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
  {
    id: 'med-9',
    name: 'Amlodipine + Valsartan',
    genericName: 'Kombinasi Dosis Tetap (Fixed-Dose Combination / FDC)',
    category: 'Kombinasi (FDC)',
    capsuleVariant: 'navy-slate',
    commonStrengths: ['5/80 mg', '5/160 mg', '10/160 mg'],
    shortSummary:
      'Kombinasi dua obat antihipertensi (CCB + ARB) dalam 1 tablet praktis sehari untuk hasil pengendalian tekanan darah yang lebih konsisten.',
    indication:
      'Hipertensi pada pasien yang tekanan darahnya belum cukup terkendali dengan satu jenis obat saja atau untuk menyederhanakan terapi harian.',
    mechanism:
      'Menggabungkan dua kerja saling melengkapi: Amlodipine melemaskan pembuluh darah lewat kanal kalsium, sementara Valsartan menyekat reseptor AT1 Angiotensin II sekaligus membantu mengurangi risiko bengkak kaki akibat Amlodipine.',
    generalUsage:
      'Umumnya diminum 1 tablet sekali sehari pada jam yang sama (pagi atau malam sesuai anjuran dokter), boleh sebelum atau sesudah makan dengan air putih.',
    commonSideEffects: [
      'Pusing ringan terutama saat berdiri mendadak',
      'Bengkak ringan di pergelangan kaki (umumnya lebih jarang dibanding CCB tunggal)',
      'Lelah ringan di minggu-minggu awal',
    ],
    contraindications: [
      'Kehamilan (Wajib dihindari karena komponen Valsartan)',
      'Gangguan hati berat atau kolestasis',
      'Riwayat alergi terhadap Amlodipine atau Valsartan',
    ],
    specialPrecautions: [
      'Periksakan fungsi ginjal dan kadar kalium secara berkala sesuai arahan dokter.',
      'Jangan menggandakan dosis bila terlupa karena berisi dua zat aktif sekaligus.',
    ],
    drugInteractions: [
      'Suplemen kalium, diuretik hemat kalium, atau litium dapat meningkatkan kadar kalium/toksisitas.',
      'Obat nyeri OAINS (ibuprofen, asam mefenamat, diklofenak) dapat menurunkan efektivitas kontrol tensi dan membebani ginjal.',
    ],
    pregnancyWarning:
      'TIDAK BOLEH digunakan selama kehamilan maupun oleh wanita yang merencanakan kehamilan.',
    seekDoctorWhen: [
      'Mengetahui atau menduga sedang hamil',
      'Pembengkakan mendadak di bibir, wajah, atau lidah (segera ke IGD)',
      'Pusing berat terus-menerus atau jumlah urine berkurang drastis',
    ],
    references: [REF_WHO_ADD, REF_PERHI_ADD, REF_BPOM_ADD],
    validated: true,
    validationStatus: 'validated',
    validatedBy: 'Tim Farmasi Klinis TensiCare',
    validatedAt: '2026-01-15T08:00:00.000Z',
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
];
