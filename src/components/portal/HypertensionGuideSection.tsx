import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gauge,
  HeartPulse,
  Info,
  Pill,
  PlayCircle,
  Search,
  ShieldAlert,
  Siren,
  Square,
  Utensils,
  Video,
  Volume2,
} from 'lucide-react';
import {
  isSpeechSupported,
  stopSpeech,
  subscribeSpeechStatus,
  toggleIndonesianSpeech,
} from '../../utils/speechReader';
import { getSafeExternalUrl, getYoutubeEmbedUrl } from '../../utils/youtube';

interface GuideTopic {
  id: string;
  number: string;
  title: string;
  shortLabel: string;
  summary: string;
  icon: React.ReactNode;
  sections: {
    heading: string;
    paragraphs?: string[];
    bullets?: string[];
  }[];
  keyPoints: string[];
  table?: {
    caption: string;
    headers: string[];
    rows: string[][];
  };
  alertBox?: {
    title: string;
    items: string[];
  };
}

const GUIDE_TOPICS: GuideTopic[] = [
  {
    id: 'pengertian',
    number: '01',
    title: 'Pengertian & Klasifikasi Tekanan Darah',
    shortLabel: 'Pengertian & Klasifikasi',
    summary:
      'Mengenal apa itu hipertensi, arti angka sistolik dan diastolik, serta kategori tekanan darah menurut pedoman Kemenkes RI dan PERHI/InaSH.',
    icon: <HeartPulse className="w-5 h-5" aria-hidden="true" />,
    sections: [
      {
        heading: 'Apa itu Hipertensi?',
        paragraphs: [
          'Hipertensi (tekanan darah tinggi) adalah kondisi kronis ketika tekanan darah terhadap dinding pembuluh darah arteri berada di atas batas normal secara terus-menerus. Seseorang umumnya didiagnosis hipertensi bila tekanan darah sistolik ≥ 140 mmHg dan/atau diastolik ≥ 90 mmHg pada dua kali pengukuran berbeda saat tubuh beristirahat.',
          'Angka atas disebut sistolik, yaitu tekanan saat jantung memompa darah ke seluruh tubuh. Angka bawah disebut diastolik, yaitu tekanan saat otot jantung berelaksasi di antara dua detak.',
        ],
      },
      {
        heading: 'Mengapa Harus Dikendalikan Sejak Dini?',
        bullets: [
          'Tekanan darah yang tinggi memaksa jantung bekerja lebih berat setiap hari.',
          'Seiring waktu, dinding pembuluh darah menjadi kaku, menyempit, atau mudah rusak.',
          'Mengendalikan tensi ke target aman (umumnya < 140/90 mmHg, atau sesuai target pribadi dari dokter) terbukti menurunkan risiko stroke dan serangan jantung.',
        ],
      },
    ],
    table: {
      caption: 'Klasifikasi Tekanan Darah Dewasa (Pedoman Kemenkes RI / PERHI-InaSH)',
      headers: ['Kategori', 'Sistolik (mmHg)', 'Diastolik (mmHg)', 'Tindak Lanjut Umum'],
      rows: [
        ['Optimal', '< 120', 'dan < 80', 'Pertahankan pola hidup sehat & cek berkala'],
        ['Normal', '120–129', 'dan/atau 80–84', 'Lanjutkan kebiasaan sehat & pantau rutin'],
        ['Normal-Tinggi (Pra-hipertensi)', '130–139', 'dan/atau 85–89', 'Kurangi garam, jaga berat badan & olahraga'],
        ['Hipertensi Derajat 1', '140–159', 'dan/atau 90–99', 'Konsultasi dokter untuk rencana terapi'],
        ['Hipertensi Derajat 2', '160–179', 'dan/atau 100–109', 'Evaluasi medis & obat rutin sesuai resep'],
        ['Hipertensi Derajat 3', '≥ 180', 'dan/atau ≥ 110', 'Segera periksa dokter; waspadai gejala bahaya'],
        ['Krisis Hipertensi', '≥ 180', 'dan/atau ≥ 120', 'Bila ada nyeri dada/sesak/stroke → segera ke IGD'],
      ],
    },
    keyPoints: [
      'Satu kali hasil tinggi saat cemas, kurang tidur, atau habis berjalan belum tentu hipertensi; lakukan pengukuran ulang saat tenang.',
      'Target tekanan darah lansia atau pasien dengan diabetes/penyakit ginjal ditentukan secara khusus oleh dokter.',
    ],
  },
  {
    id: 'penyebab',
    number: '02',
    title: 'Penyebab & Faktor Risiko Hipertensi',
    shortLabel: 'Penyebab & Risiko',
    summary:
      'Memahami perbedaan hipertensi primer dan sekunder serta faktor risiko yang bisa dicegah melalui perubahan gaya hidup.',
    icon: <Activity className="w-5 h-5" aria-hidden="true" />,
    sections: [
      {
        heading: 'Jenis Hipertensi Berdasarkan Penyebab',
        bullets: [
          'Hipertensi Primer (Esensial, ~90–95% kasus): tidak memiliki satu penyebab tunggal; berkembang perlahan akibat kombinasi faktor genetik, usia, dan pola hidup.',
          'Hipertensi Sekunder (~5–10% kasus): disebabkan kondisi medis tertentu seperti penyakit ginjal kronik, gangguan tiroid, sleep apnea, penyempitan arteri ginjal, atau efek obat tertentu (misalnya steroid atau obat nyeri OAINS jangka panjang).',
        ],
      },
      {
        heading: 'Faktor Risiko yang Tidak Dapat Diubah',
        bullets: [
          'Usia: risiko meningkat seiring bertambahnya usia (terutama di atas 45–60 tahun).',
          'Riwayat keluarga: memiliki orang tua atau saudara kandung dengan hipertensi.',
          'Jenis kelamin: pria berisiko lebih dini; pada wanita risiko meningkat setelah menopause.',
        ],
      },
      {
        heading: 'Faktor Risiko yang Dapat Diubah',
        bullets: [
          'Asupan garam/natrium tinggi (makanan asin, mi instan, saus, penyedap berlebihan, makanan kaleng/olahan).',
          'Kelebihan berat badan atau obesitas, terutama lingkar perut berlebih.',
          'Kurang aktivitas fisik atau terlalu lama duduk.',
          'Kebiasaan merokok, paparan asap rokok, dan konsumsi alkohol.',
          'Stres kronis, kurang tidur (< 6 jam), serta penyakit penyerta seperti diabetes dan kolesterol tinggi.',
        ],
      },
    ],
    keyPoints: [
      'Meski memiliki faktor keturunan, gaya hidup sehat tetap dapat menunda atau meringankan hipertensi.',
      'Beritahu dokter semua obat bebas, suplemen, atau jamu yang dikonsumsi karena sebagian dapat menaikkan tensi.',
    ],
  },
  {
    id: 'gejala',
    number: '03',
    title: 'Gejala & Mengapa Disebut “Silent Killer”',
    shortLabel: 'Gejala & Silent Killer',
    summary:
      'Sebagian besar penderita hipertensi tidak merasakan keluhan apa pun. Karena itu pemeriksaan rutin adalah satu-satunya cara memastikan kondisi tekanan darah.',
    icon: <Info className="w-5 h-5" aria-hidden="true" />,
    sections: [
      {
        heading: 'Mengapa Sering Tanpa Gejala?',
        paragraphs: [
          'Hipertensi dijuluki “silent killer” atau pembunuh senyap karena kenaikan tekanan darah biasanya berlangsung bertahun-tahun tanpa rasa sakit. Tubuh terbiasa dengan tekanan tinggi sampai akhirnya muncul kerusakan pada organ penting seperti jantung, otak, atau ginjal.',
          'Oleh sebab itu, mengandalkan rasa pusing atau pegal tengkuk untuk menilai tensi sangat berisiko dan sering keliru.',
        ],
      },
      {
        heading: 'Keluhan yang Kadang Muncul (Terutama Saat Sangat Tinggi)',
        bullets: [
          'Sakit kepala berat, terutama di bagian belakang kepala atau saat bangun tidur.',
          'Pusing berputar, terasa melayang, atau pandangan kabur.',
          'Jantung berdebar, mudah lelah, atau napas terasa pendek saat aktivitas ringan.',
          'Telinga berdenging atau mimisan tanpa sebab jelas.',
        ],
      },
    ],
    keyPoints: [
      'Tidak merasa pusing BUKAN berarti tekanan darah normal.',
      'Periksa tekanan darah secara rutin minimal 1 bulan sekali bila stabil, atau sesuai arahan dokter bila sedang penyesuaian obat.',
    ],
  },
  {
    id: 'komplikasi',
    number: '04',
    title: 'Komplikasi Hipertensi yang Perlu Dicegah',
    shortLabel: 'Komplikasi Organ',
    summary:
      'Tekanan darah tinggi yang dibiarkan tidak terkontrol dapat merusak pembuluh darah dan organ vital secara perlahan.',
    icon: <ShieldAlert className="w-5 h-5" aria-hidden="true" />,
    sections: [
      {
        heading: 'Organ Vital yang Paling Berisiko Terdampak',
        bullets: [
          'Otak (Stroke): pembuluh darah otak dapat pecah (stroke perdarahan) atau tersumbat (stroke iskemik), serta meningkatkan risiko penurunan daya ingat (demensia vaskular).',
          'Jantung: penebalan otot jantung, gagal jantung, pembesaran jantung, penyempitan pembuluh koroner, dan serangan jantung.',
          'Ginjal: kerusakan pembuluh darah halus penyaring ginjal yang berujung pada Penyakit Ginjal Kronik (PGK) hingga gagal ginjal.',
          'Mata: kerusakan pembuluh darah retina (retinopati hipertensi) yang menyebabkan pandangan buram hingga kebutaan.',
          'Pembuluh Darah Perifer: penyempitan arteri di tungkai sehingga betis nyeri saat berjalan atau luka sulit sembuh.',
        ],
      },
    ],
    keyPoints: [
      'Kabar baiknya: mengontrol tekanan darah secara teratur bersama gaya hidup sehat mampu mencegah sebagian besar komplikasi di atas.',
      'Pasien hipertensi dianjurkan kontrol berkala termasuk cek fungsi ginjal, gula darah, dan kolesterol sesuai saran dokter.',
    ],
  },
  {
    id: 'pola-hidup',
    number: '05',
    title: 'Pola Hidup Sehat & Panduan Diet DASH',
    shortLabel: 'Pola Hidup & Diet DASH',
    summary:
      'Langkah harian non-obat yang terbukti efektif menurunkan tekanan darah sistolik dan memperkuat kerja obat antihipertensi.',
    icon: <Utensils className="w-5 h-5" aria-hidden="true" />,
    sections: [
      {
        heading: 'Prinsip Utama Diet DASH & Batas Garam',
        bullets: [
          'Batasi garam (natrium) maksimal 5 gram per hari (setara 1 sendok teh peres garam dapur, termasuk garam tersembunyi di kecap, saus, dan makanan instan).',
          'Perbanyak sayuran hijau dan buah kaya kalium (misalnya pisang, pepaya, jeruk, bayam, brokoli) — catatan: konsultasikan porsi kalium bila memiliki penyakit ginjal kronik.',
          'Pilih biji-bijian utuh (beras merah, oat), kacang-kacangan, tahu/tempe, ikan, dan daging tanpa lemak.',
          'Kurangi gorengan, santan kental, jeroan, daging olahan (sosis, kornet, bakso kemasan), dan minuman tinggi gula.',
        ],
      },
      {
        heading: 'Aktivitas Fisik, Tidur, & Kebiasaan Sehat',
        bullets: [
          'Olahraga aerobik intensitas ringan–sedang minimal 150 menit per minggu (misalnya jalan santai/cepat 30 menit × 5 hari, bersepeda santai, atau senam lansia).',
          'Jaga berat badan ideal; penurunan berat badan 5–10% saja sudah membantu menurunkan tekanan darah secara nyata.',
          'Berhenti merokok dan hindari alkohol.',
          'Tidur cukup 7–8 jam per malam dan lakukan relaksasi (latihan napas dalam, ibadah, hobi tenang) untuk meredam stres.',
        ],
      },
    ],
    table: {
      caption: 'Contoh Pilihan Makanan Sehari-hari untuk Pasien Hipertensi',
      headers: ['Kelompok', 'Lebih Dianjurkan', 'Sebaiknya Dibatasi / Dihindari'],
      rows: [
        ['Sumber Karbohidrat', 'Nasi merah, oat, kentang rebus, ubi rebus', 'Mi instan, roti/kue tinggi mentega & garam'],
        ['Protein', 'Ikan kembung/tuna segar, ayam tanpa kulit, tahu, tempe, putih telur', 'Ikan asin, telur asin, sosis, nugget, kornet, jeroan'],
        ['Sayur & Buah', 'Bayam, kangkung, wortel, tomat, pisang, pepaya, apel, semangka', 'Acar asin, sayuran kaleng berkuah garam, buah manisan'],
        ['Bumbu Masak', 'Bawang putih/merah, jahe, kunyit, lengkuas, lada, jeruk nipis', 'MSG berlebihan, kaldu bubuk instan, kecap asin, saus botol tinggi natrium'],
      ],
    },
    keyPoints: [
      'Cek label kemasan makanan: perhatikan nilai Natrium/Sodium (mg) per sajian dan pilih produk rendah natrium.',
      'Pola hidup sehat berjalan berdampingan dengan obat, bukan menggantikan obat tanpa izin dokter.',
    ],
  },
  {
    id: 'cara-ukur',
    number: '06',
    title: 'Cara Mengukur Tekanan Darah di Rumah (HBPM)',
    shortLabel: 'Cara Ukur Tensi',
    summary:
      'Langkah praktis menggunakan tensimeter digital agar hasil pengukuran di rumah akurat dan layak dipakai dokter saat kontrol.',
    icon: <Gauge className="w-5 h-5" aria-hidden="true" />,
    sections: [
      {
        heading: 'Persiapan Sebelum Mengukur',
        bullets: [
          'Hindari kopi, teh kental, rokok, dan olahraga berat minimal 30 menit sebelum pengukuran.',
          'Buang air kecil terlebih dahulu karena kandung kemih penuh dapat menaikkan angka tensi.',
          'Duduk tenang selama 5 menit sebelum tombol mulai ditekan.',
        ],
      },
      {
        heading: 'Posisi Duduk & Manset yang Benar',
        bullets: [
          'Gunakan tensimeter digital lengan atas (lebih akurat dibanding pergelangan tangan).',
          'Duduk dengan punggung bersandar di kursi, kaki menapak rata di lantai (tidak menyilang).',
          'Letakkan lengan di atas meja sehingga bagian tengah manset sejajar dengan tinggi jantung.',
          'Pasang manset langsung di kulit lengan (hindari menumpuk di atas baju tebal), jangan berbicara atau bergerak saat alat mengukur.',
        ],
      },
      {
        heading: 'Waktu & Cara Pencatatan',
        bullets: [
          'Ukur 2 kali dengan jeda 1 menit setiap pagi (sebelum minum obat & sarapan) dan malam (sebelum tidur).',
          'Catat kedua hasil di buku atau fitur Alarm Obat & Tensi pada aplikasi ini, lalu bawa saat jadwal kontrol dokter.',
        ],
      },
    ],
    keyPoints: [
      'Bila menggunakan obat rutin, selalu ukur tensi pagi sebelum minum obat untuk melihat efek kontrol 24 jam.',
      'Pastikan ukuran manset sesuai lingkar lengan agar hasil tidak terbaca terlalu tinggi atau terlalu rendah.',
    ],
  },
  {
    id: 'obat-kepatuhan',
    number: '07',
    title: 'Panduan Minum Obat & Pentingnya Kepatuhan',
    shortLabel: 'Cara Minum & Kepatuhan',
    summary:
      'Mengapa obat hipertensi diminum teratur setiap hari meski tubuh terasa sehat, serta langkah aman bila lupa satu dosis.',
    icon: <Pill className="w-5 h-5" aria-hidden="true" />,
    sections: [
      {
        heading: 'Mengapa Obat Harus Diminum Teratur?',
        paragraphs: [
          'Pada hipertensi kronis, obat bekerja menjaga tekanan darah tetap stabil selama 24 jam. Bila tekanan darah sudah turun menjadi 120/80 mmHg, artinya obat sedang bekerja dengan baik — bukan tanda bahwa hipertensi sudah sembuh total.',
          'Menghentikan obat secara tiba-tiba dapat menyebabkan lonjakan tekanan darah balik (rebound hypertension) yang berbahaya dan memicu stroke atau nyeri dada.',
        ],
      },
      {
        heading: 'Tips Praktis Agar Tidak Lupa Minum Obat',
        bullets: [
          'Minum pada jam yang sama setiap hari dan kaitkan dengan rutinitas harian (misalnya setelah sarapan atau sebelum tidur).',
          'Gunakan kotak obat harian (pill organizer) bertanda hari Senin–Minggu.',
          'Pasang alarm pengingat pada menu Alarm Obat & Tensi di aplikasi ini.',
          'Siapkan stok obat sebelum habis (misalnya kontrol 3–5 hari sebelum tablet terakhir).',
          'Minta bantuan anggota keluarga untuk ikut mengingatkan terutama bagi pasien lansia.',
        ],
      },
      {
        heading: 'Apa yang Dilakukan Jika Lupa Minum Obat?',
        bullets: [
          'Jika baru teringat dan jarak ke jadwal berikutnya masih jauh: segera minum dosis yang terlewat.',
          'Jika sudah dekat dengan waktu dosis berikutnya: lewati dosis yang terlupa dan lanjutkan jadwal normal.',
          'JANGAN pernah menggandakan dosis (minum 2 tablet sekaligus) untuk menebus dosis yang lupa.',
        ],
      },
    ],
    keyPoints: [
      'Jangan mengubah dosis, membelah tablet tanpa tanda garis belah, atau menghentikan obat tanpa persetujuan dokter.',
      'Catat jadwal obat pribadi Anda agar selalu mudah dilihat di menu Obat Saya.',
    ],
  },
  {
    id: 'efek-samping',
    number: '08',
    title: 'Efek Samping Obat & Interaksi yang Perlu Diwaspadai',
    shortLabel: 'Efek Samping & Interaksi',
    summary:
      'Mengenal efek samping ringan per golongan obat antihipertensi dan obat/produk lain yang sebaiknya tidak digabung sembarangan.',
    icon: <Clock className="w-5 h-5" aria-hidden="true" />,
    sections: [
      {
        heading: 'Waspadai Interaksi dengan Obat Lain & Jamu',
        bullets: [
          'Obat pereda nyeri golongan OAINS (misalnya ibuprofen, asam mefenamat, natrium diklofenak, meloksikam) dapat menurunkan efek obat tensi dan membebani ginjal.',
          'Obat flu/hidung tersumbat tertentu (dekongestan seperti pseudoefedrin atau fenilefrin) dapat menaikkan tekanan darah.',
          'Jamu atau suplemen herbal tanpa izin dokter berisiko berinteraksi dengan obat atau mengandung bahan pereda nyeri tersembunyi.',
          'Selalu konsultasikan kepada dokter atau apoteker sebelum menambah obat baru atau suplemen.',
        ],
      },
    ],
    table: {
      caption: 'Ringkasan Efek Samping Umum per Golongan Obat Antihipertensi',
      headers: ['Golongan Obat (Contoh)', 'Efek Samping Ringan yang Mungkin Muncul', 'Tanda Perlu Segera Konsultasi'],
      rows: [
        ['CCB (Amlodipine)', 'Pergelangan kaki agak bengkak, wajah memerah, sakit kepala ringan', 'Bengkak meluas, sesak napas, nyeri dada'],
        ['ACE Inhibitor (Captopril, Lisinopril, Ramipril)', 'Batuk kering menetap, pusing ringan saat awal terapi', 'Bengkak bibir/wajah/lidah (angioedema) → segera IGD'],
        ['ARB (Candesartan, Valsartan, Losartan)', 'Pusing ringan saat berdiri cepat, lemas ringan', 'Pingsan, jantung berdebar tak teratur, bengkak wajah'],
        ['Diuretik (Furosemide, Hydrochlorothiazide)', 'Lebih sering buang air kecil, haus ringan, kram otot', 'Lemas berat, sangat pusing, detak jantung tak teratur'],
        ['Beta-Blocker (Bisoprolol, Atenolol)', 'Detak jantung melambat, tangan/kaki dingin, agak lelah', 'Sesak napas berat, pusing hampir pingsan, nadi sangat lambat'],
      ],
    },
    keyPoints: [
      'Efek samping ringan seperti batuk kering atau kaki sedikit bengkak bisa didiskusikan saat kontrol agar dokter menyesuaikan pilihan obat — jangan berhenti sepihak.',
      'Jika Anda menggunakan obat pereda nyeri ringan, diskusikan alternatif yang lebih aman dengan apoteker/dokter.',
    ],
  },
  {
    id: 'kegawatdaruratan',
    number: '09',
    title: 'Tanda Bahaya & Kapan Harus ke Fasilitas Kesehatan / IGD',
    shortLabel: 'Tanda Bahaya & IGD',
    summary:
      'Panduan cepat mengenali krisis hipertensi, gejala stroke, dan serangan jantung agar pasien segera mendapat pertolongan medis.',
    icon: <Siren className="w-5 h-5" aria-hidden="true" />,
    sections: [
      {
        heading: 'Kapan Cukup Kontrol Terjadwal ke Puskesmas / Dokter?',
        bullets: [
          'Tekanan darah sedikit di atas target (misalnya 145–155/90–95 mmHg) tanpa gejala apa pun.',
          'Muncul efek samping obat ringan seperti batuk kering atau kaki sedikit bengkak.',
          'Stok obat tinggal sedikit atau ingin mendiskusikan perubahan dosis.',
        ],
      },
    ],
    alertBox: {
      title: 'SEGERA KE IGD ATAU HUBUNGI 119 BILA DITEMUKAN:',
      items: [
        'Tekanan darah ≥ 180/120 mmHg disertai keluhan tubuh.',
        'Nyeri dada berat, terasa ditekan, atau menjalar ke lengan kiri, punggung, atau rahang.',
        'Sesak napas hebat atau napas terasa terengah-engah saat istirahat.',
        'Gejala Stroke (SeGeRa Ke RS): Senyum tidak simetris, Gerak separuh tubuh melemah, bicaRa pelo/sulit dimengerti, Kebas separuh tubuh, Rabun mendadak, Sakit kepala hebat mendadak.',
        'Penurunan kesadaran, kebingungan mendadak, kejang, atau mimisan sangat deras.',
      ],
    },
    keyPoints: [
      'Jangan menunggu hingga gejala mereda sendiri dan jangan menyetir kendaraan sendiri saat mengalami tanda bahaya.',
      'Bawa daftar obat rutin dan catatan tekanan darah terakhir saat pergi ke fasilitas kesehatan.',
    ],
  },
  {
    id: 'mitos-fakta',
    number: '10',
    title: 'Mitos vs Fakta Seputar Hipertensi',
    shortLabel: 'Mitos vs Fakta',
    summary:
      'Meluruskan anggapan keliru yang paling sering ditemui pada pasien hipertensi dan keluarga di Indonesia.',
    icon: <BookOpen className="w-5 h-5" aria-hidden="true" />,
    sections: [
      {
        heading: 'Anggapan Umum yang Perlu Diluruskan',
        bullets: [
          'Mitos: “Kalau tidak pusing dan tengkuk tidak tegang, berarti tensi saya normal.” → Fakta: Mayoritas hipertensi tidak menimbulkan gejala; hanya tensimeter yang dapat memastikannya.',
          'Mitos: “Obat darah tinggi merusak ginjal bila diminum lama.” → Fakta: Justru hipertensi yang tidak terkontrol yang paling sering merusak ginjal. Obat yang diresepkan dokter membantu melindungi ginjal dan jantung.',
          'Mitos: “Kalau tensi sudah 120/80 mmHg, obat boleh langsung dihentikan.” → Fakta: Angka stabil itu karena efek obat. Hentikan obat hanya atas instruksi dokter.',
          'Mitos: “Makan bawang putih, seledri, atau mentimun saja cukup menggantikan obat dokter.” → Fakta: Makanan sehat membantu sebagai pendamping, tetapi belum terbukti cukup menggantikan obat antihipertensi.',
          'Mitos: “Hipertensi hanya penyakit orang tua.” → Fakta: Usia muda pun dapat mengalami hipertensi akibat gaya hidup tinggi garam, obesitas, kurang gerak, merokok, dan stres.',
          'Mitos: “Makan daging kambing langsung menyebabkan hipertensi kronis.” → Fakta: Kenaikan tensi akut lebih berkaitan dengan garam/lemak berlebih pada olahan makanan dan pola makan jangka panjang.',
        ],
      },
    ],
    keyPoints: [
      'Selalu rujuk informasi kesehatan kepada pedoman resmi Kemenkes RI, dokter, atau apoteker Anda.',
      'Berbagi pemahaman yang benar kepada keluarga membantu pasien tetap patuh menjalani pengobatan.',
    ],
  },
];

const TOPIC_VIDEOS: Record<string, { title: string; duration: string; url: string; note: string }> = {
  pengertian: {
    title: 'Mengenal Hipertensi & Angka Tekanan Darah',
    duration: '04:30',
    url: 'https://www.youtube.com/watch?v=9xO6Y2-wC0A',
    note: 'Video pengantar mengenai tekanan darah dan pengendalian hipertensi.',
  },
  penyebab: {
    title: 'Penyebab & Faktor Risiko Tekanan Darah Tinggi',
    duration: '04:10',
    url: 'https://www.youtube.com/watch?v=9xO6Y2-wC0A',
    note: 'Kenali faktor keturunan dan kebiasaan harian pemicu hipertensi.',
  },
  gejala: {
    title: 'Mengapa Hipertensi Disebut Silent Killer?',
    duration: '03:50',
    url: 'https://www.youtube.com/watch?v=9xO6Y2-wC0A',
    note: 'Pentingnya cek tensi rutin meski tanpa keluhan pusing.',
  },
  komplikasi: {
    title: 'Dampak Hipertensi Tidak Terkontrol pada Organ',
    duration: '05:00',
    url: 'https://www.youtube.com/watch?v=kV2yV4e9L3U',
    note: 'Perlindungan otak, jantung, ginjal, dan mata dengan kontrol rutin.',
  },
  'pola-hidup': {
    title: 'Pola Makan Rendah Garam (Diet DASH) & CERDIK',
    duration: '06:00',
    url: 'https://www.youtube.com/watch?v=t0S8D1N2qJg',
    note: 'Panduan porsi garam maksimal 1 sendok teh per hari.',
  },
  'cara-ukur': {
    title: 'Cara Mengukur Tekanan Darah yang Benar di Rumah',
    duration: '04:20',
    url: 'https://www.youtube.com/watch?v=t0S8D1N2qJg',
    note: 'Posisi duduk, istirahat 5 menit, dan tinggi manset setara jantung.',
  },
  'obat-kepatuhan': {
    title: 'Pentingnya Kepatuhan Minum Obat Setiap Hari',
    duration: '05:15',
    url: 'https://www.youtube.com/watch?v=5P0V0w9mN_0',
    note: 'Aturan waktu minum obat & langkah aman bila lupa dosis.',
  },
  'efek-samping': {
    title: 'Efek Samping Obat Tensi & Interaksi Obat Bebas',
    duration: '04:45',
    url: 'https://www.youtube.com/watch?v=kV2yV4e9L3U',
    note: 'Bedakan efek samping ringan dan gejala yang perlu evaluasi dokter.',
  },
  kegawatdaruratan: {
    title: 'Tanda Bahaya Krisis Hipertensi: Kapan ke IGD?',
    duration: '04:45',
    url: 'https://www.youtube.com/watch?v=kV2yV4e9L3U',
    note: 'Tensi ≥ 180/120 mmHg atau gejala stroke & nyeri dada segera ke IGD/119.',
  },
  'mitos-fakta': {
    title: 'Mitos vs Fakta Seputar Obat & Hipertensi',
    duration: '05:15',
    url: 'https://www.youtube.com/watch?v=5P0V0w9mN_0',
    note: 'Luruskan anggapan keliru tentang berhenti obat atau jamu.',
  },
};

const QUICK_SEARCH_CHIPS = ['Garam', 'Obat', 'Ukur Tensi', 'Darurat'];
const BOOKMARK_STORAGE_KEY = 'tensicare_guide_bookmarks';
const UNDERSTOOD_STORAGE_KEY = 'tensicare_guide_understood';

function readStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const HypertensionGuideSection: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(GUIDE_TOPICS[0].id);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites' | 'unread'>('all');
  const [openVideoTopicId, setOpenVideoTopicId] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<string[]>(() => readStringArray(BOOKMARK_STORAGE_KEY));
  const [understoodIds, setUnderstoodIds] = useState<string[]>(() =>
    readStringArray(UNDERSTOOD_STORAGE_KEY)
  );
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const speechOk = isSpeechSupported();

  useEffect(() => {
    const unsub = subscribeSpeechStatus((activeId) => {
      setSpeakingId(activeId);
    });
    return () => {
      unsub();
      stopSpeech();
    };
  }, []);

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const toggleUnderstood = (id: string) => {
    setUnderstoodIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(UNDERSTOOD_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GUIDE_TOPICS.filter((t) => {
      if (filterMode === 'favorites' && !bookmarks.includes(t.id)) return false;
      if (filterMode === 'unread' && understoodIds.includes(t.id)) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.sections.some(
          (s) =>
            s.heading.toLowerCase().includes(q) ||
            (s.paragraphs || []).some((p) => p.toLowerCase().includes(q)) ||
            (s.bullets || []).some((b) => b.toLowerCase().includes(q))
        ) ||
        t.keyPoints.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [search, filterMode, bookmarks, understoodIds]);

  const activeTopic =
    filteredTopics.find((t) => t.id === selectedId) || filteredTopics[0] || GUIDE_TOPICS[0];
  const understoodPct = Math.round((understoodIds.length / GUIDE_TOPICS.length) * 100);
  const activeVideo = TOPIC_VIDEOS[activeTopic.id];
  const activeVideoEmbed = activeVideo ? getYoutubeEmbedUrl(activeVideo.url) : null;
  const activeVideoSafeUrl = activeVideo ? getSafeExternalUrl(activeVideo.url) : null;

  const handleToggleSpeech = (topic: GuideTopic) => {
    const parts: string[] = [topic.title, topic.summary];
    topic.sections.forEach((sec) => {
      parts.push(sec.heading);
      if (sec.paragraphs) parts.push(...sec.paragraphs);
      if (sec.bullets) parts.push(...sec.bullets);
    });
    if (topic.alertBox) {
      parts.push(topic.alertBox.title, ...topic.alertBox.items);
    }
    parts.push('Poin Penting:', ...topic.keyPoints);
    toggleIndonesianSpeech(topic.id, parts.join('. '));
  };

  return (
    <div className="space-y-6">
      {/* Header Banner + Understanding Progress Bar (No Exam Scores) */}
      <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-[0_10px_30px_-18px_rgba(25,34,54,0.2)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p className="text-xs font-bold text-[#3B4C6D] dark:text-[#8DA5D1]">
              Edukasi Hipertensi · 10 Bab Lengkap + Video &amp; Audio
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug">
              Panduan Informasi Lengkap Tentang Hipertensi
            </h2>
            <p className="text-sm sm:text-[0.9375rem] text-slate-600 dark:text-slate-300 leading-relaxed">
              Dilengkapi video edukasi di tiap bab, simpan favorit, pencarian cepat, pembaca suara Bahasa Indonesia, dan ceklis pemahaman ringan tanpa ujian.
            </p>
          </div>
          <div className="relative w-full md:w-72 shrink-0">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari topik, gejala, garam, obat..."
              aria-label="Cari informasi hipertensi"
              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5C6B8A]/40"
            />
          </div>
        </div>

        {/* Filter Chips + Quick Search Keywords + Self-Check Progress */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `Semua (${GUIDE_TOPICS.length})` },
                { id: 'favorites', label: `Favorit (${bookmarks.length})` },
                {
                  id: 'unread',
                  label: `Belum Dipahami (${Math.max(0, GUIDE_TOPICS.length - understoodIds.length)})`,
                },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilterMode(chip.id)}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  filterMode === chip.id
                    ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-[#DCE6F7]/45 dark:hover:bg-slate-800'
                }`}
              >
                {chip.label}
              </button>
            ))}

            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>

            {QUICK_SEARCH_CHIPS.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => setSearch(search === kw ? '' : kw)}
                className={`min-h-[32px] px-2.5 rounded-lg text-[0.71875rem] font-semibold border transition-colors cursor-pointer ${
                  search.toLowerCase() === kw.toLowerCase()
                    ? 'bg-[#DCE6F7]/45 dark:bg-[#1E293D] border-[#5C6B8A]/55 text-[#2F3A55] dark:text-[#DCE6F7]'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-[#5C6B8A]/35'
                }`}
              >
                {kw}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 shrink-0 min-w-[200px]">
            <div className="flex-1 h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${understoodPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#5C6B8A] via-[#3B4C6D] to-[#2F3A55] transition-all duration-500"
              />
            </div>
            <span className="text-xs font-bold text-[#2F3A55] dark:text-[#8DA5D1] tabular-nums whitespace-nowrap">
              {understoodIds.length}/{GUIDE_TOPICS.length} dipahami
            </span>
          </div>
        </div>
      </div>

      {/* Main Split: Topic List + Full Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Topic Navigation */}
        <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-slate-800 p-3 space-y-1 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.18)]">
          <p className="px-3 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Daftar Bab Edukasi ({filteredTopics.length})
          </p>
          {filteredTopics.length === 0 ? (
            <p className="px-3 py-6 text-sm text-center text-slate-500 dark:text-slate-400">
              Tidak ada bab yang cocok dengan filter atau kata kunci saat ini.
            </p>
          ) : (
            filteredTopics.map((topic) => {
              const isSelected = activeTopic.id === topic.id;
              const isFav = bookmarks.includes(topic.id);
              const isDone = understoodIds.includes(topic.id);
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    setSelectedId(topic.id);
                    setOpenVideoTopicId(null);
                  }}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`w-full text-left px-3 py-3 rounded-xl flex items-center gap-3 transition-all cursor-pointer min-h-[48px] ${
                    isSelected
                      ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white font-semibold shadow-sm'
                      : 'text-slate-800 dark:text-slate-200 hover:bg-[#DCE6F7]/45 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-white text-[#5C6B8A] shadow-xs'
                        : 'bg-[#DCE6F7]/45 dark:bg-[#1E293D] text-[#3B4C6D] dark:text-[#8DA5D1]'
                    }`}
                  >
                    {topic.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.875rem] leading-snug truncate">{topic.shortLabel}</p>
                    <p
                      className={`text-[0.6875rem] tabular-nums ${
                        isSelected ? 'text-[#F5F6F3]' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      Bagian {topic.number}
                      {isDone ? ' · Dipahami' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {isFav && (
                      <BookmarkCheck
                        className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-amber-500'}`}
                        aria-label="Favorit"
                      />
                    )}
                    {isDone && (
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`}
                        aria-label="Sudah dipahami"
                      />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </aside>

        {/* Right: Active Topic Full Reading Area */}
        <article className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-slate-800 p-5 sm:p-8 space-y-6 shadow-[0_10px_30px_-18px_rgba(25,34,54,0.18)]">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-bold text-[#3B4C6D] dark:text-[#8DA5D1] tabular-nums">
                Bagian {activeTopic.number} dari {String(GUIDE_TOPICS.length).padStart(2, '0')} · Informasi Hipertensi
              </p>
              <h3 className="text-2xl sm:text-[1.625rem] font-bold text-slate-900 dark:text-white leading-tight">
                {activeTopic.title}
              </h3>
              <p className="text-[0.96875rem] text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeTopic.summary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => toggleBookmark(activeTopic.id)}
                className={`min-h-[42px] px-3.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                  bookmarks.includes(activeTopic.id)
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-amber-50/50'
                }`}
              >
                {bookmarks.includes(activeTopic.id) ? (
                  <>
                    <BookmarkCheck className="w-4 h-4 text-amber-500" aria-hidden="true" />
                    <span>Tersimpan</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" aria-hidden="true" />
                    <span>Simpan Favorit</span>
                  </>
                )}
              </button>

              {speechOk && (
                <button
                  type="button"
                  onClick={() => handleToggleSpeech(activeTopic)}
                  className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2 border cursor-pointer shrink-0 transition-colors ${
                    speakingId === activeTopic.id
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : 'bg-[#DCE6F7]/45 dark:bg-[#1E293D] border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#DCE6F7] hover:bg-[#DCE6F7]/75'
                  }`}
                >
                  {speakingId === activeTopic.id ? (
                    <>
                      <Square className="w-4 h-4" aria-hidden="true" />
                      <span>Hentikan Suara</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                      <span>Dengarkan</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Inline Video Edukasi Bab Ini */}
          {activeVideo && (
            <div className="rounded-2xl bg-gradient-to-br from-[#F5F6F3] via-[#EBF0F7]/70 to-[#DCE6F7]/45 dark:from-[#192338] dark:to-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#5C6B8A] to-[#2F3A55] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Video className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#2F3A55] dark:text-[#8DA5D1]">
                      Video Edukasi Bab {activeTopic.number} · {activeVideo.duration}
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      {activeVideo.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {activeVideo.note}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenVideoTopicId((curr) =>
                        curr === activeTopic.id ? null : activeTopic.id
                      )
                    }
                    className="min-h-[38px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BBE0] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <PlayCircle className="w-4 h-4" aria-hidden="true" />
                    <span>{openVideoTopicId === activeTopic.id ? 'Tutup Video' : 'Putar Video'}</span>
                  </button>
                  {activeVideoSafeUrl && (
                    <a
                      href={activeVideoSafeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] px-3 rounded-xl border border-[#5C6B8A]/35 dark:border-[#2F3A55] text-[#2F3A55] dark:text-[#DCE6F7] text-xs font-semibold inline-flex items-center gap-1 hover:bg-white/60 dark:hover:bg-slate-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>YouTube</span>
                    </a>
                  )}
                </div>
              </div>

              {openVideoTopicId === activeTopic.id && activeVideoEmbed && (
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900 border border-[#2F3A55]/15 dark:border-slate-700">
                  <iframe
                    src={activeVideoEmbed}
                    title={activeVideo.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}
            </div>
          )}

          {/* Emergency Alert Box (Topik 09) */}
          {activeTopic.alertBox && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/70 p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-rose-900 dark:text-rose-200 font-bold text-base">
                <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{activeTopic.alertBox.title}</span>
              </div>
              <ul className="space-y-2 text-[0.9375rem] text-rose-950 dark:text-rose-100 leading-relaxed list-disc pl-5">
                {activeTopic.alertBox.items.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Main Content Sections */}
          <div className="space-y-6">
            {activeTopic.sections.map((sec, idx) => (
              <section key={idx} className="space-y-2.5">
                <h4 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {sec.heading}
                </h4>
                {sec.paragraphs?.map((p, pIdx) => (
                  <p
                    key={pIdx}
                    className="text-[0.96875rem] leading-[1.75] text-slate-700 dark:text-slate-300"
                  >
                    {p}
                  </p>
                ))}
                {sec.bullets && (
                  <ul className="space-y-2 text-[0.96875rem] leading-[1.7] text-slate-700 dark:text-slate-300 list-disc pl-5">
                    {sec.bullets.map((b, bIdx) => (
                      <li key={bIdx}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {/* Optional Reference Table */}
          {activeTopic.table && (
            <div className="space-y-2.5">
              <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {activeTopic.table.caption}
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#DCE6F7]/45 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                      {activeTopic.table.headers.map((h, i) => (
                        <th key={i} className="py-3 px-4 font-semibold whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {activeTopic.table.rows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className="hover:bg-[#DCE6F7]/45 dark:hover:bg-slate-800/40 align-top"
                      >
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`py-3 px-4 leading-relaxed ${
                              cIdx === 0
                                ? 'font-semibold text-slate-900 dark:text-slate-100'
                                : 'text-slate-700 dark:text-slate-300 tabular-nums'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Key Takeaways + Gentle Self-Check Understanding (No Scores) */}
          <div className="rounded-2xl bg-[#DCE6F7]/45 dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/20 p-5 space-y-4">
            <div className="space-y-2.5">
              <h4 className="text-sm font-bold text-[#2F3A55] dark:text-[#DCE6F7] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Poin Penting untuk Diingat</span>
              </h4>
              <ul className="space-y-1.5 text-[0.9375rem] text-[#192236] dark:text-[#EBF0F7] leading-relaxed list-disc pl-5">
                {activeTopic.keyPoints.map((kp, i) => (
                  <li key={i}>{kp}</li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Ceklis mandiri ringan (tanpa nilai atau ujian) untuk melacak bacaan Anda sendiri.
              </p>
              <button
                type="button"
                onClick={() => toggleUnderstood(activeTopic.id)}
                className={`min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all shrink-0 ${
                  understoodIds.includes(activeTopic.id)
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                    : 'bg-white dark:bg-[#161E2E] border border-[#5C6B8A]/55 text-[#2F3A55] dark:text-[#DCE6F7] hover:bg-[#DCE6F7]/45'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {understoodIds.includes(activeTopic.id)
                    ? 'Sudah Saya Pahami'
                    : 'Tandai Sudah Paham'}
                </span>
              </button>
            </div>
          </div>

          {/* Previous / Next Navigation */}
          {(() => {
            const idx = GUIDE_TOPICS.findIndex((t) => t.id === activeTopic.id);
            const prev = idx > 0 ? GUIDE_TOPICS[idx - 1] : null;
            const next = idx < GUIDE_TOPICS.length - 1 ? GUIDE_TOPICS[idx + 1] : null;
            return (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={!prev}
                  onClick={() => {
                    if (prev) {
                      stopSpeech();
                      setSelectedId(prev.id);
                      setOpenVideoTopicId(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  ← {prev ? prev.shortLabel : 'Topik Awal'}
                </button>
                <button
                  type="button"
                  disabled={!next}
                  onClick={() => {
                    if (next) {
                      stopSpeech();
                      setSelectedId(next.id);
                      setOpenVideoTopicId(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BBE0] text-white text-sm font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed shadow-sm"
                >
                  {next ? `${next.shortLabel} →` : 'Selesai'}
                </button>
              </div>
            );
          })()}

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
            Sumber rujukan umum: Pedoman Pengendalian Hipertensi Kemenkes RI, Konsensus Penatalaksanaan Hipertensi PERHI/InaSH, dan panduan WHO. Materi ini bersifat edukasi kesehatan dan bukan pengganti pemeriksaan maupun resep dokter.
          </p>
        </article>
      </div>
    </div>
  );
};
