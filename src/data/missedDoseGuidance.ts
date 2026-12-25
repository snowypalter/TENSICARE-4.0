import type { BloodPressureLog, MedicationSchedule } from '../types';

export interface DrugGroupMissedDoseGuide {
  id: 'ccb' | 'acei' | 'arb' | 'betablocker' | 'diuretic' | 'fdc';
  label: string;
  examples: string;
  missedDoseRule: string;
  sideEffectWatch: string;
  criticalWarning: string;
}

export type MissedDoseTimingScenario = 'still-far' | 'near-next';

export interface MissedDoseDecisionResult {
  guide: DrugGroupMissedDoseGuide;
  statusBadge: string;
  headline: string;
  steps: string[];
  neverDo: string;
  speakableSummary: string;
  whatsappText: string;
}

export interface DoctorVisitMetrics {
  totalLogs: number;
  meanSys: number | null;
  meanDia: number | null;
  minSys: number | null;
  maxSys: number | null;
  alertCount: number;
  meanPulse: number | null;
}

export const MISSED_DOSE_GENERAL_RULES: Array<{ title: string; detail: string }> = [
  {
    title: 'JANGAN PERNAH menggandakan 2 dosis sekaligus',
    detail:
      'Meminum dua tablet bersamaan karena lupa jadwal sebelumnya berisiko menurunkan tekanan darah terlalu drastis (hipotensi), pusing berat, hingga pingsan.',
  },
  {
    title: 'Minum segera bila masih jauh dari jadwal berikutnya',
    detail:
      'Jika baru teringat dan jarak ke jadwal dosis berikutnya masih lebih dari separuh interval (misalnya > 6–8 jam untuk obat 1x sehari), minum 1 dosis saja lalu lanjutkan jadwal seperti biasa.',
  },
  {
    title: 'Lewati dosis yang terlewat bila sudah mendekati jadwal berikutnya',
    detail:
      'Jika jarak ke jadwal minum obat selanjutnya sudah dekat (kurang dari 6 jam untuk jadwal harian), lewati dosis yang lupa dan minum dosis berikutnya pada jam normal.',
  },
];

export const EMERGENCY_RED_FLAGS: string[] = [
  'Tekanan darah >= 180/120 mmHg disertai sakit kepala sangat hebat, nyeri dada, atau sesak napas.',
  'Wajah mencong sebelah, bicara pelo mendadak, kelemahan/mati rasa separuh tubuh, atau penglihatan kabur tiba-tiba.',
  'Pembengkakan mendadak pada bibir, lidah, wajah, atau tenggorokan (angioedema) setelah minum obat.',
  'Pusing berat hampir pingsan terus-menerus, kejang, atau penurunan kesadaran.',
];

export const DRUG_GROUP_MISSED_DOSE_GUIDES: DrugGroupMissedDoseGuide[] = [
  {
    id: 'ccb',
    label: 'CCB (Penghambat Kanal Kalsium)',
    examples: 'Amlodipine, Nifedipine OROS',
    missedDoseRule:
      'Jika lupa minum, segera minum 1 dosis begitu ingat kecuali sudah mendekati jadwal berikutnya (kurang dari 8 jam). Untuk Amlodipine 1x sehari, bila sudah lewat > 12 jam atau mendekati jadwal esok, lewati saja dan lanjutkan besok pada jam biasa. Jangan pernah membelah/menggerus tablet Nifedipine OROS.',
    sideEffectWatch:
      'Bengkak ringan pada pergelangan kaki, rasa hangat/kemerahan di wajah, atau pusing ringan saat awal terapi.',
    criticalWarning:
      'JANGAN PERNAH minum 2 tablet sekaligus. Konsultasikan ke dokter jika bengkak kaki memburuk atau disertai sesak napas.',
  },
  {
    id: 'acei',
    label: 'ACE Inhibitor',
    examples: 'Captopril, Lisinopril, Ramipril',
    missedDoseRule:
      'Minum 1 dosis segera saat ingat. Jika sudah hampir waktunya jadwal minum berikutnya (terutama untuk Captopril 2–3x sehari bila jarak < 4 jam), lewati dosis yang terlewat dan kembali ke jam normal.',
    sideEffectWatch:
      'Batuk kering yang tidak membaik dengan obat batuk biasa, pusing saat berdiri cepat, atau perubahan rasa kecap ringan.',
    criticalWarning:
      'SEGERA KE IGD jika bibir, lidah, atau tenggorokan membengkak mendadak atau sulit bernapas (tanda angioedema). Obat golongan ini tidak aman untuk ibu hamil.',
  },
  {
    id: 'arb',
    label: 'ARB (Penyekat Reseptor Angiotensin)',
    examples: 'Candesartan, Valsartan, Losartan',
    missedDoseRule:
      'Jika baru teringat dan masih jauh dari jadwal esok hari, minum 1 dosis segera. Jika sudah mendekati jadwal berikutnya (kurang dari 8 jam), lewati dosis tersebut dan minum dosis berikutnya seperti biasa.',
    sideEffectWatch:
      'Pusing ringan terutama saat bangun mendadak dari posisi duduk/tidur atau lelah ringan di awal pengobatan.',
    criticalWarning:
      'DILARANG keras digunakan pada kehamilan. JANGAN menggandakan dosis bila terlupa.',
  },
  {
    id: 'betablocker',
    label: 'Beta Blocker',
    examples: 'Bisoprolol, Carvedilol, Metoprolol',
    missedDoseRule:
      'Minum 1 dosis segera bila baru teringat dan jadwal esok masih jauh (> 8 jam). Jika sudah dekat jadwal berikutnya, lewati dosis yang terlewat. JANGAN menghentikan Beta Blocker secara mendadak tanpa instruksi dokter.',
    sideEffectWatch:
      'Denyut nadi terasa lebih lambat, tangan/kaki agak dingin, atau rasa lelah ringan saat beraktivitas.',
    criticalWarning:
      'Penghentian mendadak dapat memicu lonjakan tensi & nyeri dada. Waspadai nadi < 50 kali/menit atau sesak napas (terutama pada penderita asma).',
  },
  {
    id: 'diuretic',
    label: 'Diuretik',
    examples: 'Hydrochlorothiazide (HCT), Furosemide',
    missedDoseRule:
      'Minum 1 dosis segera bila masih pagi/siang. Jika baru ingat pada malam hari menjelang tidur dan jadwal berikutnya sudah dekat, lewati dosis yang terlupa agar tidur tidak terganggu bolak-balik buang air kecil.',
    sideEffectWatch:
      'Frekuensi buang air kecil meningkat (terutama 4–6 jam setelah minum), mulut agak kering, atau kram otot ringan.',
    criticalWarning:
      'Pantau tanda dehidrasi atau kram otot berat; jangan menggandakan dosis keesokan paginya.',
  },
  {
    id: 'fdc',
    label: 'Kombinasi Dosis Tetap (FDC)',
    examples: 'Amlodipine + Valsartan, Telmisartan + Amlodipine',
    missedDoseRule:
      'Minum 1 tablet begitu teringat jika jadwal berikutnya masih > 8–10 jam. Bila sudah mendekati jadwal minum esok hari, lewati dosis yang terlewat dan lanjutkan jadwal normal besok.',
    sideEffectWatch:
      'Pusing ringan saat berdiri cepat atau bengkak kaki minimal (umumnya lebih ringan dibandingkan CCB tunggal).',
    criticalWarning:
      'Karena berisi dua zat aktif sekaligus, menggandakan dosis berisiko hipotensi berat. Tidak aman untuk ibu hamil.',
  },
];

export function findMissedDoseGuideForDrug(
  drugName: string,
  category?: string
): DrugGroupMissedDoseGuide {
  const combined = `${drugName} ${category || ''}`.toLowerCase();
  if (combined.includes('kombinasi') || combined.includes('fdc') || combined.includes('+')) {
    return DRUG_GROUP_MISSED_DOSE_GUIDES.find((g) => g.id === 'fdc')!;
  }
  if (
    combined.includes('ace') ||
    combined.includes('captopril') ||
    combined.includes('lisinopril') ||
    combined.includes('ramipril')
  ) {
    return DRUG_GROUP_MISSED_DOSE_GUIDES.find((g) => g.id === 'acei')!;
  }
  if (
    combined.includes('arb') ||
    combined.includes('candesartan') ||
    combined.includes('valsartan') ||
    combined.includes('losartan')
  ) {
    return DRUG_GROUP_MISSED_DOSE_GUIDES.find((g) => g.id === 'arb')!;
  }
  if (
    combined.includes('beta') ||
    combined.includes('bisoprolol') ||
    combined.includes('propranolol') ||
    combined.includes('metoprolol')
  ) {
    return DRUG_GROUP_MISSED_DOSE_GUIDES.find((g) => g.id === 'betablocker')!;
  }
  if (
    combined.includes('diuretik') ||
    combined.includes('hydrochlorothiazide') ||
    combined.includes('hct') ||
    combined.includes('furosemide')
  ) {
    return DRUG_GROUP_MISSED_DOSE_GUIDES.find((g) => g.id === 'diuretic')!;
  }
  return DRUG_GROUP_MISSED_DOSE_GUIDES[0];
}

export function buildMissedDoseDecisionSteps(
  groupId: DrugGroupMissedDoseGuide['id'],
  scenario: MissedDoseTimingScenario
): MissedDoseDecisionResult {
  const guide =
    DRUG_GROUP_MISSED_DOSE_GUIDES.find((g) => g.id === groupId) || DRUG_GROUP_MISSED_DOSE_GUIDES[0];

  if (scenario === 'still-far') {
    const statusBadge = 'Segera Minum 1 Dosis';
    const headline =
      guide.id === 'diuretic'
        ? 'Minum 1 dosis sekarang selama belum mendekati waktu tidur malam'
        : 'Segera minum 1 dosis saja yang terlewat, lalu kembali ke jadwal normal';
    const steps = [
      `Ambil 1 dosis ${guide.label} (${guide.examples}) dengan segelas air putih.`,
      'Jika Anda menggunakan tablet pelepasan lambat (seperti Nifedipine OROS), telan utuh tanpa dibelah atau digerus.',
      'Catat jadwal minum berikutnya pada jam yang sama seperti biasa agar ritme obat tetap stabil.',
    ];
    const neverDo = 'JANGAN PERNAH minum 2 dosis sekaligus pada jam yang berdekatan.';
    return {
      guide,
      statusBadge,
      headline,
      steps,
      neverDo,
      speakableSummary: `Panduan lupa minum obat golongan ${guide.label}. Kondisi jadwal berikutnya masih jauh: ${statusBadge}. ${headline}. ${neverDo}`,
      whatsappText: [
        '*Panduan Aman Lupa Minum Obat TensiCare*',
        `Golongan: ${guide.label} (${guide.examples})`,
        'Situasi: Jadwal berikutnya masih jauh',
        `Keputusan: ${statusBadge}`,
        ...steps.map((s, i) => `${i + 1}. ${s}`),
        `Penting: ${neverDo} ${guide.criticalWarning}`,
      ].join('\n'),
    };
  }

  const statusBadge = 'Lewati Dosis yang Terlupa';
  const headline =
    guide.id === 'diuretic'
      ? 'Lewati dosis yang terlewat agar tidur tidak terganggu dan jarak aman terjaga'
      : 'Lewati dosis yang terlewat dan tunggu hingga jadwal minum berikutnya';
  const steps = [
    `Jangan meminum dosis yang terlewat untuk ${guide.label} (${guide.examples}) karena sudah terlalu dekat dengan jadwal selanjutnya.`,
    'Tunggu dan minum cukup 1 dosis normal pada jadwal berikutnya.',
    guide.id === 'betablocker'
      ? 'Pastikan tidak menghentikan jadwal besok secara sepihak; bila sering terlewat, aktifkan alarm di Pantau Obat TensiCare.'
      : 'Aktifkan alarm pengingat di TensiCare atau pasang kotak obat harian agar jadwal esok tidak terlewat lagi.',
  ];
  const neverDo = 'JANGAN PERNAH minum 2 dosis sekaligus untuk menebus dosis yang terlewat.';
  return {
    guide,
    statusBadge,
    headline,
    steps,
    neverDo,
    speakableSummary: `Panduan lupa minum obat golongan ${guide.label}. Kondisi jadwal berikutnya sudah dekat: ${statusBadge}. ${headline}. ${neverDo}`,
    whatsappText: [
      '*Panduan Aman Lupa Minum Obat TensiCare*',
      `Golongan: ${guide.label} (${guide.examples})`,
      'Situasi: Sudah dekat jadwal berikutnya',
      `Keputusan: ${statusBadge}`,
      ...steps.map((s, i) => `${i + 1}. ${s}`),
      `Penting: ${neverDo} ${guide.criticalWarning}`,
    ].join('\n'),
  };
}

export function computeDoctorVisitMetrics(bpLogs: BloodPressureLog[]): DoctorVisitMetrics {
  const totalLogs = bpLogs.length;
  if (totalLogs === 0) {
    return {
      totalLogs: 0,
      meanSys: null,
      meanDia: null,
      minSys: null,
      maxSys: null,
      alertCount: 0,
      meanPulse: null,
    };
  }
  const sysVals = bpLogs.map((b) => b.systolic);
  const diaVals = bpLogs.map((b) => b.diastolic);
  const pulseVals = bpLogs
    .map((b) => b.pulse)
    .filter((p): p is number => typeof p === 'number' && p > 0);

  return {
    totalLogs,
    meanSys: Math.round(sysVals.reduce((a, b) => a + b, 0) / totalLogs),
    meanDia: Math.round(diaVals.reduce((a, b) => a + b, 0) / totalLogs),
    minSys: Math.min(...sysVals),
    maxSys: Math.max(...sysVals),
    alertCount: bpLogs.filter((b) => b.isAlert).length,
    meanPulse:
      pulseVals.length > 0
        ? Math.round(pulseVals.reduce((a, b) => a + b, 0) / pulseVals.length)
        : null,
  };
}

export function buildDoctorVisitReportText(params: {
  respondentCode?: string;
  todayDate: string;
  adherence7dPct: number;
  adherence30dPct: number;
  schedules: MedicationSchedule[];
  bpLogs: BloodPressureLog[];
}): string {
  const metrics = computeDoctorVisitMetrics(params.bpLogs);
  const lines = [
    '============================================================',
    'LAPORAN PEMANTAUAN MANDIRI PASIEN — TENSICARE',
    '============================================================',
    `Kode Peserta   : ${params.respondentCode || 'Peserta'}`,
    `Tanggal Cetak  : ${params.todayDate} (WIB)`,
    `Total Ukur HBPM: ${metrics.totalLogs} catatan (${metrics.alertCount} catatan waspada)`,
    `Rata-rata TD   : ${metrics.meanSys !== null && metrics.meanDia !== null ? `${metrics.meanSys}/${metrics.meanDia} mmHg` : '-'}`,
    `Rentang Sistolik: ${metrics.minSys !== null && metrics.maxSys !== null ? `${metrics.minSys}–${metrics.maxSys} mmHg` : '-'}`,
    `Nadi Rata-rata : ${metrics.meanPulse !== null ? `${metrics.meanPulse} bpm` : '-'}`,
    `Kepatuhan 7 Hr : ${params.adherence7dPct}%`,
    `Kepatuhan 30 Hr: ${params.adherence30dPct}%`,
    '',
    '1. DAFTAR OBAT & JADWAL KONSUMSI',
  ];

  if (params.schedules.length === 0) {
    lines.push('   - Belum ada jadwal obat tersimpan.');
  } else {
    for (const s of params.schedules) {
      lines.push(
        `   - ${s.timeOfDay} WIB | ${s.drugName} (${s.doseLabel}) | ${s.mealRule} | ${s.enabled ? 'Aktif' : 'Dijeda'}`
      );
    }
  }

  lines.push('', '2. RIWAYAT TEKANAN DARAH TERBARU (MAKS. 15 CATATAN)');
  if (params.bpLogs.length === 0) {
    lines.push('   - Belum ada catatan tekanan darah.');
  } else {
    for (const log of params.bpLogs.slice(0, 15)) {
      const dateStr = log.createdAt ? log.createdAt.slice(0, 10) : '-';
      lines.push(
        `   - ${dateStr} (${log.period}): ${log.systolic}/${log.diastolic} mmHg${log.pulse ? `, Nadi ${log.pulse}` : ''} [${log.classification}]`
      );
    }
  }

  lines.push(
    '',
    'Catatan: Ringkasan ini merupakan catatan pemantauan mandiri pasien untuk membantu evaluasi dokter/apoteker saat kontrol.'
  );
  return lines.join('\n');
}
