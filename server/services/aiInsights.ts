import { GoogleGenAI } from '@google/genai';
import type { AiInsightRecord, QuestionnaireSubmission, Respondent, TensiCareDB } from '../../src/types.ts';
import { classifyMmas8Score, classifyHklsScore } from '../data/portalSeed.ts';

const CLINICAL_DISCLAIMER =
  'Catatan: Insight AI ini bersifat pendukung edukasi dan pemantauan penelitian, bukan pengganti diagnosis maupun keputusan klinis dokter atau apoteker.';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getLatestSubmission(
  subs: QuestionnaireSubmission[],
  code: string,
  instrument: 'mmas8' | 'hkls'
): QuestionnaireSubmission | null {
  const list = subs
    .filter((s) => s.respondentCode.toUpperCase() === code.toUpperCase() && s.instrument === instrument)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  return list[0] || null;
}

export function computeAdminDashboardMetrics(db: TensiCareDB) {
  const respondents = db.respondents;
  const subs = db.questionnaireSubmissions || [];

  const totalPatients = respondents.length;
  let mmasSum = 0;
  let mmasCount = 0;
  let hklsSum = 0;
  let hklsCount = 0;
  let nonAdherentCount = 0;

  const riskPatients: {
    id: string;
    code: string;
    name: string;
    researchGroup: string;
    mmasScore: number | null;
    hklsScore: number | null;
    lastBp: string;
    category: string;
    comorbidities: string[];
  }[] = [];

  const drugClassCounts = new Map<string, number>();

  for (const r of respondents) {
    const mmas = getLatestSubmission(subs, r.code, 'mmas8');
    const hkls = getLatestSubmission(subs, r.code, 'hkls');

    if (mmas) {
      mmasSum += mmas.score;
      mmasCount += 1;
      if (mmas.score < 6) {
        nonAdherentCount += 1;
        riskPatients.push({
          id: r.id,
          code: r.code,
          name: r.fullName || r.label,
          researchGroup: r.researchGroup || 'Aplikasi',
          mmasScore: mmas.score,
          hklsScore: hkls ? hkls.score : null,
          lastBp:
            r.lastSystolic && r.lastDiastolic ? `${r.lastSystolic}/${r.lastDiastolic} mmHg` : '-',
          category: mmas.category || classifyMmas8Score(mmas.score),
          comorbidities: r.comorbidities || [],
        });
      }
    }
    if (hkls) {
      hklsSum += hkls.score;
      hklsCount += 1;
    }

    for (const am of r.assignedMedications || []) {
      if (!am.active) continue;
      const cat = am.category || 'Lainnya';
      drugClassCounts.set(cat, (drugClassCounts.get(cat) || 0) + 1);
    }
  }

  // Monthly trends over the last 6 months
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const now = new Date();
  const monthlyTrend: {
    monthKey: string;
    label: string;
    avgAdherence: number | null;
    avgKnowledge: number | null;
    submissionsCount: number;
  }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
    const mSubs = subs.filter((s) => s.submittedAt.slice(0, 7) === key);
    const mmasVals = mSubs.filter((s) => s.instrument === 'mmas8').map((s) => s.score);
    const hklsVals = mSubs.filter((s) => s.instrument === 'hkls').map((s) => s.score);

    monthlyTrend.push({
      monthKey: key,
      label,
      avgAdherence:
        mmasVals.length > 0
          ? Math.round((mmasVals.reduce((a, b) => a + b, 0) / mmasVals.length) * 100) / 100
          : null,
      avgKnowledge:
        hklsVals.length > 0
          ? Math.round((hklsVals.reduce((a, b) => a + b, 0) / hklsVals.length) * 10) / 10
          : null,
      submissionsCount: mSubs.length,
    });
  }

  const drugClassDistribution = Array.from(drugClassCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const avgAdherence = mmasCount > 0 ? Math.round((mmasSum / mmasCount) * 100) / 100 : null;
  const avgKnowledge = hklsCount > 0 ? Math.round((hklsSum / hklsCount) * 10) / 10 : null;

  // Group comparison
  const groups = ['Aplikasi', 'Leaflet'];
  const groupComparison = groups.map((group) => {
    const gResps = respondents.filter((r) => (r.researchGroup || 'Aplikasi') === group);
    const gMmas = gResps
      .map((r) => getLatestSubmission(subs, r.code, 'mmas8')?.score)
      .filter((v): v is number => typeof v === 'number');
    const gHkls = gResps
      .map((r) => getLatestSubmission(subs, r.code, 'hkls')?.score)
      .filter((v): v is number => typeof v === 'number');
    return {
      group,
      count: gResps.length,
      avgAdherence:
        gMmas.length > 0 ? Math.round((gMmas.reduce((a, b) => a + b, 0) / gMmas.length) * 100) / 100 : 0,
      avgKnowledge:
        gHkls.length > 0 ? Math.round((gHkls.reduce((a, b) => a + b, 0) / gHkls.length) * 10) / 10 : 0,
    };
  });

  riskPatients.sort((a, b) => (a.mmasScore ?? 99) - (b.mmasScore ?? 99));

  return {
    totalPatients,
    avgAdherence,
    avgKnowledge,
    nonAdherentCount,
    monthlyTrend,
    drugClassDistribution,
    riskPatients,
    groupComparison,
  };
}

export async function generateAdminAiInsight(db: TensiCareDB): Promise<AiInsightRecord> {
  const ai = createGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada Settings > Secrets.');
  }

  const metrics = computeAdminDashboardMetrics(db);
  const prompt = `Anda adalah asisten analis penelitian farmasi klinis untuk aplikasi pemantauan hipertensi TensiCare di Indonesia.
Berikut data agregat penelitian (gunakan nama/kode yang diberikan saja, jangan mengarang angka):
- Total pasien: ${metrics.totalPatients}
- Rata-rata skor kepatuhan MMAS-8 (0-8): ${metrics.avgAdherence ?? 'belum ada'}
- Rata-rata skor pengetahuan HK-LS (0-100): ${metrics.avgKnowledge ?? 'belum ada'}
- Jumlah pasien kepatuhan rendah (MMAS-8 < 6): ${metrics.nonAdherentCount}
- Perbandingan kelompok: ${JSON.stringify(metrics.groupComparison)}
- Distribusi golongan obat: ${JSON.stringify(metrics.drugClassDistribution)}
- Tren bulanan (6 bulan terakhir): ${JSON.stringify(metrics.monthlyTrend)}
- Daftar pasien berisiko kepatuhan rendah: ${JSON.stringify(metrics.riskPatients)}

Buat ringkasan eksekutif dalam Bahasa Indonesia yang jelas, empatik, dan profesional.`;

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    system_instruction:
      'Jawab dalam Bahasa Indonesia formal namun mudah dipahami apoteker/peneliti. Jangan pernah membuat diagnosis klinis atau mengubah resep obat.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          summaryText: {
            type: 'string',
            description: 'Ringkasan otomatis 2-3 kalimat tentang tren kepatuhan, pengetahuan, dan kondisi kelompok penelitian.',
          },
          highlights: {
            type: 'array',
            items: { type: 'string' },
            description: '3 poin sorotan utama dari data penelitian.',
          },
          riskPatients: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                respondentCode: { type: 'string' },
                name: { type: 'string' },
                reason: { type: 'string' },
                recommendation: { type: 'string' },
              },
              required: ['respondentCode', 'name', 'reason', 'recommendation'],
            },
            description: 'Pasien berisiko yang perlu perhatian apoteker berdasarkan data.',
          },
          recommendations: {
            type: 'array',
            items: { type: 'string' },
            description: '3 saran edukasi praktis untuk apoteker/peneliti.',
          },
        },
        required: ['summaryText', 'highlights', 'riskPatients', 'recommendations'],
      },
    },
  });

  const raw = (interaction.output_text || '{}').trim();
  const parsed = JSON.parse(raw) as Partial<AiInsightRecord>;

  return {
    scope: 'admin',
    summaryText: parsed.summaryText || 'Ringkasan AI berhasil diperbarui dari data terbaru.',
    highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
    riskPatients: Array.isArray(parsed.riskPatients) ? parsed.riskPatients : [],
    recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
    generatedAt: new Date().toISOString(),
    model: 'gemini-helium',
    disclaimer: CLINICAL_DISCLAIMER,
  };
}

export async function generatePatientAiInsight(
  db: TensiCareDB,
  respondent: Respondent
): Promise<AiInsightRecord> {
  const ai = createGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada Settings > Secrets.');
  }

  const subs = db.questionnaireSubmissions || [];
  const latestMmas = getLatestSubmission(subs, respondent.code, 'mmas8');
  const latestHkls = getLatestSubmission(subs, respondent.code, 'hkls');
  const meds = (respondent.assignedMedications || [])
    .filter((m) => m.active)
    .map((m) => `${m.drugName} (${m.category}, ${m.dose}, jadwal: ${m.schedule})`)
    .join('; ');
  const completedCount = (respondent.completedModules || []).length;
  const totalModules = db.educationModules.filter((m) => m.validated).length;

  const prompt = `Buat saran edukasi pribadi singkat, hangat, dan ramah lansia dalam Bahasa Indonesia untuk pasien hipertensi berikut:
- Nama sapaan: ${respondent.fullName || respondent.label}
- Usia: ${respondent.age ?? '-'} tahun
- Tekanan darah terakhir: ${respondent.lastSystolic && respondent.lastDiastolic ? `${respondent.lastSystolic}/${respondent.lastDiastolic} mmHg` : 'belum dicatat'}
- Komorbid: ${(respondent.comorbidities || []).join(', ') || 'tidak ada'}
- Skor kepatuhan terakhir (MMAS-8, maks 8): ${latestMmas ? `${latestMmas.score}/8 (${latestMmas.category})` : 'belum diisi'}
- Skor pengetahuan terakhir (HK-LS, maks 100): ${latestHkls ? `${latestHkls.score}/100 (${latestHkls.category})` : 'belum diisi'}
- Obat aktif: ${meds || 'belum tercatat'}
- Progres Edukasi: ${completedCount} dari ${totalModules} modul selesai.

Berikan semangat, pengingat minum obat yang aman, dan 2-3 saran praktis sehari-hari tanpa mendiagnosis atau mengubah dosis obat.`;

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    system_instruction:
      'Gunakan Bahasa Indonesia yang sangat ramah, sederhana, dan jelas bagi pasien lanjut usia. Jangan memberi diagnosis atau mengubah dosis obat.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          summaryText: {
            type: 'string',
            description: 'Sapaan dan ringkasan singkat kondisi kepatuhan & pengetahuan pribadi pasien.',
          },
          highlights: {
            type: 'array',
            items: { type: 'string' },
            description: '2-3 poin pencapaian atau hal yang perlu diperhatikan pasien.',
          },
          recommendations: {
            type: 'array',
            items: { type: 'string' },
            description: '3 saran harian sederhana dan praktis.',
          },
        },
        required: ['summaryText', 'highlights', 'recommendations'],
      },
    },
  });

  const raw = (interaction.output_text || '{}').trim();
  const parsed = JSON.parse(raw) as Partial<AiInsightRecord>;

  return {
    scope: respondent.code.toUpperCase(),
    summaryText: parsed.summaryText || 'Tetap semangat menjaga tekanan darah dan minum obat sesuai jadwal.',
    highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
    recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
    generatedAt: new Date().toISOString(),
    model: 'gemini-helium',
    disclaimer: CLINICAL_DISCLAIMER,
  };
}

export function buildFallbackNoteFromError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('GEMINI_API_KEY')) {
    return 'GEMINI_API_KEY belum tersedia di Settings > Secrets.';
  }
  return msg;
}
