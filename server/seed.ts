import type { ResearchSettings, ScientificReference, TensiCareDB } from '../src/types.ts';

export function createDefaultResearchSettings(): ResearchSettings {
  return {
    studyTitle: 'Uji Coba Media Edukasi Digital & Pendampingan Kepatuhan Pasien Hipertensi',
    researcherName: 'Tim Peneliti TensiCare',
    institutionName: 'Puskesmas / Klinik Mitra Uji Coba',
    ethicsApprovalNumber: 'Belum diisi (opsional / sesuai surat etik KEPK)',
    contactWhatsapp: '',
    updatedAt: '2026-01-15T08:00:00.000Z',
  };
}

function makeRef(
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

const REF_KEMENKES_PTM = makeRef(
  'ref-kemenkes-ptm',
  'Pedoman Teknis Penemuan dan Tatalaksana Hipertensi & Perilaku CERDIK',
  'Kementerian Kesehatan Republik Indonesia (Direktorat P2PTM)',
  2019,
  'https://p2ptm.kemkes.go.id'
);

const REF_PERHI_INASH = makeRef(
  'ref-perhi-inash',
  'Konsensus Penatalaksanaan Hipertensi',
  'Perhimpunan Dokter Hipertensi Indonesia (PERHI / InaSH)',
  2021,
  'https://www.inash.or.id'
);

const REF_WHO_HTN = makeRef(
  'ref-who-htn',
  'Guideline for the pharmacological treatment of hypertension in adults',
  'World Health Organization (WHO)',
  2021,
  'https://www.who.int/publications/i/item/9789240033986'
);

const REF_BPOM_PIONAS = makeRef(
  'ref-bpom-pionas',
  'Pusat Informasi Obat Nasional (PIO Nas) — Monografi Obat Kardiovaskular',
  'Badan Pengawas Obat dan Makanan Republik Indonesia (BPOM RI)',
  2023,
  'https://pionas.pom.go.id'
);

export function createSeedDatabase(): TensiCareDB {
  const now = new Date();
  const isoDaysAgo = (days: number, hourOffset = 9) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    d.setHours(hourOffset, 15, 0, 0);
    return d.toISOString();
  };

  const validatedReviewerLabel = 'Tim Farmasi Klinis TensiCare';
  const validatedStamp = isoDaysAgo(4);

  return {
    adminAuth: null,
    researchSettings: createDefaultResearchSettings(),
    respondents: [
      {
        id: 'resp-1',
        code: 'R-001',
        label: 'Peserta 01 (Kelompok Edukasi)',
        ageGroup: 'Paruh Baya',
        gender: 'Laki-laki',
        status: 'active',
        consented: false,
        consentedAt: null,
        lastActiveAt: null,
        pretestScore: 60,
        posttestScore: null,
        scoreNotes: 'Pretest dicatat peneliti di luar sistem pada kunjungan awal.',
        completedModules: [],
        tokenVersion: 1,
        createdAt: isoDaysAgo(6),
      },
      {
        id: 'resp-2',
        code: 'R-002',
        label: 'Peserta 02 (Kelompok Edukasi)',
        ageGroup: 'Dewasa Muda',
        gender: 'Perempuan',
        status: 'active',
        consented: false,
        consentedAt: null,
        lastActiveAt: null,
        pretestScore: 65,
        posttestScore: null,
        scoreNotes: 'Menunggu persetujuan penelitian.',
        completedModules: [],
        tokenVersion: 1,
        createdAt: isoDaysAgo(6),
      },
      {
        id: 'resp-3',
        code: 'R-003',
        label: 'Peserta 03 (Kelompok Edukasi)',
        ageGroup: 'Lansia',
        gender: 'Perempuan',
        status: 'active',
        consented: true,
        consentedAt: isoDaysAgo(5, 10),
        lastActiveAt: isoDaysAgo(0, 8),
        pretestScore: 55,
        posttestScore: 85,
        scoreNotes: 'Peningkatan pemahaman tentang jadwal obat antihipertensi.',
        completedModules: ['edu-1'],
        tokenVersion: 1,
        createdAt: isoDaysAgo(5),
      },
      {
        id: 'resp-4',
        code: 'R-004',
        label: 'Peserta 04 (Kelompok Edukasi)',
        ageGroup: 'Lansia',
        gender: 'Laki-laki',
        status: 'active',
        consented: true,
        consentedAt: isoDaysAgo(4, 11),
        lastActiveAt: isoDaysAgo(0, 9),
        pretestScore: 50,
        posttestScore: 80,
        scoreNotes: 'Aktif membaca modul pencegahan dan katalog obat.',
        completedModules: ['edu-1', 'edu-2'],
        tokenVersion: 1,
        createdAt: isoDaysAgo(4),
      },
      {
        id: 'resp-5',
        code: 'R-005',
        label: 'Peserta 05 (Kelompok Edukasi)',
        ageGroup: 'Paruh Baya',
        gender: 'Perempuan',
        status: 'active',
        consented: true,
        consentedAt: isoDaysAgo(3, 14),
        lastActiveAt: isoDaysAgo(1, 16),
        pretestScore: 70,
        posttestScore: 90,
        scoreNotes: 'Memahami batas tekanan darah normal dan diet rendah garam.',
        completedModules: ['edu-1', 'edu-2', 'edu-4'],
        tokenVersion: 1,
        createdAt: isoDaysAgo(3),
      },
      {
        id: 'resp-6',
        code: 'R-006',
        label: 'Peserta 06 (Kelompok Edukasi)',
        ageGroup: 'Dewasa Muda',
        gender: 'Laki-laki',
        status: 'active',
        consented: true,
        consentedAt: isoDaysAgo(2, 9),
        lastActiveAt: isoDaysAgo(0, 10),
        pretestScore: 60,
        posttestScore: null,
        scoreNotes: 'Sedang mengikuti sesi edukasi minggu pertama.',
        completedModules: [],
        tokenVersion: 1,
        createdAt: isoDaysAgo(2),
      },
    ],
    educationModules: [
      {
        id: 'edu-1',
        order: 1,
        title: 'Apa itu Hipertensi & Komplikasinya?',
        subtitle: 'Memahami tekanan darah, klasifikasi PERHI/InaSH, dan dampak jangka panjang',
        summary:
          'Hipertensi adalah kondisi ketika tekanan darah pada pembuluh arteri terus berada di angka ≥ 140/90 mmHg pada pengukuran berulang di fasilitas kesehatan.',
        content: [
          'Setiap kali jantung berdetak, jantung memompa darah melalui pembuluh darah arteri ke seluruh tubuh. Angka atas (sistolik) mengukur tekanan saat jantung memompa darah, sedangkan angka bawah (diastolik) mengukur tekanan saat jantung berelaksasi di antara detakan.',
          'Mengacu pada Konsensus Penatalaksanaan Hipertensi PERHI/InaSH (2021) serta pedoman Kemenkes RI, tekanan darah optimal berada di bawah 120/80 mmHg, normal 120–129 / 80–84 mmHg, normal-tinggi 130–139 / 85–89 mmHg, dan hipertensi ditegakkan bila tekanan darah mencapai ≥ 140/90 mmHg pada pemeriksaan berulang.',
          'Hipertensi sering disebut "silent killer" karena kerap tidak menimbulkan keluhan di tahap awal. Namun jika dibiarkan tidak terkontrol selama bertahun-tahun, tekanan yang tinggi dapat merusak organ target: memicu stroke pada otak, penyakit jantung koroner dan gagal jantung, penyakit ginjal kronik, hingga gangguan penglihatan (retinopati hipertensi).',
        ],
        keyTakeaways: [
          'Tekanan darah optimal < 120/80 mmHg; diagnosis hipertensi umumnya ≥ 140/90 mmHg berdasarkan konsensus PERHI/InaSH (2021).',
          'Hipertensi yang tidak terkontrol perlahan merusak jantung, otak (stroke), ginjal, dan pembuluh darah mata.',
          'Pemeriksaan tekanan darah berkala penting karena sebagian besar penderita tidak merasakan gejala awal.',
        ],
        imageUrl: '/src/assets/images/education_blood_vessel_1796460488260.jpg',
        imageAlt: 'Ilustrasi 3D penampang pembuluh darah dengan aliran sel darah merah',
        references: [REF_PERHI_INASH, REF_KEMENKES_PTM, REF_WHO_HTN],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(10),
      },
      {
        id: 'edu-2',
        order: 2,
        title: 'Penyebab & Faktor Risiko',
        subtitle: 'Mengenali faktor yang dapat diubah dan yang tidak dapat diubah',
        summary:
          'Sebagian besar kasus hipertensi berkembang bertahap akibat kombinasi faktor usia, riwayat keluarga, asupan garam tinggi, berat badan berlebih, kurang gerak, dan kebiasaan merokok.',
        content: [
          'Faktor risiko yang tidak dapat diubah meliputi bertambahnya usia, riwayat hipertensi dalam keluarga (genetik), serta kondisi medis penyerta seperti penyakit ginjal atau diabetes melitus.',
          'Faktor risiko yang dapat dikendalikan sehari-hari mencakup konsumsi makanan tinggi natrium (garam dapur, makanan olahan, bumbu instan, kecap berlebih), berat badan berlebih, kebiasaan merokok, konsumsi alkohol, kurang aktivitas fisik, serta stres dan kurang tidur.',
          'Mengenali faktor risiko membantu Anda dan keluarga memilih langkah perbaikan gaya hidup secara bertahap bersama tenaga kesehatan.',
        ],
        keyTakeaways: [
          'Batas konsumsi garam harian yang dianjurkan Kemenkes RI dan WHO adalah maksimal 5 gram (1 sendok teh atau sekitar 2.000 mg natrium) per hari.',
          'Kelebihan berat badan dan kurang aktivitas fisik meningkatkan beban kerja jantung.',
          'Berhenti merokok melindungi dinding pembuluh darah dari penyempitan dan komplikasi kardiovaskular.',
        ],
        imageUrl: '/src/assets/images/patient_middle_aged_couple_1796460489193.jpg',
        imageAlt: 'Ilustrasi pasien pria dan wanita paruh baya Indonesia berdiskusi tentang faktor risiko hipertensi',
        references: [REF_KEMENKES_PTM, REF_WHO_HTN],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(9),
      },
      {
        id: 'edu-3',
        order: 3,
        title: 'Gejala, Tanda Bahaya & Kapan ke IGD',
        subtitle: 'Membedakan keluhan ringan dan kondisi darurat medis yang memerlukan penanganan segera',
        summary:
          'Hipertensi sering tanpa keluhan, tetapi lonjakan tekanan darah ekstrem (≥ 180/120 mmHg) atau gejala gangguan organ merupakan kondisi darurat yang wajib segera dibawa ke IGD atau hubungi 119.',
        content: [
          'Hipertensi ringan hingga sedang sering tidak menimbulkan gejala apa pun. Sakit kepala ringan di tengkuk atau rasa tegang tidak selalu menjadi penanda akurat naik-turunnya tekanan darah.',
          'Namun, bila tekanan darah mencapai ≥ 180/120 mmHg (krisis hipertensi) dan/atau disertai tanda gangguan organ, kondisi tersebut berbahaya dan tidak boleh ditunggu di rumah.',
          'Segera pergi ke Instalasi Gawat Darurat (IGD) atau hubungi 119 apabila Anda atau anggota keluarga mengalami: nyeri dada terasa menekan atau menjalar ke lengan/punggung, sesak napas mendadak, kelemahan atau mati rasa separuh wajah/tubuh, bicara pelo mendadak, penglihatan kabur tiba-tiba, sakit kepala sangat hebat mendadak, kejang, penurunan kesadaran, atau pembengkakan mendadak pada bibir, lidah, dan tenggorokan setelah minum obat.',
        ],
        keyTakeaways: [
          'Jangan menunggu muncul keluhan pusing untuk memeriksa tekanan darah atau meminum obat sesuai jadwal.',
          'Nyeri dada, sesak napas, bicara pelo, lemah separuh badan, atau tensi ≥ 180/120 mmHg adalah tanda bahaya untuk segera ke IGD/119.',
          'Pembengkakan bibir/lidah atau sesak napas setelah minum obat (angioedema) adalah reaksi darurat medis.',
        ],
        imageUrl: '/src/assets/images/patient_elderly_male_young_female_1796460488468.jpg',
        imageAlt: 'Ilustrasi pasien lansia pria dan dewasa muda wanita Indonesia berdialog dengan penuh perhatian',
        references: [REF_PERHI_INASH, REF_KEMENKES_PTM],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(8),
      },
      {
        id: 'edu-4',
        order: 4,
        title: 'Cara Mengukur Tekanan Darah yang Benar',
        subtitle: 'Panduan langkah demi langkah pengukuran tekanan darah di rumah maupun di klinik',
        summary:
          'Hasil pengukuran tekanan darah yang akurat membutuhkan persiapan yang tepat, posisi duduk rileks dengan lengan setinggi jantung, ukuran manset sesuai, serta pengulangan pengukuran.',
        content: [
          '1. Persiapan sebelum pengukuran: Hindari merokok, minum kopi/teh berkafein, atau berolahraga berat selama 30 menit sebelum pemeriksaan. Kosongkan kandung kemih terlebih dahulu.',
          '2. Waktu istirahat & posisi duduk: Duduk tenang selama 5 menit sebelum mengukur. Sandarkan punggung pada kursi, letakkan kedua telapak kaki rata di lantai (jangan menyilangkan kaki).',
          '3. Posisi lengan & pemasangan manset: Letakkan lengan di atas meja sehingga bagian tengah lengan sejajar dengan ketinggian jantung. Pasang manset langsung pada kulit lengan atas (tidak di atas pakaian tebal), sekitar 2 cm di atas lipatan siku, dengan ukuran manset yang pas.',
          '4. Prosedur, pengulangan & pencatatan: Tetap diam dan jangan berbicara selama alat bekerja. Lakukan 2 kali pengukuran dengan jeda 1–2 menit (atau 3 kali bila hasilnya berbeda jauh), lalu catat tanggal, jam, serta angka sistolik/diastolik untuk ditunjukkan kepada dokter saat kontrol.',
        ],
        keyTakeaways: [
          'Istirahat tenang minimal 5 menit sebelum mengukur; hindari kafein, rokok, dan olahraga 30 menit sebelumnya.',
          'Duduk tegak bersandar, kaki rata di lantai tanpa menyilang, dan lengan setinggi jantung.',
          'Ulangi pengukuran 2 kali dengan jeda 1–2 menit dan catat hasilnya untuk bahan evaluasi dokter.',
        ],
        imageUrl: '/src/assets/images/bp_monitor_editorial_1796460486871.jpg',
        imageAlt: 'Ilustrasi alat ukur tekanan darah digital menampilkan angka 120 per 80 mmHg',
        references: [REF_PERHI_INASH, REF_WHO_HTN, REF_KEMENKES_PTM],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(7),
      },
      {
        id: 'edu-5',
        order: 5,
        title: 'Pencegahan, Pola Makan & Aktivitas Fisik',
        subtitle: 'Penerapan gizi seimbang (DASH) dan perilaku sehat CERDIK setiap hari',
        summary:
          'Pola makan rendah garam kaya sayur dan buah, olahraga aerobik rutin, tidur cukup, pengendalian berat badan, serta menjauhi rokok terbukti membantu mengendalikan tekanan darah.',
        content: [
          'Kementerian Kesehatan RI menganjurkan prinsip CERDIK: Cek kesehatan secara berkala, Enyahkan asap rokok, Rajin aktivitas fisik, Diet seimbang, Istirahat cukup, dan Kelola stres.',
          'Pada pola makan ramah tekanan darah (prinsip DASH), perbanyak sayur hijau, buah segar, kacang-kacangan, dan ikan; batasi garam dapur maksimal 1 sendok teh (5 gram) per hari, serta kurangi makanan kaleng, keripik asin, gorengan, dan bumbu instan tinggi natrium.',
          'Lakukan aktivitas fisik aerobik intensitas ringan–sedang seperti jalan cepat atau bersepeda santai selama 30 menit per hari (minimal 150 menit per minggu) sesuai kondisi tubuh dan anjuran dokter.',
        ],
        keyTakeaways: [
          'Terapkan CERDIK dan batasi garam maksimal 1 sendok teh per hari.',
          'Utamakan sayur, buah, dan protein sehat; hindari makanan kemasan tinggi natrium.',
          'Rutin berolahraga ringan–sedang 30 menit/hari dan tidur cukup 7–8 jam.',
        ],
        imageUrl: '/src/assets/images/hero_diverse_patients_1796460486469.jpg',
        imageAlt: 'Ilustrasi keluarga dan pasien Indonesia lintas usia yang sehat dan tersenyum',
        references: [REF_KEMENKES_PTM, REF_WHO_HTN],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(6),
      },
      {
        id: 'edu-6',
        order: 6,
        title: 'Kepatuhan Terapi & Keamanan Obat',
        subtitle: 'Menjaga konsistensi minum obat antihipertensi serta mewaspadai interaksi obat',
        summary:
          'Obat antihipertensi bekerja menjaga tekanan darah tetap stabil setiap hari. Jangan menghentikan, menggandakan, atau mencampur obat dengan pereda nyeri/jamu tanpa berkonsultasi dengan dokter atau apoteker.',
        content: [
          'Tekanan darah yang sudah kembali normal saat minum obat menandakan obat bekerja dengan baik—bukan berarti hipertensi telah sembuh dan obat boleh dihentikan sendiri. Menghentikan obat mendadak (terutama golongan Beta Blocker) dapat memicu lonjakan tekanan darah kembali.',
          'Jika terlewat satu jadwal minum obat: jangan pernah menggandakan dosis sekaligus pada jadwal berikutnya. Segera tanyakan kepada apoteker atau dokter mengenai langkah aman untuk jenis obat spesifik Anda.',
          'Waspadai interaksi obat yang sering terjadi sehari-hari: obat pereda nyeri golongan OAINS (seperti ibuprofen, asam mefenamat, natrium diklofenak), obat flu/pilek bebas mengandung dekongestan, suplemen kalium, serta jamu/obat herbal pegal linu dapat menurunkan kerja obat hipertensi atau membebani ginjal. Selalu bawa daftar lengkap obat dan suplemen Anda setiap kontrol.',
        ],
        keyTakeaways: [
          'Minum obat setiap hari pada jam yang konsisten sesuai resep dokter meskipun tidak ada keluhan.',
          'Jangan menghentikan atau mengubah dosis tanpa persetujuan dokter.',
          'Konsultasikan ke apoteker sebelum mengonsumsi obat nyeri (OAINS), obat flu dekongestan, atau jamu bersama obat tekanan darah.',
        ],
        imageUrl: '/src/assets/images/consent_clipboard_shield_1796460488886.jpg',
        imageAlt: 'Ilustrasi perisai keamanan penggunaan obat dan catatan terapi pasien',
        references: [REF_BPOM_PIONAS, REF_WHO_HTN, REF_PERHI_INASH],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(5),
      },
    ],
    medications: [
      {
        id: 'med-1',
        name: 'Amlodipine',
        genericName: 'Amlodipine Besylate',
        category: 'CCB',
        capsuleVariant: 'blue-white',
        shortSummary:
          'Golongan Calcium Channel Blocker (dihidropiridin) yang melebarkan pembuluh darah sehingga aliran darah lebih lancar.',
        indication:
          'Penatalaksanaan hipertensi esensial dan membantu mengendalikan angina stabil kronik sesuai resep dokter.',
        mechanism:
          'Menghambat masuknya ion kalsium ke dalam sel otot polos dinding pembuluh darah arteri perifer sehingga pembuluh darah berelaksasi (vasodilatasi) dan resistensi aliran darah menurun.',
        generalUsage:
          'Informasi umum: Umumnya diresepkan sekali sehari, dapat diminum sebelum atau sesudah makan pada jam yang konsisten setiap hari sesuai resep dokter. Jangan menggandakan dosis bila terlewat.',
        commonSideEffects: [
          'Pembengkakan ringan pada pergelangan kaki atau tungkai (edema perifer)',
          'Wajah terasa hangat atau memerah (flushing)',
          'Sakit kepala ringan atau rasa mengantuk pada awal terapi',
        ],
        contraindications: [
          'Hipotensi berat (tekanan darah terlalu rendah) atau syok kardiogenik',
          'Stenosis katup aorta berat atau angina tidak stabil akut (kecuali arahan spesialis)',
          'Riwayat alergi terhadap amlodipine atau turunan dihidropiridin lain',
        ],
        specialPrecautions: [
          'Pasien dengan gangguan fungsi hati berat memerlukan evaluasi dosis oleh dokter karena metabolisme obat terjadi di hati.',
          'Pada pasien lanjut usia, penyesuaian terapi dilakukan bertahap oleh dokter untuk mencegah pusing saat berdiri.',
        ],
        drugInteractions: [
          'Simvastatin (dosis > 20 mg/hari): Amlodipine dapat meningkatkan kadar simvastatin dan risiko nyeri otot—konsultasikan kombinasi kolesterol Anda dengan dokter/apoteker.',
          'Obat antijamur azol (mis. ketokonazol/itrakonazol) atau antibiotik tertentu (klaritromisin) dapat meningkatkan kadar amlodipine dalam darah.',
          'OAINS (ibuprofen, natrium diklofenak, asam mefenamat) serta dekongestan flu (pseudoefedrin) dapat mengurangi kontrol tekanan darah.',
          'Jus grapefruit dalam jumlah banyak dan jamu/herbal yang tidak jelas kandungannya sebaiknya dihindari atau dikonsultasikan ke apoteker.',
        ],
        pregnancyWarning:
          'Penggunaan selama kehamilan atau rencana kehamilan dan menyusui harus dikonsultasikan terlebih dahulu kepada dokter untuk menentukan pilihan antihipertensi yang paling aman.',
        seekDoctorWhen: [
          'Pembengkakan kaki bertambah berat atau disertai sesak napas saat berbaring',
          'Pusing berat saat berdiri atau detak jantung terasa berdebar cepat',
          'Muncul ruam kulit luas atau pembengkakan wajah',
        ],
        references: [REF_BPOM_PIONAS, REF_WHO_HTN],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(10),
      },
      {
        id: 'med-2',
        name: 'Captopril',
        genericName: 'Captopril',
        category: 'ACE Inhibitor',
        capsuleVariant: 'cream-slate',
        shortSummary:
          'Golongan ACE Inhibitor yang menghambat pembentukan zat penyempit pembuluh darah.',
        indication:
          'Penatalaksanaan hipertensi, gagal jantung, serta perlindungan fungsi jantung/ginjal pada kondisi tertentu sesuai resep dokter.',
        mechanism:
          'Menghambat enzim ACE (Angiotensin-Converting Enzyme) sehingga produksi angiotensin II berkurang, pembuluh darah melebar, dan beban pompa jantung menurun.',
        generalUsage:
          'Informasi umum: Penyerapan lebih optimal saat perut kosong (sekitar 1 jam sebelum makan atau 2 jam sesudah makan) sesuai jadwal dari dokter.',
        commonSideEffects: [
          'Batuk kering menetap tanpa dahak',
          'Pusing ringan saat bangkit dari posisi duduk/tidur',
          'Perubahan rasa pengecapan sementara',
        ],
        contraindications: [
          'Kehamilan (dikontraindikasikan karena berisiko membahayakan janin)',
          'Riwayat angioedema (pembengkakan bibir/lidah/wajah) akibat ACE Inhibitor',
          'Stenosis arteri renalis bilateral (penyempitan pembuluh darah kedua ginjal)',
          'Penggunaan bersamaan dengan obat golongan ARB atau aliskiren pada pasien tertentu',
        ],
        specialPrecautions: [
          'Pemantauan fungsi ginjal dan kadar kalium darah secara berkala sesuai anjuran dokter.',
          'Hati-hati bila mengalami dehidrasi berat (muntah/diare hebat) karena berisiko menurunkan tekanan darah drastis.',
        ],
        drugInteractions: [
          'OAINS (ibuprofen, natrium diklofenak, asam mefenamat) & jamu pegal linu: dapat menurunkan efektivitas Captopril dan meningkatkan risiko gangguan ginjal.',
          'Suplemen kalium, pengganti garam mengandung kalium (KCl), atau diuretik hemat kalium (spironolakton): berisiko menyebabkan hiperkalemia (kelebihan kalium).',
          'Obat golongan ARB (seperti Candesartan/Valsartan): kombinasi ganda ACEi + ARB tidak dianjurkan karena meningkatkan risiko gangguan ginjal dan hiperkalemia.',
          'Antasida dan makanan dapat mengurangi penyerapan Captopril—beri jarak waktu minum atau tanyakan jadwal terbaik ke apoteker.',
          'Dekongestan obat flu (pseudoefedrin/fenilefrin) dapat menaikkan tekanan darah.',
        ],
        pregnancyWarning:
          'KONTRAINDIKASI PADA KEHAMILAN. Segera beri tahu dokter bila Anda sedang hamil, merencanakan kehamilan, atau terlambat haid saat mengonsumsi Captopril.',
        seekDoctorWhen: [
          'Pembengkakan pada bibir, lidah, wajah, atau kesulitan menelan/bernapas (angioedema — segera ke IGD)',
          'Batuk kering sangat mengganggu aktivitas atau tidur',
          'Jumlah urine berkurang drastis atau merasa sangat lemas',
        ],
        references: [REF_BPOM_PIONAS, REF_PERHI_INASH],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(10),
      },
      {
        id: 'med-3',
        name: 'Lisinopril',
        genericName: 'Lisinopril',
        category: 'ACE Inhibitor',
        capsuleVariant: 'yogurt-white',
        shortSummary:
          'Golongan ACE Inhibitor kerja panjang yang umumnya diberikan satu kali sehari untuk kontrol tekanan darah harian.',
        indication:
          'Hipertensi, gagal jantung, dan terapi pendukung pascaserangan jantung atau nefropati diabetik sesuai evaluasi dokter.',
        mechanism:
          'Menghambat enzim ACE untuk menurunkan kadar angiotensin II sehingga pembuluh darah tetap rileks sepanjang hari.',
        generalUsage:
          'Informasi umum: Umumnya diminum satu kali sehari pada waktu yang sama, dapat dikonsumsi sebelum atau sesudah makan sesuai petunjuk dokter dan apoteker.',
        commonSideEffects: [
          'Batuk kering ringan hingga sedang',
          'Pusing ringan atau rasa lelah pada awal penyesuaian terapi',
          'Sakit kepala ringan',
        ],
        contraindications: [
          'Kehamilan dan riwayat angioedema terkait ACE Inhibitor',
          'Stenosis arteri renalis bilateral atau hiperkalemia berat',
          'Kombinasi bersama golongan ARB atau sacubitril/valsartan dalam jarak waktu yang tidak aman',
        ],
        specialPrecautions: [
          'Memerlukan pemantauan berkala terhadap kreatinin ginjal dan kalium serum sesuai arahan dokter.',
          'Hindari dehidrasi berlebihan saat beraktivitas berat atau cuaca panas.',
        ],
        drugInteractions: [
          'OAINS (ibuprofen, meloxicam, natrium diklofenak, asam mefenamat) & jamu pereda nyeri: menurunkan efek antihipertensi dan membebani ginjal.',
          'Suplemen kalium & pengganti garam rendah natrium berbasis kalium: meningkatkan risiko hiperkalemia.',
          'Kombinasi dengan obat golongan ARB atau lithium memerlukan pengawasan ketat dokter (risiko toksisitas lithium/ginjal meningkat).',
          'Obat flu/pilek yang mengandung dekongestan dapat mengurangi kontrol tekanan darah.',
        ],
        pregnancyWarning:
          'KONTRAINDIKASI PADA KEHAMILAN. Jangan digunakan selama kehamilan; konsultasikan segera ke dokter bila merencanakan kehamilan atau menyusui.',
        seekDoctorWhen: [
          'Pembengkakan mendadak pada wajah, bibir, lidah, atau saluran napas (segera ke IGD)',
          'Pusing berat hampir pingsan atau penurunan produksi urine',
          'Sedang hamil atau berencana hamil',
        ],
        references: [REF_BPOM_PIONAS, REF_WHO_HTN],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(9),
      },
      {
        id: 'med-4',
        name: 'Candesartan',
        genericName: 'Candesartan Cilexetil',
        category: 'ARB',
        capsuleVariant: 'berry-cream',
        shortSummary:
          'Golongan Angiotensin II Receptor Blocker (ARB) yang memblokir reseptor penyempit pembuluh darah secara bertahap.',
        indication:
          'Hipertensi dan gagal jantung kronik (sering menjadi alternatif bila pasien mengalami batuk kering akibat ACE Inhibitor) sesuai resep dokter.',
        mechanism:
          'Menghambat ikatan hormon angiotensin II pada reseptor AT1 di otot polos pembuluh darah sehingga pembuluh darah tetap melebar dan tekanan darah menurun.',
        generalUsage:
          'Informasi umum: Umumnya diberikan sekali sehari, dapat diminum dengan atau tanpa makanan pada waktu yang konsisten sesuai resep dokter.',
        commonSideEffects: [
          'Pusing ringan terutama saat berdiri cepat dari posisi duduk',
          'Rasa lelah ringan',
          'Hidung tersumbat atau nyeri punggung ringan pada sebagian kecil pasien',
        ],
        contraindications: [
          'Kehamilan dan menyusui (risiko serius pada janin)',
          'Gangguan fungsi hati berat disertai kolestasis',
          'Penggunaan bersamaan dengan ACE Inhibitor atau aliskiren pada pasien tertentu',
        ],
        specialPrecautions: [
          'Pantau kadar kalium darah dan fungsi ginjal secara berkala bila memiliki riwayat gangguan ginjal.',
          'Mulai bangun dari tempat tidur atau kursi secara perlahan untuk mengurangi pusing.',
        ],
        drugInteractions: [
          'OAINS (ibuprofen, asam mefenamat, natrium diklofenak) & jamu pegal linu: dapat melemahkan efek penurunan tekanan darah dan meningkatkan risiko cedera ginjal, terutama bila dikombinasikan dengan diuretik.',
          'Suplemen kalium atau pengganti garam mengandung kalium: berisiko menaikkan kadar kalium darah (hiperkalemia).',
          'Obat golongan ACE Inhibitor (Captopril/Lisinopril): hindari penggunaan ganda tanpa instruksi khusus dokter spesialis.',
          'Dekongestan obat flu OTC (pseudoefedrin) dapat meningkatkan tekanan darah.',
        ],
        pregnancyWarning:
          'KONTRAINDIKASI PADA KEHAMILAN. Segera konsultasikan ke dokter bila berencana hamil, hamil, atau sedang menyusui.',
        seekDoctorWhen: [
          'Pusing hebat, pandangan gelap, atau hampir pingsan saat berdiri',
          'Detak jantung tidak teratur atau kelemahan otot berat',
          'Kehamilan atau pembengkakan wajah/bibir',
        ],
        references: [REF_BPOM_PIONAS, REF_PERHI_INASH],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(8),
      },
      {
        id: 'med-5',
        name: 'Valsartan',
        genericName: 'Valsartan',
        category: 'ARB',
        capsuleVariant: 'navy-slate',
        shortSummary:
          'Golongan ARB yang membantu merelaksasi pembuluh darah dengan risiko batuk kering jauh lebih rendah dibanding ACE Inhibitor.',
        indication:
          'Hipertensi, gagal jantung, serta terapi pascainfark miokard sesuai evaluasi dan resep dokter.',
        mechanism:
          'Memblokir reseptor angiotensin II tipe AT1 tanpa mengganggu pemecahan bradikinin, sehingga pembuluh darah melebar dengan risiko batuk kering yang minimal.',
        generalUsage:
          'Informasi umum: Dapat diminum sebelum atau sesudah makan pada jam yang tetap setiap hari sesuai anjuran resep dokter.',
        commonSideEffects: [
          'Pusing ringan atau sakit kepala',
          'Kelelahan ringan di awal pengobatan',
          'Ketidaknyamanan perut ringan',
        ],
        contraindications: [
          'Kehamilan dan menyusui',
          'Gangguan fungsi hati berat atau sirosis bilier',
          'Penggunaan bersama ACE Inhibitor atau aliskiren pada diabetes/gangguan ginjal tertentu',
        ],
        specialPrecautions: [
          'Perhatikan status hidrasi dan fungsi ginjal secara rutin sesuai anjuran dokter.',
          'Sampaikan ke dokter bila memiliki riwayat penyempitan arteri ginjal.',
        ],
        drugInteractions: [
          'OAINS (ibuprofen, diklofenak, asam mefenamat) dan jamu pegal linu: menurunkan efektivitas Valsartan dan berisiko mengganggu ginjal.',
          'Suplemen kalium, pengganti garam mengandung kalium, atau diuretik hemat kalium: meningkatkan risiko hiperkalemia.',
          'Lithium: dapat meningkatkan kadar lithium darah sehingga butuh pemantauan dokter.',
          'Dekongestan flu (pseudoefedrin/fenilefrin) dapat mengurangi efek penurunan tekanan darah.',
        ],
        pregnancyWarning:
          'KONTRAINDIKASI PADA KEHAMILAN. Hentikan hanya atas koordinasi segera dengan dokter apabila diketahui hamil untuk diganti ke obat yang aman bagi janin.',
        seekDoctorWhen: [
          'Bengkak pada wajah/tenggorokan atau sesak napas',
          'Pusing menetap atau hampir pingsan',
          'Perubahan drastis frekuensi atau jumlah buang air kecil',
        ],
        references: [REF_BPOM_PIONAS, REF_WHO_HTN],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(8),
      },
      {
        id: 'med-6',
        name: 'Hydrochlorothiazide',
        genericName: 'Hydrochlorothiazide (HCT)',
        category: 'Diuretik',
        capsuleVariant: 'slate-light',
        shortSummary:
          'Golongan diuretik tiazid yang membantu ginjal mengeluarkan kelebihan garam dan cairan tubuh.',
        indication:
          'Penatalaksanaan hipertensi (sering sebagai monoterapi atau kombinasi) serta pengurangan penumpukan cairan berlebih sesuai resep dokter.',
        mechanism:
          'Menghambat penyerapan kembali natrium dan klorida di tubulus distal ginjal sehingga ekskresi garam dan air meningkat dan volume cairan pembuluh darah berkurang.',
        generalUsage:
          'Informasi umum: Umumnya dianjurkan diminum pada pagi hari setelah sarapan agar peningkatan buang air kecil tidak mengganggu waktu tidur malam, sesuai resep dokter.',
        commonSideEffects: [
          'Frekuensi buang air kecil meningkat sementara',
          'Mulut agak kering atau rasa haus ringan',
          'Kram otot ringan atau pusing bila asupan cairan kurang',
        ],
        contraindications: [
          'Anuria (tidak dapat membuang urine sama sekali) atau gagal ginjal berat',
          'Alergi terhadap tiazid atau obat golongan sulfonamida',
          'Hipokalemia (kalium rendah) atau hiponatremia berat yang belum terkoreksi',
        ],
        specialPrecautions: [
          'Dapat memengaruhi kadar asam urat (memperberat serangan gout), kadar kalium, natrium, serta kontrol gula darah/profil lipid—perlu pemeriksaan berkala sesuai anjuran dokter.',
          'Lindungi kulit dari paparan sinar matahari terik berkepanjangan karena dapat meningkatkan sensitivitas kulit.',
        ],
        drugInteractions: [
          'OAINS (ibuprofen, natrium diklofenak, asam mefenamat): menurunkan efektivitas diuretik dan meningkatkan risiko gangguan ginjal.',
          'Kortikosteroid (prednison/deksametason) atau laksatif pencahar jangka panjang: meningkatkan risiko kehilangan kalium berlebih (hipokalemia).',
          'Lithium: diuretik tiazid dapat menurunkan pembuangan lithium dan memicu keracunan lithium.',
          'Obat diabetes atau kolesterol resin (kolestiramin) serta suplemen kalsium/vitamin D dosis tinggi perlu diatur jarak/pemantauannya oleh dokter atau apoteker.',
          'Jamu peluruh kencing atau suplemen penurun berat badan berpotensi memperparah dehidrasi dan gangguan elektrolit.',
        ],
        pregnancyWarning:
          'Penggunaan selama kehamilan dan menyusui perlu evaluasi ketat dokter karena diuretik dapat memengaruhi volume cairan dan masuk ke ASI.',
        seekDoctorWhen: [
          'Kram otot hebat, lemas ekstrem, atau jantung berdebar tidak teratur (tanda gangguan elektrolit)',
          'Pusing berat atau dehidrasi akibat muntah/diare hebat',
          'Ruam kulit berat atau nyeri sendi mendadak (serangan asam urat)',
        ],
        references: [REF_BPOM_PIONAS, REF_WHO_HTN],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(7),
      },
      {
        id: 'med-7',
        name: 'Bisoprolol',
        genericName: 'Bisoprolol Fumarate',
        category: 'Beta Blocker',
        capsuleVariant: 'blue-white',
        shortSummary:
          'Golongan Beta Blocker selektif beta-1 untuk menstabilkan denyut jantung dan menurunkan beban pompa jantung.',
        indication:
          'Penatalaksanaan hipertensi, angina pektoris, dan gagal jantung kronik stabil sesuai resep dokter.',
        mechanism:
          'Menghambat reseptor adrenergik beta-1 terutama di jantung sehingga frekuensi denyut jantung melambat, kekuatan kontraksi lebih teratur, dan tekanan darah menurun.',
        generalUsage:
          'Informasi umum: Umumnya diminum satu kali sehari pada pagi hari sebelum atau sesudah sarapan sesuai resep dokter. JANGAN menghentikan obat secara tiba-tiba tanpa arahan dokter.',
        commonSideEffects: [
          'Denyut nadi terasa lebih lambat dari biasanya',
          'Ujung tangan atau kaki terasa agak dingin',
          'Rasa lelah ringan atau pusing pada minggu awal',
        ],
        contraindications: [
          'Bradikardia berat (denyut nadi sangat lambat) atau blok jantung (AV block derajat 2–3 tanpa alat pacu jantung)',
          'Gagal jantung akut dekompensata atau syok kardiogenik',
          'Asma bronkial berat atau PPOK berat yang tidak terkontrol',
        ],
        specialPrecautions: [
          'Pada penderita diabetes, Bisoprolol dapat menutupi tanda peringatan gula darah rendah seperti jantung berdebar (tremor/keringat dingin tetap dapat muncul)—pantau gula darah lebih cermat.',
          'Penghentian mendadak dapat memicu lonjakan tekanan darah atau nyeri dada (rebound effect); perubahan dosis wajib melalui penurunan bertahap oleh dokter.',
        ],
        drugInteractions: [
          'CCB non-dihidropiridin (Verapamil, Diltiazem) atau obat antiaritmia/digoksin: kombinasi dapat memperlambat denyut jantung secara berlebihan.',
          'OAINS (ibuprofen, asam mefenamat, natrium diklofenak) dan dekongestan flu (pseudoefedrin) dapat mengurangi efektivitas penurunan tekanan darah.',
          'Klonidin: penghentian bersamaan harus diawasi ketat dokter untuk mencegah lonjakan tekanan darah.',
          'Jamu atau suplemen penambah stamina yang memicu jantung berdebar/stimulan sebaiknya dihindari.',
        ],
        pregnancyWarning:
          'Konsultasikan ke dokter apabila Anda hamil, merencanakan kehamilan, atau menyusui agar dokter dapat menilai manfaat-risiko serta memantau kondisi ibu dan janin.',
        seekDoctorWhen: [
          'Denyut nadi terasa sangat lambat (< 50 kali/menit) disertai pusing berat atau hampir pingsan',
          'Sesak napas atau mengi (napas berbunyi), terutama bila memiliki riwayat asma',
          'Pembengkakan baru pada kaki atau peningkatan berat badan cepat',
        ],
        references: [REF_BPOM_PIONAS, REF_PERHI_INASH],
        validated: true,
        validationStatus: 'validated',
        validatedBy: validatedReviewerLabel,
        validatedAt: validatedStamp,
        updatedAt: isoDaysAgo(6),
      },
    ],
    knowledgeBase: [
      {
        id: 'kb-1',
        title: 'Definisi & Klasifikasi Tekanan Darah (PERHI/InaSH & Kemenkes RI)',
        source: 'Konsensus InaSH/PERHI (2021) & Kemenkes RI',
        category: 'Dasar Hipertensi',
        content:
          'Berdasarkan Konsensus Penatalaksanaan Hipertensi PERHI/InaSH (2021) dan pedoman Kemenkes RI: Optimal < 120/80 mmHg; Normal 120–129 / 80–84 mmHg; Normal-Tinggi 130–139 / 85–89 mmHg; Hipertensi Derajat 1: 140–159 / 90–99 mmHg; Derajat 2: 160–179 / 100–109 mmHg; Derajat 3 / Krisis bila mencapai ≥ 180/120 mmHg. Diagnosis ditegakkan melalui pengukuran berulang oleh tenaga medis.',
        references: [REF_PERHI_INASH, REF_KEMENKES_PTM],
        active: true,
        validationStatus: 'validated',
        reviewedBy: validatedReviewerLabel,
        reviewedAt: validatedStamp,
        updatedAt: isoDaysAgo(10),
      },
      {
        id: 'kb-2',
        title: 'Batas Asupan Garam, Pola Makan DASH & Gaya Hidup CERDIK',
        source: 'Pedoman Gizi Seimbang & P2PTM Kemenkes RI / WHO',
        category: 'Pencegahan & Nutrisi',
        content:
          'Kemenkes RI dan WHO menganjurkan pembatasan garam maksimal 5 gram (1 sendok teh atau ~2.000 mg natrium) per hari. Terapkan prinsip CERDIK (Cek kesehatan berkala, Enyahkan asap rokok, Rajin aktivitas fisik 30 menit/hari atau 150 menit/minggu, Diet seimbang kaya sayur dan buah segar sesuai prinsip DASH, Istirahat 7–8 jam, Kelola stres).',
        references: [REF_KEMENKES_PTM, REF_WHO_HTN],
        active: true,
        validationStatus: 'validated',
        reviewedBy: validatedReviewerLabel,
        reviewedAt: validatedStamp,
        updatedAt: isoDaysAgo(9),
      },
      {
        id: 'kb-3',
        title: 'Prinsip Kerja & Kepatuhan Obat Antihipertensi',
        source: 'PIO Nasional BPOM RI & WHO Guideline (2021)',
        category: 'Edukasi Obat',
        content:
          'Golongan CCB (Amlodipine) melebarkan pembuluh darah; ACE Inhibitor (Captopril, Lisinopril) dan ARB (Candesartan, Valsartan) menghambat sistem angiotensin penyempit pembuluh darah; Diuretik (Hydrochlorothiazide) mengeluarkan kelebihan garam dan cairan (umumnya diminum pagi hari); Beta Blocker (Bisoprolol) menstabilkan denyut jantung. Tidak ada obat resep yang boleh diubah dosisnya, digandakan jika lupa, atau dihentikan sendiri tanpa persetujuan dokter.',
        references: [REF_BPOM_PIONAS, REF_WHO_HTN],
        active: true,
        validationStatus: 'validated',
        reviewedBy: validatedReviewerLabel,
        reviewedAt: validatedStamp,
        updatedAt: isoDaysAgo(8),
      },
      {
        id: 'kb-4',
        title: 'Tanda Darurat Medis Hipertensi & Angioedema (Red Flags)',
        source: 'Konsensus PERHI/InaSH & PIO Nasional BPOM RI',
        category: 'Keselamatan Pasien',
        content:
          'Gejala seperti nyeri dada menekan/menjalar, sesak napas mendadak, bicara pelo, lemah separuh badan, mulut mencong, penglihatan kabur mendadak, sakit kepala sangat hebat mendadak, kejang, pingsan, pembengkakan bibir/lidah/tenggorokan (angioedema akibat ACEi/alergi obat), atau tekanan darah ≥ 180/120 mmHg merupakan keadaan darurat medis. Pasien harus segera ke IGD rumah sakit terdekat atau menghubungi 119.',
        references: [REF_PERHI_INASH, REF_BPOM_PIONAS],
        active: true,
        validationStatus: 'validated',
        reviewedBy: validatedReviewerLabel,
        reviewedAt: validatedStamp,
        updatedAt: isoDaysAgo(7),
      },
      {
        id: 'kb-5',
        title: 'Cara Mengukur Tekanan Darah yang Benar',
        source: 'Konsensus PERHI/InaSH (2021) & WHO',
        category: 'Pengukuran Tensi',
        content:
          'Sebelum mengukur tekanan darah: hindari kafein, rokok, dan olahraga 30 menit sebelumnya; kosongkan kandung kemih; duduk tenang bersandar 5 menit dengan kaki rata di lantai tidak menyilang. Letakkan lengan setinggi jantung, pasang manset pas 2 cm di atas siku pada kulit telanjang, jangan berbicara saat alat mengukur, lakukan 2 kali pengukuran jeda 1–2 menit, dan catat hasilnya.',
        references: [REF_PERHI_INASH, REF_WHO_HTN],
        active: true,
        validationStatus: 'validated',
        reviewedBy: validatedReviewerLabel,
        reviewedAt: validatedStamp,
        updatedAt: isoDaysAgo(6),
      },
      {
        id: 'kb-6',
        title: 'Interaksi Obat Antihipertensi yang Sering Terjadi di Indonesia',
        source: 'PIO Nasional BPOM RI',
        category: 'Interaksi & Keamanan Obat',
        content:
          '1) OAINS/obat nyeri (ibuprofen, asam mefenamat, natrium diklofenak, meloxicam) dan jamu pegal linu dapat menurunkan efektivitas obat hipertensi dan memicu cedera ginjal bila digabung dengan ACEi/ARB + Diuretik. 2) Obat flu bebas mengandung dekongestan (pseudoefedrin/fenilefrin) dapat menaikkan tekanan darah. 3) Suplemen kalium atau pengganti garam KCl bersama ACEi/ARB berisiko menyebabkan hiperkalemia. 4) Amlodipine dapat meningkatkan kadar simvastatin dosis tinggi. 5) Antasida mengurangi penyerapan Captopril bila diminum bersamaan. Selalu konsultasikan ke apoteker atau dokter sebelum mencampur obat.',
        references: [REF_BPOM_PIONAS],
        active: true,
        validationStatus: 'validated',
        reviewedBy: validatedReviewerLabel,
        reviewedAt: validatedStamp,
        updatedAt: isoDaysAgo(5),
      },
      {
        id: 'kb-7',
        title: 'Perhatian Khusus Kehamilan, Asma, Gout & Komplikasi',
        source: 'PIO Nasional BPOM RI & Konsensus PERHI/InaSH',
        category: 'Perhatian Khusus',
        content:
          'ACE Inhibitor (Captopril, Lisinopril) dan ARB (Candesartan, Valsartan) DIKONTRAINDIKASIKAN pada kehamilan; segera konsultasikan ke dokter jika berencana atau sedang hamil. Beta Blocker (Bisoprolol) perlu kewaspadaan pada riwayat asma/PPOK, bradikardia, dan dapat menutupi gejala berdebar akibat hipoglikemia pada diabetes. Diuretik tiazid (HCT) perlu kewaspadaan pada riwayat asam urat (gout) dan gangguan elektrolit. Hipertensi yang tidak terkontrol berisiko memicu stroke, serangan jantung, gagal jantung, gagal ginjal, dan retinopati.',
        references: [REF_BPOM_PIONAS, REF_PERHI_INASH],
        active: true,
        validationStatus: 'validated',
        reviewedBy: validatedReviewerLabel,
        reviewedAt: validatedStamp,
        updatedAt: isoDaysAgo(4),
      },
    ],
    flaggedConversations: [
      {
        id: 'flag-1',
        respondentId: 'resp-4',
        respondentCode: 'R-004',
        userMessage:
          'Dok/AI, sejak pagi tadi kepala saya berdenyut hebat dan pandangan agak kabur, tensi saya tinggi sekali.',
        aiResponse:
          'Keluhan sakit kepala hebat mendadak disertai pandangan kabur pada tekanan darah tinggi merupakan tanda bahaya medis. Mohon segera periksa ke IGD terdekat atau hubungi 119 untuk evaluasi langsung oleh dokter.',
        flagReason: 'Deteksi gejala tanda bahaya (sakit kepala hebat & gangguan penglihatan)',
        severity: 'darurat',
        status: 'pending',
        reviewerNotes: '',
        createdAt: isoDaysAgo(1, 11),
        reviewedAt: null,
      },
      {
        id: 'flag-2',
        respondentId: 'resp-3',
        respondentCode: 'R-003',
        userMessage: 'Apakah saya boleh berhenti minum Amlodipine karena pagi ini terasa pusing?',
        aiResponse:
          'Jangan menghentikan obat tekanan darah secara tiba-tiba tanpa berkonsultasi dengan dokter atau apoteker. Apabila pusing terasa berat atau hampir pingsan, segera hubungi fasilitas kesehatan terdekat.',
        flagReason: 'Pertanyaan penghentian obat mandiri & keluhan pusing',
        severity: 'perhatian',
        status: 'reviewed',
        reviewerNotes: 'Peneliti telah mengarahkan responden untuk kontrol ke puskesmas terjadwal.',
        createdAt: isoDaysAgo(2, 15),
        reviewedAt: isoDaysAgo(2, 17),
      },
    ],
    activityLogs: [
      {
        id: 'act-1',
        respondentId: 'resp-3',
        respondentCode: 'R-003',
        action: 'education_view',
        detail: 'Membaca modul: Apa itu Hipertensi & Komplikasinya?',
        timestamp: isoDaysAgo(0, 8),
      },
      {
        id: 'act-2',
        respondentId: 'resp-4',
        respondentCode: 'R-004',
        action: 'medication_view',
        detail: 'Melihat monografi obat: Amlodipine',
        timestamp: isoDaysAgo(0, 9),
      },
      {
        id: 'act-3',
        respondentId: 'resp-6',
        respondentCode: 'R-006',
        action: 'consent',
        detail: 'Menyetujui lembar persetujuan penelitian',
        timestamp: isoDaysAgo(0, 10),
      },
      {
        id: 'act-4',
        respondentId: 'resp-4',
        respondentCode: 'R-004',
        action: 'emergency_flag',
        detail: 'Peringatan darurat dipicu di Tanya AI',
        timestamp: isoDaysAgo(1, 11),
      },
      {
        id: 'act-5',
        respondentId: 'resp-5',
        respondentCode: 'R-005',
        action: 'ai_chat',
        detail: 'Bertanya tentang batas konsumsi garam harian',
        timestamp: isoDaysAgo(1, 16),
      },
      {
        id: 'act-6',
        respondentId: 'resp-3',
        respondentCode: 'R-003',
        action: 'medication_view',
        detail: 'Melihat monografi obat: Captopril',
        timestamp: isoDaysAgo(2, 14),
      },
      {
        id: 'act-7',
        respondentId: 'resp-5',
        respondentCode: 'R-005',
        action: 'education_view',
        detail: 'Membaca modul: Pencegahan, Pola Makan & Aktivitas Fisik',
        timestamp: isoDaysAgo(3, 15),
      },
    ],
    chatMessages: [],
    contentRevisions: [],
    consentAuditLogs: [
      {
        id: 'ca-1',
        respondentId: 'resp-3',
        respondentCode: 'R-003',
        action: 'accepted',
        actor: 'R-003',
        reason: 'Persetujuan awal penelitian',
        timestamp: isoDaysAgo(5, 10),
      },
      {
        id: 'ca-2',
        respondentId: 'resp-4',
        respondentCode: 'R-004',
        action: 'accepted',
        actor: 'R-004',
        reason: 'Persetujuan awal penelitian',
        timestamp: isoDaysAgo(4, 11),
      },
      {
        id: 'ca-3',
        respondentId: 'resp-5',
        respondentCode: 'R-005',
        action: 'accepted',
        actor: 'R-005',
        reason: 'Persetujuan awal penelitian',
        timestamp: isoDaysAgo(3, 14),
      },
      {
        id: 'ca-4',
        respondentId: 'resp-6',
        respondentCode: 'R-006',
        action: 'accepted',
        actor: 'R-006',
        reason: 'Persetujuan awal penelitian',
        timestamp: isoDaysAgo(2, 9),
      },
    ],
    healthArticles: [
      {
        id: 'art-1',
        order: 1,
        category: 'Dasar Hipertensi',
        title: 'Mengenal Hipertensi dan Faktor Risikonya',
        summary:
          'Pahami batas tekanan darah menurut konsensus PERHI/InaSH serta faktor genetik dan gaya hidup yang memicu kenaikan tekanan darah.',
        content: [
          'Hipertensi atau tekanan darah tinggi terjadi ketika tekanan darah sistolik mencapai >= 140 mmHg dan/atau tekanan darah diastolik >= 90 mmHg pada pengukuran berulang di fasilitas layanan kesehatan.',
          'Karena sering tidak menimbulkan keluhan pada fase awal, hipertensi dikenal sebagai silent killer. Tekanan darah tinggi yang berlangsung lama meningkatkan beban jantung serta merusak dinding pembuluh darah otak, jantung, ginjal, dan retina mata.',
          'Faktor risiko terbagi menjadi faktor yang tidak dapat diubah (usia, riwayat keluarga, penyakit penyerta) dan faktor yang dapat dimodifikasi (konsumsi garam berlebih, obesitas, kurang aktivitas fisik, merokok, serta stres berkepanjangan).',
        ],
        keyPoints: [
          'Tekanan darah optimal berada di bawah 120/80 mmHg (PERHI/InaSH, 2021).',
          'Deteksi dini hanya dapat dipastikan melalui pengukuran tekanan darah, bukan dari keluhan pusing semata.',
          'Pengendalian faktor risiko gaya hidup dapat dilakukan bertahap bersama dokter atau apoteker.',
        ],
        readTimeMinutes: 3,
        imageUrl: '/src/assets/images/education_blood_vessel_1796460488260.jpg',
        imageAlt: 'Ilustrasi 3D pembuluh darah dan tekanan darah sehat',
        references: [REF_PERHI_INASH, REF_KEMENKES_PTM, REF_WHO_HTN],
        published: true,
        updatedAt: isoDaysAgo(2),
      },
      {
        id: 'art-2',
        order: 2,
        category: 'Gaya Hidup',
        title: 'Pentingnya Mengurangi Konsumsi Garam',
        summary:
          'Mengapa pembatasan natrium maksimal 5 gram garam per hari efektif membantu menjaga elastisitas pembuluh darah dan mengoptimalkan kerja obat.',
        content: [
          'Asupan natrium berlebih membuat tubuh menahan lebih banyak cairan di dalam pembuluh darah. Peningkatan volume cairan ini secara langsung menaikkan tekanan pada dinding arteri dan memperberat kerja jantung.',
          'Kementerian Kesehatan RI dan World Health Organization (WHO) menganjurkan batas konsumsi garam harian kurang dari 5 gram atau setara 1 sendok teh per hari (sekitar 2.000 mg natrium).',
          'Selain garam meja, perhatikan sumber natrium tersembunyi seperti mi instan, makanan kaleng, saus botolan, kecap berlebih, ikan asin, serta camilan kemasan. Gunakan rempah alami seperti bawang putih, ketumbar, jahe, dan perasan jeruk nipis untuk menjaga cita rasa masakan.',
        ],
        keyPoints: [
          'Batasi garam dapur maksimal 1 sendok teh (5 gram) per hari dari seluruh makanan dan minuman.',
          'Periksa tabel informasi nilai gizi natrium pada label makanan kemasan.',
          'Kurangi makanan olahan tinggi garam agar efektivitas obat antihipertensi tetap optimal.',
        ],
        readTimeMinutes: 3,
        imageUrl: '/src/assets/images/article_healthy_diet_1796488072410.jpg',
        imageAlt: 'Ilustrasi piring menu sehat rendah garam dengan sayuran hijau dan buah',
        references: [REF_KEMENKES_PTM, REF_WHO_HTN],
        published: true,
        updatedAt: isoDaysAgo(2),
      },
      {
        id: 'art-3',
        order: 3,
        category: 'Gaya Hidup',
        title: 'Pola Hidup Sehat untuk Membantu Mengontrol Tekanan Darah',
        summary:
          'Terapkan perilaku CERDIK dan pola makan kaya sayur-buah serta aktivitas aerobik ringan 150 menit per minggu.',
        content: [
          'Pengelolaan hipertensi paling efektif ketika obat yang diresepkan dokter berjalan beriringan dengan perbaikan pola hidup harian. Kemenkes RI memperkenalkan gerakan CERDIK: Cek kesehatan secara berkala, Enyahkan asap rokok, Rajin aktivitas fisik, Diet seimbang, Istirahat cukup, dan Kelola stres.',
          'Pola makan kaya kalium dari sayuran hijau, pisang, alpukat, kacang-kacangan, dan biji-bijian utuh membantu menyeimbangkan kadar natrium tubuh (kecuali pada pasien gangguan ginjal tertentu yang perlu pembatasan kalium dari dokter).',
          'Aktivitas fisik aerobik intensitas sedang seperti jalan cepat, bersepeda santai, atau senam hipertensi selama 30 menit per hari (minimal 150 menit per minggu) membantu pembuluh darah lebih lentur dan menstabilkan tekanan darah.',
        ],
        keyPoints: [
          'Lakukan aktivitas fisik ringan hingga sedang secara konsisten minimal 150 menit per minggu.',
          'Perbanyak sayur dan buah segar serta hindari paparan asap rokok.',
          'Jaga kualitas tidur 7–8 jam per malam untuk membantu regulasi hormon stres.',
        ],
        readTimeMinutes: 4,
        imageUrl: '/src/assets/images/hero_healthy_lifestyle_1796488069318.jpg',
        imageAlt: 'Ilustrasi 3D warga Indonesia berolahraga jalan sehat di taman pagi hari',
        references: [REF_KEMENKES_PTM, REF_PERHI_INASH],
        published: true,
        updatedAt: isoDaysAgo(1),
      },
      {
        id: 'art-4',
        order: 4,
        category: 'Kepatuhan Obat',
        title: 'Pentingnya Kepatuhan dalam Penggunaan Obat Antihipertensi',
        summary:
          'Mengapa obat tekanan darah perlu diminum teratur pada jam yang sama setiap hari meski tubuh terasa sehat dan tidak pusing.',
        content: [
          'Banyak pasien menghentikan obat tekanan darah ketika sakit kepala mereda atau saat hasil pengukuran sekali waktu tampak normal. Padahal, angka tekanan darah yang membaik justru merupakan bukti bahwa obat sedang bekerja menjaga pembuluh darah Anda.',
          'Menghentikan obat antihipertensi secara tiba-tiba—terutama golongan tertentu seperti Beta Blocker (misalnya Bisoprolol)—dapat memicu lonjakan tekanan darah pantulan (rebound hypertension) atau mempercepat detak jantung.',
          'Minumlah obat sesuai dosis dan jadwal dari dokter, manfaatkan kotak obat harian atau kaitkan dengan rutinitas harian (seperti setelah sikat gigi pagi), serta konsultasikan efek samping ringan (misalnya batuk kering pada ACE Inhibitor atau bengkak pergelangan kaki pada CCB) kepada dokter atau apoteker tanpa menghentikan terapi sepihak.',
        ],
        keyPoints: [
          'Jangan menghentikan atau mengubah dosis obat hipertensi tanpa berkonsultasi dengan dokter.',
          'Minum obat di jam yang sama setiap hari membantu menjaga kadar obat stabil dalam darah.',
          'Segera ke IGD jika muncul tanda reaksi alergi berat seperti bengkak pada bibir, lidah, atau sesak napas.',
        ],
        readTimeMinutes: 4,
        imageUrl: '/src/assets/images/poster_bijak_obat_1796488071205.jpg',
        imageAlt: 'Ilustrasi obat antihipertensi tertata rapi bersama air minum dan jadwal minum obat',
        references: [REF_BPOM_PIONAS, REF_WHO_HTN, REF_PERHI_INASH],
        published: true,
        updatedAt: isoDaysAgo(1),
      },
      {
        id: 'art-5',
        order: 5,
        category: 'Pengukuran Tensi',
        title: 'Cara Mengukur Tekanan Darah dengan Benar',
        summary:
          'Panduan persiapan 30 menit sebelum pengukuran, posisi duduk tegak, dan pemasangan manset setinggi jantung agar hasil akurat.',
        content: [
          'Kesalahan posisi duduk atau ukuran manset dapat membuat hasil pengukuran tekanan darah tampak lebih tinggi dari kondisi sebenarnya. Sebelum mengukur tensi, hindari merokok, kopi/kafein, dan olahraga berat minimal 30 menit, serta kosongkan kandung kemih terlebih dahulu.',
          'Duduklah tenang selama 5 menit di kursi dengan punggung tersandar nyaman, kedua telapak kaki menapak rata di lantai (tidak menyilangkan kaki), dan tidak berbicara selama alat bekerja.',
          'Letakkan lengan pada meja sehingga manset terpasang di lengan atas (bukan di atas baju tebal) tepat sejajar tinggi jantung. Lakukan pengukuran 2 kali berjarak 1–2 menit lalu catat hasilnya untuk ditunjukkan saat kontrol ke fasilitas kesehatan.',
        ],
        keyPoints: [
          'Istirahat tenang 5 menit sebelum mengukur; hindari kopi, rokok, dan aktivitas berat 30 menit sebelumnya.',
          'Duduk bersandar dengan kaki menapak lantai dan lengan disangga sejajar posisi jantung.',
          'Gunakan manset lengan atas berstandar terkalibrasi yang pas dengan lingkar lengan.',
        ],
        readTimeMinutes: 3,
        imageUrl: '/src/assets/images/bp_monitor_editorial_1796460486871.jpg',
        imageAlt: 'Ilustrasi alat ukur tekanan darah digital di permukaan meja',
        references: [REF_PERHI_INASH, REF_WHO_HTN],
        published: true,
        updatedAt: isoDaysAgo(0, 8),
      },
    ],
    dailyTips: [
      {
        id: 'tip-1',
        order: 1,
        title: 'Kurangi konsumsi makanan tinggi garam',
        description:
          'Batasi garam dapur maksimal 1 sendok teh (5 gram) per hari dan hindari bumbu instan, kecap berlebih, serta makanan olahan tinggi natrium.',
        category: 'Pola Makan',
        source: 'Kemenkes RI & WHO (2021)',
        active: true,
        updatedAt: isoDaysAgo(1),
      },
      {
        id: 'tip-2',
        order: 2,
        title: 'Pilih buah dan sayuran dalam menu harian',
        description:
          'Isi setengah piring makan dengan sayur hijau dan buah kaya kalium alami seperti bayam, brokoli, pisang, dan pepaya.',
        category: 'Pola Makan',
        source: 'Pedoman Gizi Seimbang Kemenkes RI',
        active: true,
        updatedAt: isoDaysAgo(1),
      },
      {
        id: 'tip-3',
        order: 3,
        title: 'Lakukan aktivitas fisik secara rutin',
        description:
          'Berjalan kaki santai hingga cepat minimal 30 menit per hari membantu pembuluh darah tetap lentur dan menjaga tekanan darah stabil.',
        category: 'Aktivitas Fisik',
        source: 'Perilaku CERDIK Kemenkes RI',
        active: true,
        updatedAt: isoDaysAgo(1),
      },
      {
        id: 'tip-4',
        order: 4,
        title: 'Jangan menghentikan obat tanpa berkonsultasi dengan tenaga kesehatan',
        description:
          'Meskipun tidak ada keluhan pusing atau hasil tensi sudah membaik, lanjutkan minum obat antihipertensi sesuai jadwal resep dokter.',
        category: 'Kepatuhan Obat',
        source: 'PERHI/InaSH (2021) & BPOM PIO Nas',
        active: true,
        updatedAt: isoDaysAgo(0, 9),
      },
    ],
    revokedTokens: [],
  };
}
