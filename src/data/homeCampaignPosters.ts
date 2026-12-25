import type { DailyHealthTip, HealthArticle, ScientificReference } from '../types';

import posterHipertensiAnatomiImg from '../assets/images/poster_hipertensi_anatomi_1796722121700.jpg';
import posterLangkahCerdikImg from '../assets/images/poster_langkah_cerdik_1796722121832.jpg';
import posterTerapiAmanImg from '../assets/images/poster_terapi_aman_1796722121577.jpg';
import posterUkurTensiTepatImg from '../assets/images/poster_ukur_tensi_tepat_1796722121637.jpg';
import heroDiversePatientsImg from '../assets/images/hero_diverse_patients_1796460486469.jpg';
import patientMiddleAgedCoupleImg from '../assets/images/patient_middle_aged_couple_1796460489193.jpg';
import educationBloodVesselImg from '../assets/images/education_blood_vessel_1796460488260.jpg';
import articleHealthyDietImg from '../assets/images/article_healthy_diet_1796488072410.jpg';
import heroHealthyLifestyleImg from '../assets/images/hero_healthy_lifestyle_1796488069318.jpg';
import posterBijakObatImg from '../assets/images/poster_bijak_obat_1796488071205.jpg';
import bpMonitorEditorialImg from '../assets/images/bp_monitor_editorial_1796460486871.jpg';

export interface CampaignPosterItem {
  id: string;
  editionLabel: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  imageAlt: string;
  filenameSlug: string;
  layoutVariant:
    | 'threshold'
    | 'five-steps'
    | 'medication-guard'
    | 'measurement-guide'
    | 'onboarding-guide'
    | 'emergency-signs';
  diagramMetrics: Array<{
    label: string;
    value: string;
    caption: string;
  }>;
  highlights: Array<{
    heading: string;
    text: string;
  }>;
  fullExplanation: string[];
  practicalChecklist: string[];
  references: ScientificReference[];
}

export const TENSICARE_SOCIALS = {
  instagramUrl: 'https://instagram.com/tensicare.id',
  instagramLabel: '@tensicare.id',
  email: 'edukasi@tensicare.id',
};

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

const REF_PERHI = makeRef(
  'ref-perhi-inash',
  'Konsensus Penatalaksanaan Hipertensi',
  'Perhimpunan Dokter Hipertensi Indonesia (PERHI / InaSH)',
  2021,
  'https://www.inash.or.id'
);

const REF_KEMENKES = makeRef(
  'ref-kemenkes-ptm',
  'Pedoman Teknis Penemuan dan Tatalaksana Hipertensi & Perilaku CERDIK',
  'Kementerian Kesehatan Republik Indonesia (Direktorat P2PTM)',
  2019,
  'https://p2ptm.kemkes.go.id'
);

const REF_WHO = makeRef(
  'ref-who-htn',
  'Guideline for the pharmacological treatment of hypertension in adults',
  'World Health Organization (WHO)',
  2021,
  'https://www.who.int/publications/i/item/9789240033986'
);

const REF_BPOM = makeRef(
  'ref-bpom-pionas',
  'Pusat Informasi Obat Nasional (PIO Nas) — Monografi Obat Kardiovaskular',
  'Badan Pengawas Obat dan Makanan Republik Indonesia (BPOM RI)',
  2023,
  'https://pionas.pom.go.id'
);

export const CAMPAIGN_POSTERS: CampaignPosterItem[] = [
  {
    id: 'poster-1',
    editionLabel: 'Seri 01 · Dasar Hipertensi',
    title: 'Kenali Angka Tensi Anda',
    subtitle:
      'Batas optimal <120/80 mmHg hingga diagnosis hipertensi >=140/90 mmHg menurut PERHI/InaSH.',
    imageUrl: posterHipertensiAnatomiImg,
    imageAlt: 'Poster edukasi anatomi tekanan darah tinggi pada pembuluh darah',
    filenameSlug: 'Kenali_Angka_Tensi',
    layoutVariant: 'threshold',
    diagramMetrics: [
      { label: 'Optimal', value: '<120/80', caption: 'mmHg' },
      { label: 'Normal-Tinggi', value: '130–139', caption: 'Sistolik mmHg' },
      { label: 'Hipertensi', value: '>=140/90', caption: 'Ukur Ulang' },
    ],
    highlights: [
      {
        heading: 'Sering Tanpa Gejala',
        text: 'Banyak penderita tidak merasa pusing meski tekanan darah tinggi diam-diam membebani jantung dan ginjal.',
      },
      {
        heading: 'Ukur Berkala',
        text: 'Pastikan hasil lewat dua kali pengukuran berjarak 1–2 menit saat kondisi tubuh tenang.',
      },
      {
        heading: 'Lindungi Organ Target',
        text: 'Tensi terkendali menurunkan risiko stroke, serangan jantung, gagal jantung, dan gagal ginjal kronik.',
      },
      {
        heading: 'Kombinasi Gaya Hidup & Obat',
        text: 'Pengaturan garam, aktivitas rutin, dan obat dokter bekerja paling optimal saat dijalankan bersama.',
      },
    ],
    fullExplanation: [
      'Tekanan darah diukur dalam dua angka: sistolik (saat jantung memompa) dan diastolik (saat jantung berelaksasi).',
      'Diagnosis hipertensi menurut konsensus PERHI/InaSH 2021 ditegakkan bila tekanan darah klinik berulang mencapai >=140/90 mmHg.',
      'Pemantauan rutin di rumah (HBPM) membantu dokter mengevaluasi respons obat harian Anda dengan lebih akurat.',
    ],
    practicalChecklist: [
      'Catat hasil tensi pagi dan malam di menu Pantau Obat.',
      'Jangan berhenti memeriksa tensi hanya karena tidak merasa sakit kepala.',
      'Bawa catatan tensi 7 hari terakhir saat kontrol ke puskesmas atau dokter.',
    ],
    references: [REF_PERHI, REF_KEMENKES, REF_WHO],
  },
  {
    id: 'poster-2',
    editionLabel: 'Seri 02 · Perilaku CERDIK & DASH',
    title: 'Kendalikan dengan Gaya Hidup Sehat',
    subtitle:
      'Batasi garam <=1 sendok teh/hari, aktif bergerak, dan hindari paparan asap rokok.',
    imageUrl: posterLangkahCerdikImg,
    imageAlt: 'Poster edukasi lima langkah CERDIK dan pola makan rendah garam',
    filenameSlug: 'Langkah_CERDIK_DASH',
    layoutVariant: 'five-steps',
    diagramMetrics: [
      { label: 'Batas Garam', value: '<=5 g', caption: '1 sdt/hari' },
      { label: 'Gerak Aktif', value: '150 mnt', caption: 'per minggu' },
      { label: 'Tidur Cukup', value: '7–8 jam', caption: 'per malam' },
    ],
    highlights: [
      {
        heading: 'Kurangi Natrium Tersembunyi',
        text: 'Waspadai mi instan, saus kemasan, kecap berlebih, dan ikan asin; gunakan bumbu rempah alami.',
      },
      {
        heading: 'Piring Gizi Seimbang (DASH)',
        text: 'Perbanyak sayur hijau, buah kaya kalium alami, protein rendah lemak, serta biji-bijian utuh.',
      },
      {
        heading: 'Aktivitas Aerobik Ringan',
        text: 'Jalan santai cepat 30 menit sehari membantu melenturkan pembuluh darah secara alami.',
      },
      {
        heading: 'Kelola Stres & Stop Rokok',
        text: 'Nikotin mempersempit pembuluh darah dan langsung menaikkan beban jantung.',
      },
    ],
    fullExplanation: [
      'Kementerian Kesehatan RI dan WHO menganjurkan asupan garam harian maksimal 5 gram atau setara 2.000 mg natrium.',
      'Diet DASH (Dietary Approaches to Stop Hypertension) terbukti menurunkan tekanan sistolik secara bermakna bila diterapkan konsisten.',
    ],
    practicalChecklist: [
      'Kurangi tambahan garam dapur dan penyedap saat memasak di rumah.',
      'Jadwalkan jalan pagi 30 menit minimal 5 hari dalam seminggu.',
      'Pastikan tidur malam teratur dan hindari merokok di lingkungan keluarga.',
    ],
    references: [REF_KEMENKES, REF_WHO],
  },
  {
    id: 'poster-3',
    editionLabel: 'Seri 03 · Keamanan Obat',
    title: 'Minum Obat Teratur, Jangan Putus Sepihak',
    subtitle:
      'Tekanan darah yang membaik adalah bukti obat bekerja menjaga organ tubuh Anda.',
    imageUrl: posterTerapiAmanImg,
    imageAlt: 'Poster edukasi keamanan dan kepatuhan terapi obat antihipertensi',
    filenameSlug: 'Terapi_Aman_Teratur',
    layoutVariant: 'medication-guard',
    diagramMetrics: [
      { label: 'Jadwal Minum', value: 'Sama', caption: 'jam tiap hari' },
      { label: 'Lupa Dosis', value: 'Jangan', caption: 'digandakan' },
      { label: 'Obat Warung', value: 'Tanya', caption: 'Apoteker' },
    ],
    highlights: [
      {
        heading: 'Tetap Minum Saat Tensi Normal',
        text: 'Menghentikan obat mendadak dapat memicu lonjakan tekanan darah pantulan (rebound).',
      },
      {
        heading: 'Jangan Gandakan Dosis',
        text: 'Jika lupa dan sudah dekat jadwal berikutnya, lewati dosis yang terlewat lalu lanjut jadwal normal.',
      },
      {
        heading: 'Hati-hati Obat Nyeri & Flu',
        text: 'Obat antinyeri OAINS (ibuprofen, diklofenak) dan dekongestan flu dapat menaikkan tensi.',
      },
      {
        heading: 'Konsultasikan Efek Samping',
        text: 'Batuk kering atau bengkak kaki ringan dapat didiskusikan dengan dokter untuk penyesuaian aman.',
      },
    ],
    fullExplanation: [
      'Obat antihipertensi bekerja menstabilkan tekanan pembuluh darah sepanjang 24 jam bila diminum pada jam yang konsisten.',
      'Selalu informasikan kepada dokter atau apoteker bila hendak memakai obat bebas, suplemen, atau jamu herbal.',
    ],
    practicalChecklist: [
      'Aktifkan pengingat alarm obat di menu Pantau Obat TensiCare.',
      'Simpan stok obat minimal untuk 7 hari agar tidak terputus di akhir pekan.',
      'Tanyakan keamanan obat bebas kepada apoteker sebelum diminum.',
    ],
    references: [REF_BPOM, REF_PERHI, REF_WHO],
  },
  {
    id: 'poster-4',
    editionLabel: 'Seri 04 · Prosedur Ukur Tensi',
    title: 'Cara Mengukur Tensi di Rumah dengan Benar',
    subtitle:
      'Posisi duduk bersandar, kaki menapak lantai, dan manset sejajar jantung menghasilkan angka akurat.',
    imageUrl: posterUkurTensiTepatImg,
    imageAlt: 'Poster panduan cara mengukur tekanan darah mandiri yang tepat',
    filenameSlug: 'Cara_Ukur_Tensi_Benar',
    layoutVariant: 'measurement-guide',
    diagramMetrics: [
      { label: 'Istirahat', value: '5 mnt', caption: 'sebelum ukur' },
      { label: 'Jeda Kopi', value: '30 mnt', caption: '& tanpa rokok' },
      { label: 'Ulangi', value: '2x', caption: 'jeda 1–2 menit' },
    ],
    highlights: [
      {
        heading: 'Persiapan 30 Menit Sebelumnya',
        text: 'Hindari kopi, teh kental, merokok, olahraga berat, dan kosongkan kandung kemih lebih dulu.',
      },
      {
        heading: 'Posisi Duduk Santai',
        text: 'Punggung bersandar nyaman, kedua telapak kaki rata di lantai tanpa menyilangkan kaki.',
      },
      {
        heading: 'Posisi Manset Tepat',
        text: 'Pasang manset langsung pada kulit lengan atas (bukan di atas pakaian tebal) setinggi jantung.',
      },
      {
        heading: 'Tenang Tanpa Berbicara',
        text: 'Diam tenang saat manset memompa dan catat rata-rata dari 2 kali pengukuran.',
      },
    ],
    fullExplanation: [
      'Kesalahan posisi duduk atau lengan menggantung dapat membuat angka sistolik tercatat 5–15 mmHg lebih tinggi.',
      'Gunakan tensimeter lengan atas digital yang terkalibrasi secara berkala.',
    ],
    practicalChecklist: [
      'Duduk diam 5 menit sebelum menekan tombol Start pada tensimeter.',
      'Sangga lengan dengan meja agar rileks setinggi jantung.',
      'Catat nilai sistolik, diastolik, dan denyut nadi pada logbook TensiCare.',
    ],
    references: [REF_PERHI, REF_WHO],
  },
  {
    id: 'poster-5',
    editionLabel: 'Seri 05 · Panduan Fitur Pasien',
    title: 'Langkah Mudah Menggunakan TensiCare',
    subtitle:
      'Belajar modul bergambar, cek katalog obat 3D, pasang alarm minum obat, dan tanya asisten AI.',
    imageUrl: heroDiversePatientsImg,
    imageAlt: 'Poster panduan singkat fitur aplikasi TensiCare untuk pasien dan keluarga',
    filenameSlug: 'Panduan_Aplikasi_TensiCare',
    layoutVariant: 'onboarding-guide',
    diagramMetrics: [
      { label: 'Edukasi', value: '8 Bab', caption: 'Buku Bergambar' },
      { label: 'Katalog Obat', value: '9 Obat', caption: 'Visual 3D' },
      { label: 'Pantau Obat', value: 'Alarm', caption: '& Logbook HBPM' },
    ],
    highlights: [
      {
        heading: 'Aktifkan Mode Ramah Lansia',
        text: 'Perbesar huruf dan aktifkan fitur suara pembaca bahasa Indonesia kapan saja dari menu atas.',
      },
      {
        heading: 'Baca Buku Edukasi & Kuis',
        text: 'Pahami materi hipertensi bertahap beserta ilustrasi klinis dan kuis pemahaman.',
      },
      {
        heading: 'Pasang Alarm Minum Obat',
        text: 'Atur jadwal pagi, siang, dan malam serta ekspor ringkasan kontrol dokter.',
      },
    ],
    fullExplanation: [
      'TensiCare dapat diakses pasien dengan akun peneliti maupun keluarga secara fleksibel dari ponsel atau komputer.',
      'Semua panduan disusun berdasarkan rujukan resmi Kemenkes RI, PERHI/InaSH, WHO, dan BPOM PIO Nas.',
    ],
    practicalChecklist: [
      'Gunakan tombol Dengarkan (suara) bila lebih nyaman mendengar daripada membaca.',
      'Bagikan ringkasan obat dan tensi ke keluarga lewat WhatsApp dengan sekali klik.',
    ],
    references: [REF_KEMENKES, REF_PERHI],
  },
  {
    id: 'poster-6',
    editionLabel: 'Seri 06 · Tanda Bahaya IGD',
    title: 'Kapan Harus Segera ke IGD atau Hubungi 119',
    subtitle:
      'Jangan tunggu gejala mereda jika tensi >=180/120 mmHg atau muncul tanda gangguan organ.',
    imageUrl: patientMiddleAgedCoupleImg,
    imageAlt: 'Poster kewaspadaan tanda bahaya hipertensi darurat',
    filenameSlug: 'Tanda_Bahaya_IGD_119',
    layoutVariant: 'emergency-signs',
    diagramMetrics: [
      { label: 'Krisis Tensi', value: '>=180/120', caption: 'mmHg' },
      { label: 'Layanan Darurat', value: '119', caption: 'atau IGD' },
      { label: 'Tindakan', value: 'Segera', caption: 'Jangan Tunggu' },
    ],
    highlights: [
      {
        heading: 'Nyeri Dada & Sesak Napas',
        text: 'Rasa tertekan di dada yang menjalar ke lengan/punggung atau sesak mendadak.',
      },
      {
        heading: 'Gejala Stroke Mendadak',
        text: 'Wajah mencong, lemah sebelah anggota gerak, bicara pelo, atau penglihatan kabur tiba-tiba.',
      },
      {
        heading: 'Reaksi Alergi Berat (Angioedema)',
        text: 'Bengkak mendadak di bibir, lidah, atau tenggorokan setelah minum obat golongan ACE Inhibitor.',
      },
    ],
    fullExplanation: [
      'Lonjakan tekanan darah >=180/120 mmHg yang disertai gejala organ target adalah kegawatdaruratan medis.',
      'Segera ke Instalasi Gawat Darurat terdekat dan bawa daftar obat yang sedang dikonsumsi.',
    ],
    practicalChecklist: [
      'Simpan nomor darurat 119 dan kontak keluarga dekat di ponsel.',
      'Bawa catatan jadwal obat TensiCare saat menuju IGD.',
    ],
    references: [REF_PERHI, REF_WHO],
  },
];

export const FALLBACK_ARTICLES: HealthArticle[] = [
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
    imageUrl: educationBloodVesselImg,
    imageAlt: 'Ilustrasi 3D pembuluh darah dan tekanan darah sehat',
    references: [REF_PERHI, REF_KEMENKES, REF_WHO],
    published: true,
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
  {
    id: 'art-2',
    order: 2,
    category: 'Gaya Hidup',
    title: 'Mengurangi Garam Membantu Menurunkan Tekanan Darah',
    summary:
      'Batas konsumsi garam harian maksimal 5 gram (1 sendok teh) dan cara mengenali natrium tersembunyi pada makanan sehari-hari.',
    content: [
      'Konsumsi natrium berlebih membuat tubuh menahan cairan lebih banyak sehingga volume darah meningkat dan langsung menaikkan tekanan pada dinding arteri.',
      'Kementerian Kesehatan RI dan WHO menganjurkan batas konsumsi garam harian kurang dari 5 gram atau setara 1 sendok teh per hari (sekitar 2.000 mg natrium).',
      'Perhatikan sumber natrium tersembunyi seperti mi instan, makanan kaleng, saus botolan, kecap berlebih, dan ikan asin. Gunakan rempah alami untuk menjaga cita rasa masakan.',
    ],
    keyPoints: [
      'Batasi garam dapur maksimal 1 sendok teh (5 gram) per hari dari seluruh makanan dan minuman.',
      'Periksa tabel informasi nilai gizi natrium pada label makanan kemasan.',
      'Kurangi makanan olahan tinggi garam agar efektivitas obat antihipertensi tetap optimal.',
    ],
    readTimeMinutes: 3,
    imageUrl: articleHealthyDietImg,
    imageAlt: 'Ilustrasi piring menu sehat rendah garam dengan sayuran hijau dan buah',
    references: [REF_KEMENKES, REF_WHO],
    published: true,
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
  {
    id: 'art-3',
    order: 3,
    category: 'Gaya Hidup',
    title: 'Pola Hidup Sehat untuk Membantu Mengontrol Tekanan Darah',
    summary:
      'Terapkan perilaku CERDIK dan pola makan kaya sayur-buah serta aktivitas aerobik ringan 150 menit per minggu.',
    content: [
      'Pengelolaan hipertensi paling efektif ketika obat yang diresepkan dokter berjalan beriringan dengan perbaikan pola hidup harian melalui gerakan CERDIK Kemenkes RI.',
      'Pola makan kaya kalium dari sayuran hijau, pisang, alpukat, kacang-kacangan, dan biji-bijian utuh membantu menyeimbangkan kadar natrium tubuh.',
      'Aktivitas fisik aerobik intensitas sedang selama 30 menit per hari (minimal 150 menit per minggu) membantu pembuluh darah lebih lentur dan menstabilkan tekanan darah.',
    ],
    keyPoints: [
      'Lakukan aktivitas fisik ringan hingga sedang secara konsisten minimal 150 menit per minggu.',
      'Perbanyak sayur dan buah segar serta hindari paparan asap rokok.',
      'Jaga kualitas tidur 7–8 jam per malam untuk membantu regulasi hormon stres.',
    ],
    readTimeMinutes: 4,
    imageUrl: heroHealthyLifestyleImg,
    imageAlt: 'Ilustrasi 3D warga Indonesia berolahraga jalan sehat di taman pagi hari',
    references: [REF_KEMENKES, REF_PERHI],
    published: true,
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
  {
    id: 'art-4',
    order: 4,
    category: 'Kepatuhan Obat',
    title: 'Pentingnya Kepatuhan dalam Penggunaan Obat Antihipertensi',
    summary:
      'Mengapa obat tekanan darah perlu diminum teratur pada jam yang sama setiap hari meski tubuh terasa sehat dan tidak pusing.',
    content: [
      'Banyak pasien menghentikan obat tekanan darah ketika sakit kepala mereda atau saat hasil pengukuran tampak normal. Padahal, angka yang membaik justru bukti obat sedang bekerja.',
      'Menghentikan obat antihipertensi secara tiba-tiba dapat memicu lonjakan tekanan darah pantulan (rebound hypertension) atau mempercepat detak jantung.',
      'Minumlah obat sesuai dosis dan jadwal dari dokter, serta konsultasikan efek samping ringan kepada dokter atau apoteker tanpa menghentikan terapi sepihak.',
    ],
    keyPoints: [
      'Jangan menghentikan atau mengubah dosis obat hipertensi tanpa berkonsultasi dengan dokter.',
      'Minum obat di jam yang sama setiap hari membantu menjaga kadar obat stabil dalam darah.',
      'Segera ke IGD jika muncul tanda reaksi alergi berat seperti bengkak pada bibir atau sesak napas.',
    ],
    readTimeMinutes: 4,
    imageUrl: posterBijakObatImg,
    imageAlt: 'Ilustrasi obat antihipertensi tertata rapi bersama air minum dan jadwal minum obat',
    references: [REF_BPOM, REF_WHO, REF_PERHI],
    published: true,
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
  {
    id: 'art-5',
    order: 5,
    category: 'Pengukuran Tensi',
    title: 'Cara Mengukur Tekanan Darah dengan Benar',
    summary:
      'Panduan persiapan 30 menit sebelum pengukuran, posisi duduk tegak, dan pemasangan manset setinggi jantung agar hasil akurat.',
    content: [
      'Sebelum mengukur tensi, hindari merokok, kopi/kafein, dan olahraga berat minimal 30 menit, serta kosongkan kandung kemih terlebih dahulu.',
      'Duduklah tenang selama 5 menit di kursi dengan punggung tersandar nyaman, kedua telapak kaki menapak rata di lantai, dan tidak berbicara selama alat bekerja.',
      'Letakkan lengan pada meja sehingga manset terpasang di lengan atas tepat sejajar tinggi jantung dan lakukan pengukuran 2 kali berjarak 1–2 menit.',
    ],
    keyPoints: [
      'Istirahat tenang 5 menit sebelum mengukur; hindari kopi, rokok, dan aktivitas berat 30 menit sebelumnya.',
      'Duduk bersandar dengan kaki menapak lantai dan lengan disangga sejajar posisi jantung.',
      'Gunakan manset lengan atas terkalibrasi yang pas dengan lingkar lengan.',
    ],
    readTimeMinutes: 3,
    imageUrl: bpMonitorEditorialImg,
    imageAlt: 'Ilustrasi alat ukur tekanan darah digital di permukaan meja',
    references: [REF_PERHI, REF_WHO],
    published: true,
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
];

export const FALLBACK_DAILY_TIPS: DailyHealthTip[] = [
  {
    id: 'tip-1',
    order: 1,
    title: 'Kurangi konsumsi makanan tinggi garam',
    description:
      'Batasi garam dapur maksimal 1 sendok teh (5 gram) per hari dan hindari bumbu instan, kecap berlebih, serta makanan olahan tinggi natrium.',
    category: 'Pola Makan',
    source: 'Kemenkes RI & WHO (2021)',
    active: true,
    updatedAt: '2026-01-15T08:00:00.000Z',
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
    updatedAt: '2026-01-15T08:00:00.000Z',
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
    updatedAt: '2026-01-15T08:00:00.000Z',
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
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
];
