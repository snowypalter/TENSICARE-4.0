import type { EducationModule } from '../types';

import educationBloodVesselImg from '../assets/images/education_blood_vessel_1796460488260.jpg';
import bpMonitorEditorialImg from '../assets/images/bp_monitor_editorial_1796460486871.jpg';
import eduTargetOrgansDiagramImg from '../assets/images/edu_target_organs_diagram_1798037517268.jpg';
import patientMiddleAgedCoupleImg from '../assets/images/patient_middle_aged_couple_1796460489193.jpg';
import eduDashDietPlateImg from '../assets/images/edu_dash_diet_plate_1798037516802.jpg';
import heroHealthyLifestyleImg from '../assets/images/hero_healthy_lifestyle_1796488069318.jpg';
import patientElderlyMaleYoungFemaleImg from '../assets/images/patient_elderly_male_young_female_1796460488468.jpg';
import eduEmergencyWarningSceneImg from '../assets/images/edu_emergency_warning_scene_1798037519307.jpg';
import eduPharmacistConsultationImg from '../assets/images/edu_pharmacist_consultation_1798037518799.jpg';
import eduBpMeasurementPostureImg from '../assets/images/edu_bp_measurement_posture_1798037519370.jpg';
import heroDiversePatientsImg from '../assets/images/hero_diverse_patients_1796460486469.jpg';
import articleHealthyDietImg from '../assets/images/article_healthy_diet_1796488072410.jpg';
import eduMedicationTimingRoutineImg from '../assets/images/edu_medication_timing_routine_1798037520110.jpg';
import posterBijakObatImg from '../assets/images/poster_bijak_obat_1796488071205.jpg';
import consentClipboardShieldImg from '../assets/images/consent_clipboard_shield_1796460488886.jpg';

export interface IllustratedFigure {
  imageUrl: string;
  imageAlt: string;
  figureCode: string;
  caption: string;
  sourceBook: string;
}

export interface BookExcerpt {
  title: string;
  author: string;
  publisherYear: string;
  chapterNote: string;
  summary: string;
  keyFact: string;
  url?: string;
}

const MODULE_FIGURES: Record<string, IllustratedFigure[]> = {
  'edu-1': [
    {
      imageUrl: educationBloodVesselImg,
      imageAlt: 'Ilustrasi anatomi aliran darah arteri saat tekanan sistolik dan diastolik',
      figureCode: 'Gambar 1.1',
      caption:
        'Mekanisme tekanan sistolik (saat jantung memompa) dan diastolik (saat relaksasi) pada dinding arteri.',
      sourceBook: 'Buku Ajar Ilmu Penyakit Dalam FKUI & Konsensus PERHI/InaSH (2021)',
    },
    {
      imageUrl: bpMonitorEditorialImg,
      imageAlt: 'Alat tensimeter digital menampilkan ambang klasifikasi tekanan darah',
      figureCode: 'Gambar 1.2',
      caption:
        'Ambang klasifikasi tekanan darah klinik: optimal <120/80 mmHg hingga hipertensi >=140/90 mmHg.',
      sourceBook: 'Konsensus Penatalaksanaan Hipertensi PERHI/InaSH (2021)',
    },
    {
      imageUrl: eduTargetOrgansDiagramImg,
      imageAlt: 'Diagram organ target hipertensi: otak, jantung, ginjal, dan retina mata',
      figureCode: 'Gambar 1.3',
      caption:
        'Empat organ target utama yang berisiko mengalami kerusakan bila hipertensi dibiarkan tidak terkontrol.',
      sourceBook: 'Pharmacotherapy: A Pathophysiologic Approach (DiPiro et al., 12th Ed.)',
    },
  ],
  'edu-2': [
    {
      imageUrl: patientMiddleAgedCoupleImg,
      imageAlt: 'Pasien berdiskusi tentang faktor risiko usia dan riwayat keluarga',
      figureCode: 'Gambar 2.1',
      caption:
        'Faktor risiko genetik, usia, dan kondisi penyerta yang perlu dikenali sejak dini bersama keluarga.',
      sourceBook: 'Buku Ajar Ilmu Penyakit Dalam FKUI (Bab Hipertensi Esensial)',
    },
    {
      imageUrl: eduDashDietPlateImg,
      imageAlt: 'Piring makan seimbang rendah natrium sesuai panduan DASH dan Kemenkes',
      figureCode: 'Gambar 2.2',
      caption:
        'Pembatasan garam maksimal 5 g/hari (1 sendok teh) dan pengurangan natrium tersembunyi.',
      sourceBook: 'Pedoman Teknis Hipertensi Kemenkes RI & WHO (2021)',
    },
    {
      imageUrl: heroHealthyLifestyleImg,
      imageAlt: 'Aktivitas jalan sehat pagi hari untuk mengendalikan faktor risiko hipertensi',
      figureCode: 'Gambar 2.3',
      caption:
        'Perbaikan gaya hidup bertahap membantu menurunkan beban kerja jantung dan menjaga kelenturan arteri.',
      sourceBook: 'ESH Guidelines for the Management of Arterial Hypertension (2023)',
    },
  ],
  'edu-3': [
    {
      imageUrl: patientElderlyMaleYoungFemaleImg,
      imageAlt: 'Konsultasi pasien mengenai gejala ringan versus pemeriksaan tensi objektif',
      figureCode: 'Gambar 3.1',
      caption:
        'Hipertensi sering berlangsung tanpa sakit kepala; pemeriksaan tensimeter tetap menjadi patokan utama.',
      sourceBook: 'Konsensus PERHI/InaSH (2021)',
    },
    {
      imageUrl: eduEmergencyWarningSceneImg,
      imageAlt: 'Ilustrasi kondisi darurat krisis hipertensi dan penanganan cepat ke IGD',
      figureCode: 'Gambar 3.2',
      caption:
        'Lonjakan tekanan darah >=180/120 mmHg atau gejala gangguan organ menuntut evaluasi medis segera.',
      sourceBook: 'Pharmacotherapy Handbook (DiPiro et al., Bab Hypertensive Crises)',
    },
    {
      imageUrl: eduPharmacistConsultationImg,
      imageAlt: 'Edukasi tanda bahaya nyeri dada, stroke, dan angioedema ke IGD atau 119',
      figureCode: 'Gambar 3.3',
      caption:
        'Kenali tanda bahaya stroke, nyeri dada, sesak napas, serta bengkak bibir/lidah untuk segera ke IGD.',
      sourceBook: 'WHO Guideline for Pharmacological Treatment of Hypertension (2021)',
    },
  ],
  'edu-4': [
    {
      imageUrl: bpMonitorEditorialImg,
      imageAlt: 'Persiapan tenang 30 menit tanpa kafein dan rokok sebelum pengukuran tensi',
      figureCode: 'Gambar 4.1',
      caption:
        'Persiapan 30 menit sebelum pengukuran: hindari kopi, rokok, olahraga berat, dan kosongkan kandung kemih.',
      sourceBook: 'Konsensus PERHI/InaSH (2021) · Protokol HBPM',
    },
    {
      imageUrl: eduBpMeasurementPostureImg,
      imageAlt: 'Postur duduk tegak bersandar, kaki menapak lantai, dan manset sejajar jantung',
      figureCode: 'Gambar 4.2',
      caption:
        'Posisi duduk anatomis yang tepat: punggung bersandar, kaki rata di lantai, lengan sejajar jantung.',
      sourceBook: 'ESH Practice Guidelines for Home Blood Pressure Monitoring (2023)',
    },
    {
      imageUrl: heroDiversePatientsImg,
      imageAlt: 'Pencatatan dua kali hasil pengukuran tensi untuk evaluasi saat kontrol',
      figureCode: 'Gambar 4.3',
      caption:
        'Lakukan 2 pengukuran berjarak 1–2 menit lalu catat hasilnya di logbook untuk evaluasi dokter.',
      sourceBook: 'Pedoman HBPM Kemenkes RI & PERHI/InaSH',
    },
  ],
  'edu-5': [
    {
      imageUrl: heroHealthyLifestyleImg,
      imageAlt: 'Aktivitas fisik aerobik ringan di taman sesuai gerakan CERDIK',
      figureCode: 'Gambar 5.1',
      caption:
        'Penerapan perilaku CERDIK Kemenkes RI dan olahraga aerobik 150 menit/minggu untuk menjaga tensi.',
      sourceBook: 'Direktorat P2PTM Kementerian Kesehatan RI',
    },
    {
      imageUrl: eduDashDietPlateImg,
      imageAlt: 'Komposisi piring makan DASH tinggi serat, kalium alami, dan rendah garam',
      figureCode: 'Gambar 5.2',
      caption:
        'Piring makan DASH: setengah bagian sayur-buah kaya kalium, biji utuh, dan protein rendah lemak.',
      sourceBook: 'DiPiro Pharmacotherapy (Bab Nonpharmacologic Therapy of Hypertension)',
    },
    {
      imageUrl: articleHealthyDietImg,
      imageAlt: 'Menu sehat keluarga harian rendah natrium dengan rempah alami',
      figureCode: 'Gambar 5.3',
      caption:
        'Substitusi garam dengan rempah alami menjaga cita rasa masakan tanpa membebani pembuluh darah.',
      sourceBook: 'WHO Sodium Intake Guideline & Kemenkes RI',
    },
  ],
  'edu-6': [
    {
      imageUrl: eduMedicationTimingRoutineImg,
      imageAlt: 'Kotak obat harian dan jadwal minum obat antihipertensi teratur',
      figureCode: 'Gambar 6.1',
      caption:
        'Konsistensi jam minum obat menjaga kadar zat aktif tetap stabil di pembuluh darah sepanjang 24 jam.',
      sourceBook: 'Basic & Clinical Pharmacology (Katzung, 16th Ed.)',
    },
    {
      imageUrl: posterBijakObatImg,
      imageAlt: 'Keamanan obat antihipertensi dan kewaspadaan interaksi obat warung',
      figureCode: 'Gambar 6.2',
      caption:
        'Waspadai interaksi dengan obat nyeri OAINS (ibuprofen), dekongestan flu, dan jamu tanpa izin edar.',
      sourceBook: 'Goodman & Gilman’s The Pharmacological Basis of Therapeutics (14th Ed.)',
    },
    {
      imageUrl: eduPharmacistConsultationImg,
      imageAlt: 'Konsultasi apoteker sebelum mengubah dosis atau menambah suplemen',
      figureCode: 'Gambar 6.3',
      caption:
        'Konsultasikan efek samping ringan atau obat tambahan kepada dokter/apoteker; jangan berhenti sepihak.',
      sourceBook: 'PIO Nas BPOM RI & Konsensus PERHI/InaSH (2021)',
    },
  ],
  'edu-7': [
    {
      imageUrl: eduMedicationTimingRoutineImg,
      imageAlt: 'Pembagian jadwal minum obat pagi, siang, dan malam sesuai mekanisme kerja obat',
      figureCode: 'Gambar 7.1',
      caption:
        'Penyesuaian jam minum obat: diuretik di pagi hari, Captopril saat lambung kosong, dan kepatuhan dosis.',
      sourceBook: 'PIO Nas BPOM RI & Katzung Clinical Pharmacology',
    },
    {
      imageUrl: consentClipboardShieldImg,
      imageAlt: 'Catatan panduan aman saat lupa satu jadwal obat',
      figureCode: 'Gambar 7.2',
      caption:
        'Aturan aman lupa minum obat: segera minum bila jadwal masih jauh, lewati bila sudah dekat dosis berikut.',
      sourceBook: 'DiPiro Pharmacotherapy & Panduan Apoteker Klinis',
    },
    {
      imageUrl: posterBijakObatImg,
      imageAlt: 'Tablet pelepasan terkendali yang wajib ditelan utuh',
      figureCode: 'Gambar 7.3',
      caption:
        'Tablet pelepasan terkendali (OROS) wajib ditelan utuh dan dosis tidak boleh digandakan bila terlupa.',
      sourceBook: 'Goodman & Gilman’s Pharmacological Basis of Therapeutics',
    },
  ],
  'edu-8': [
    {
      imageUrl: eduPharmacistConsultationImg,
      imageAlt: 'Edukasi apoteker mengenai perbedaan efek samping ringan dan reaksi alergi serius',
      figureCode: 'Gambar 8.1',
      caption:
        'Membedakan efek samping ringan (batuk kering ACEi, bengkak kaki CCB) dengan tanda bahaya medis.',
      sourceBook: 'Katzung Basic & Clinical Pharmacology (Antihypertensive Agents)',
    },
    {
      imageUrl: eduEmergencyWarningSceneImg,
      imageAlt: 'Penanganan cepat ke IGD bila muncul angioedema atau hipotensi berat',
      figureCode: 'Gambar 8.2',
      caption:
        'Segera ke fasilitas kesehatan bila muncul bengkak bibir/lidah, sesak napas, atau nadi terlalu lambat.',
      sourceBook: 'PIO Nas BPOM RI & Konsensus PERHI/InaSH',
    },
    {
      imageUrl: patientElderlyMaleYoungFemaleImg,
      imageAlt: 'Pendampingan keluarga dalam memantau respons tubuh selama pengobatan hipertensi',
      figureCode: 'Gambar 8.3',
      caption:
        'Keluarga membantu mencatat keluhan setelah minum obat untuk dibahas saat kontrol rutin dokter.',
      sourceBook: 'Pedoman Pelayanan Kefarmasian Hipertensi Kemenkes RI',
    },
  ],
};

const MODULE_EXCERPTS: Record<string, BookExcerpt[]> = {
  'edu-1': [
    {
      title: 'Konsensus Penatalaksanaan Hipertensi',
      author: 'Perhimpunan Dokter Hipertensi Indonesia (PERHI / InaSH)',
      publisherYear: 'PERHI / InaSH · 2021',
      chapterNote: 'Bab Klasifikasi & Diagnosis',
      summary:
        'Menetapkan tekanan darah optimal <120/80 mmHg, normal-tinggi 130–139/85–89 mmHg, dan ambang diagnosis hipertensi klinik >=140/90 mmHg pada pengukuran berulang.',
      keyFact:
        'Diagnosis tidak ditegakkan dari satu kali pengukuran atau ada-tidaknya keluhan sakit kepala.',
      url: 'https://www.inash.or.id',
    },
    {
      title: 'Pharmacotherapy: A Pathophysiologic Approach (12th Ed.)',
      author: 'Joseph T. DiPiro, Gary C. Yee, L. Michael Posey, et al.',
      publisherYear: 'McGraw Hill · 2023',
      chapterNote: 'Section: Cardiovascular Disorders — Hypertension',
      summary:
        'Menjelaskan patofisiologi peningkatan resistensi vaskular dan dampak jangka panjang hipertensi tak terkontrol terhadap otak, jantung, ginjal, dan retina.',
      keyFact:
        'Penurunan sistolik sebesar 10 mmHg secara konsisten menurunkan risiko stroke dan gagal jantung secara bermakna.',
    },
    {
      title: 'Buku Ajar Ilmu Penyakit Dalam (Edisi Terbaru)',
      author: 'Departemen Ilmu Penyakit Dalam FKUI / PAPDI',
      publisherYear: 'InternaPublishing · FKUI',
      chapterNote: 'Bab Hipertensi Esensial & Kerusakan Organ Target',
      summary:
        'Menguraikan bagaimana tekanan darah tinggi kronis mempercepat aterosklerosis, hipertrofi ventrikel kiri, serta nefropati hipertensi.',
      keyFact: 'Deteksi dini organ target melalui kontrol rutin membantu mencegah komplikasi permanen.',
    },
  ],
  'edu-2': [
    {
      title: 'Pedoman Teknis Penemuan & Tatalaksana Hipertensi',
      author: 'Direktorat P2PTM Kementerian Kesehatan RI',
      publisherYear: 'Kemenkes RI · 2019',
      chapterNote: 'Bab Faktor Risiko & Pengendalian PTM',
      summary:
        'Merinci faktor risiko yang tidak dapat diubah dan faktor perilaku yang dapat dikendalikan melalui pengurangan garam, berhenti merokok, serta aktivitas fisik.',
      keyFact: 'Batas aman garam harian adalah <=5 gram (1 sendok teh atau ~2.000 mg natrium).',
      url: 'https://p2ptm.kemkes.go.id',
    },
    {
      title: 'Guideline for the Pharmacological Treatment of Hypertension',
      author: 'World Health Organization (WHO)',
      publisherYear: 'WHO · 2021',
      chapterNote: 'Cardiovascular Risk Assessment',
      summary:
        'Menekankan penilaian menyeluruh faktor risiko seperti diabetes melitus, dislipidemia, obesitas sentral, dan kebiasaan merokok dalam menentukan target terapi.',
      keyFact: 'Pengendalian faktor risiko gaya hidup berjalan beriringan dengan terapi obat dokter.',
      url: 'https://www.who.int/publications/i/item/9789240033986',
    },
    {
      title: '2023 ESH Guidelines for Arterial Hypertension',
      author: 'European Society of Hypertension (ESH)',
      publisherYear: 'ESH · 2023',
      chapterNote: 'Lifestyle Interventions & Salt Restriction',
      summary:
        'Merekomendasikan pembatasan natrium harian, peningkatan asupan kalium dari pangan segar, dan manajemen stres sebagai fondasi pengendalian hipertensi.',
      keyFact: 'Mengurangi makanan olahan kemasan adalah cara paling efektif menurunkan natrium tersembunyi.',
    },
  ],
  'edu-3': [
    {
      title: 'Pharmacotherapy Handbook (Hypertensive Emergencies)',
      author: 'DiPiro, Schwinghammer, Wells, DiPiro',
      publisherYear: 'McGraw Hill · 2023',
      chapterNote: 'Bab Hypertensive Urgency vs Emergency',
      summary:
        'Membedakan lonjakan tekanan darah tanpa kerusakan organ akut dengan krisis hipertensi darurat (>=180/120 mmHg disertai gejala organ target).',
      keyFact:
        'Gejala nyeri dada, sesak napas, atau tanda stroke mendadak wajib ditangani di IGD, bukan diturunkan paksa sendiri di rumah.',
    },
    {
      title: 'Konsensus Penatalaksanaan Hipertensi',
      author: 'PERHI / InaSH',
      publisherYear: 'PERHI / InaSH · 2021',
      chapterNote: 'Bab Tanda Bahaya & Rujukan Kegawatdaruratan',
      summary:
        'Menegaskan bahwa hipertensi kerap asimtomatik (tanpa pusing), sehingga edukasi tanda red-flag sangat krusial bagi pasien dan keluarga.',
      keyFact:
        'Segera ke IGD atau hubungi 119 bila tensi >=180/120 mmHg disertai keluhan neurologis atau nyeri dada.',
      url: 'https://www.inash.or.id',
    },
  ],
  'edu-4': [
    {
      title: 'Panduan Pengukuran Tekanan Darah di Rumah (HBPM)',
      author: 'PERHI / InaSH',
      publisherYear: 'PERHI / InaSH · 2021',
      chapterNote: 'Protokol Standar Home Blood Pressure Monitoring',
      summary:
        'Menjabarkan standar persiapan 30 menit bebas kafein/rokok, istirahat tenang 5 menit, ukuran manset sesuai lingkar lengan, serta posisi lengan sejajar jantung.',
      keyFact:
        'Ambil 2 bacaan berjarak 1–2 menit pada pagi sebelum minum obat dan malam sebelum tidur.',
      url: 'https://www.inash.or.id',
    },
    {
      title: 'ESH Practice Guidelines for Office & Out-of-Office BP Measurement',
      author: 'European Society of Hypertension Working Group',
      publisherYear: 'ESH · 2023',
      chapterNote: 'Standardized Cuff Placement & Posture',
      summary:
        'Posisi kaki menyilang, lengan menggantung, atau manset terlalu kecil dapat menggeser hasil sistolik ke atas hingga 10–15 mmHg.',
      keyFact: 'Pastikan punggung bersandar dan telapak kaki rata di lantai selama pengukuran.',
    },
  ],
  'edu-5': [
    {
      title: 'Panduan Gerakan CERDIK & Diet DASH Hipertensi',
      author: 'Kementerian Kesehatan RI',
      publisherYear: 'Kemenkes RI · 2021',
      chapterNote: 'Promosi Kesehatan Pengendalian Hipertensi',
      summary:
        'Memandu penerapan pola makan kaya sayuran, buah, protein rendah lemak, batas gula-garam-lemak (GGL), serta aktivitas fisik 150 menit/minggu.',
      keyFact:
        'Kombinasi diet rendah natrium dan jalan cepat rutin membantu menurunkan tekanan darah sistolik secara alami.',
      url: 'https://p2ptm.kemkes.go.id',
    },
    {
      title: 'Basic & Clinical Pharmacology (16th Ed.)',
      author: 'Bertram G. Katzung & Todd W. Vanderah',
      publisherYear: 'McGraw Hill · 2024',
      chapterNote: 'Non-Pharmacological Adjunct to Antihypertensive Therapy',
      summary:
        'Pembatasan natrium meningkatkan efektivitas obat antihipertensi golongan ACE Inhibitor, ARB, dan Diuretik.',
      keyFact:
        'Gaya hidup sehat membuat dosis obat bekerja lebih optimal dan mencegah peningkatan dosis yang tidak perlu.',
    },
  ],
  'edu-6': [
    {
      title: 'Goodman & Gilman’s The Pharmacological Basis of Therapeutics (14th Ed.)',
      author: 'Laurence L. Brunton & Björn C. Knollmann',
      publisherYear: 'McGraw Hill · 2023',
      chapterNote: 'Drug Interactions & Adherence in Hypertension',
      summary:
        'Menjelaskan interaksi obat antihipertensi dengan antinyeri OAINS (yang menahan natrium dan melemahkan efek obat tensi) serta dekongestan simpatomimetik.',
      keyFact:
        'Selalu konsultasikan penggunaan obat nyeri bebas atau obat flu kepada apoteker sebelum diminum.',
    },
    {
      title: 'Pusat Informasi Obat Nasional (PIO Nas)',
      author: 'Badan Pengawas Obat dan Makanan RI (BPOM RI)',
      publisherYear: 'BPOM RI · 2023',
      chapterNote: 'Keamanan Terapi Jangka Panjang Antihipertensi',
      summary:
        'Menegaskan pentingnya keteraturan minum obat setiap hari serta larangan menggandakan dosis atau menghentikan terapi tanpa saran dokter.',
      keyFact:
        'Hasil tensi yang normal menandakan obat sedang bekerja, bukan tanda obat boleh dihentikan sendiri.',
      url: 'https://pionas.pom.go.id',
    },
  ],
  'edu-7': [
    {
      title: 'Basic & Clinical Pharmacology (16th Ed.)',
      author: 'Bertram G. Katzung',
      publisherYear: 'McGraw Hill · 2024',
      chapterNote: 'Pharmacokinetics & Dosing Intervals',
      summary:
        'Menjelaskan waktu paruh obat harian sehingga jadwal minum yang konsisten menjaga konsentrasi terapeutik darah tetap stabil.',
      keyFact:
        'Diuretik diminum pagi hari agar tidak mengganggu tidur malam, sedangkan Captopril optimal 1 jam sebelum makan.',
    },
    {
      title: 'PIO Nas — Informasi Praktis Lupa Dosis & Sediaan Khusus',
      author: 'BPOM RI',
      publisherYear: 'BPOM RI · 2023',
      chapterNote: 'Aturan Dosis Terlewat & Tablet Lepas Lambat',
      summary:
        'Tablet pelepasan terkendali seperti Nifedipine OROS tidak boleh digerus atau dibelah karena akan melepaskan seluruh dosis sekaligus.',
      keyFact:
        'Bila lupa dan sudah mendekati jadwal berikutnya, lewati dosis terlupa—jangan pernah minum 2 dosis sekaligus.',
      url: 'https://pionas.pom.go.id',
    },
  ],
  'edu-8': [
    {
      title: 'Pelayanan Kefarmasian bagi Pasien Hipertensi',
      author: 'Kementerian Kesehatan RI',
      publisherYear: 'Kemenkes RI · 2019',
      chapterNote: 'Pemantauan Efek Samping Obat (MESO) di Komunitas',
      summary:
        'Membekali pasien mengenali efek samping ringan (batuk kering ACEi, bengkak pergelangan kaki CCB) dan tanda alergi serius yang membutuhkan pertolongan darurat.',
      keyFact:
        'Jangan menghentikan obat karena efek samping ringan tanpa berdiskusi dengan dokter untuk opsi penggantian yang nyaman.',
    },
    {
      title: 'PIO Nas — Peringatan Keamanan Golongan Antihipertensi',
      author: 'BPOM RI',
      publisherYear: 'BPOM RI · 2023',
      chapterNote: 'Kehamilan, Asma & Angioedema',
      summary:
        'ACE Inhibitor dan ARB dikontraindikasikan pada kehamilan; Beta Blocker perlu kehati-hatian pada penderita asma dan tidak boleh dihentikan mendadak.',
      keyFact:
        'Segera ke IGD jika terjadi pembengkakan bibir, lidah, atau sesak napas setelah minum obat.',
      url: 'https://pionas.pom.go.id',
    },
  ],
};

export function getModuleBookEnrichment(
  moduleOrId:
    | string
    | Pick<
        EducationModule,
        'id' | 'order' | 'title' | 'summary' | 'keyTakeaways' | 'imageUrl' | 'imageAlt'
      >,
  moduleOrder = 1
): {
  bookExcerpts: BookExcerpt[];
  getFigureForParagraph: (idx: number) => IllustratedFigure;
} {
  const moduleId = typeof moduleOrId === 'string' ? moduleOrId : moduleOrId.id;
  const orderNum =
    typeof moduleOrId === 'string' ? moduleOrder : moduleOrId.order || moduleOrder;
  const fallbackSummary =
    typeof moduleOrId === 'string'
      ? 'Materi edukasi hipertensi tervalidasi berdasarkan konsensus klinis.'
      : moduleOrId.summary;
  const fallbackTakeaway =
    typeof moduleOrId === 'string'
      ? 'Pantau tekanan darah secara berkala dan patuhi jadwal terapi.'
      : moduleOrId.keyTakeaways[0] ||
        'Pantau tekanan darah secara berkala dan patuhi jadwal terapi.';
  const modImage =
    typeof moduleOrId === 'string'
      ? educationBloodVesselImg
      : moduleOrId.imageUrl || educationBloodVesselImg;
  const modAlt =
    typeof moduleOrId === 'string'
      ? 'Ilustrasi edukasi hipertensi'
      : moduleOrId.imageAlt || moduleOrId.title;

  const modFigures = MODULE_FIGURES[moduleId];
  const fallbackPool: IllustratedFigure[] = [
    {
      imageUrl: modImage,
      imageAlt: modAlt,
      figureCode: `Gambar ${orderNum}.1`,
      caption: fallbackSummary,
      sourceBook: 'Pustaka Klinis TensiCare',
    },
    {
      imageUrl: eduBpMeasurementPostureImg,
      imageAlt: 'Ilustrasi pemantauan tekanan darah yang tepat',
      figureCode: `Gambar ${orderNum}.2`,
      caption:
        'Pemantauan berkala dan teknik pengukuran yang tepat membantu evaluasi pengobatan.',
      sourceBook: 'Konsensus PERHI/InaSH (2021)',
    },
    {
      imageUrl: eduPharmacistConsultationImg,
      imageAlt: 'Ilustrasi konsultasi bersama dokter dan apoteker',
      figureCode: `Gambar ${orderNum}.3`,
      caption: 'Konsultasikan setiap pertanyaan obat kepada dokter atau apoteker Anda.',
      sourceBook: 'PIO Nas BPOM RI & Kemenkes RI',
    },
  ];

  const figures = modFigures && modFigures.length > 0 ? modFigures : fallbackPool;

  return {
    bookExcerpts: MODULE_EXCERPTS[moduleId] || [
      {
        title: 'Konsensus Penatalaksanaan Hipertensi',
        author: 'PERHI / InaSH',
        publisherYear: 'PERHI / InaSH · 2021',
        chapterNote: 'Acuan Nasional Hipertensi',
        summary: fallbackSummary,
        keyFact: fallbackTakeaway,
        url: 'https://www.inash.or.id',
      },
    ],
    getFigureForParagraph: (idx: number) => figures[idx % figures.length],
  };
}
