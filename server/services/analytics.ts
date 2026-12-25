import type {
  DescriptiveStatBlock,
  MedicationSchedule,
  ResearchAnalyticsSummary,
  TensiCareDB,
} from '../../src/types.ts';

const JAKARTA_TZ = 'Asia/Jakarta';

export function getJakartaDateString(input: Date | string = new Date()): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: JAKARTA_TZ }).format(new Date());
  }
  return new Intl.DateTimeFormat('en-CA', { timeZone: JAKARTA_TZ }).format(date);
}

export function formatJakartaDateTime(input: string | null | undefined): string {
  if (!input) return '-';
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: JAKARTA_TZ,
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function getJakartaDayLabel(date: Date): string {
  const shortDay = new Intl.DateTimeFormat('en-US', {
    timeZone: JAKARTA_TZ,
    weekday: 'short',
  }).format(date);
  const map: Record<string, string> = {
    Sun: 'Min',
    Mon: 'Sen',
    Tue: 'Sel',
    Wed: 'Rab',
    Thu: 'Kam',
    Fri: 'Jum',
    Sat: 'Sab',
  };
  return map[shortDay] || shortDay;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function computeDescriptiveStat(
  values: number[],
  totalEligible: number
): DescriptiveStatBlock {
  const clean = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  const n = clean.length;
  const missing = Math.max(0, totalEligible - n);

  if (n === 0) {
    return {
      n: 0,
      missing,
      mean: null,
      sd: null,
      median: null,
      min: null,
      max: null,
    };
  }

  const sorted = [...clean].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;

  let sd: number | null = null;
  if (n >= 2) {
    const sqDiffSum = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0);
    sd = Math.sqrt(sqDiffSum / (n - 1));
  }

  const mid = Math.floor(n / 2);
  const median = n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

  return {
    n,
    missing,
    mean: round2(mean),
    sd: sd !== null ? round2(sd) : null,
    median: round2(median),
    min: round2(sorted[0]),
    max: round2(sorted[n - 1]),
  };
}

export function computeResearchAnalytics(db: TensiCareDB): ResearchAnalyticsSummary {
  const totalRespondents = db.respondents.length;
  const activeRespondents = db.respondents.filter((r) => r.status === 'active').length;
  const consentedCount = db.respondents.filter((r) => r.consented).length;
  const consentRate =
    totalRespondents > 0 ? Math.round((consentedCount / totalRespondents) * 100) : 0;

  const preScores: number[] = [];
  const postScores: number[] = [];
  const pairedDeltas: number[] = [];
  const nGains: number[] = [];

  for (const r of db.respondents) {
    if (typeof r.pretestScore === 'number' && Number.isFinite(r.pretestScore)) {
      preScores.push(r.pretestScore);
    }
    if (typeof r.posttestScore === 'number' && Number.isFinite(r.posttestScore)) {
      postScores.push(r.posttestScore);
    }
    if (
      typeof r.pretestScore === 'number' &&
      Number.isFinite(r.pretestScore) &&
      typeof r.posttestScore === 'number' &&
      Number.isFinite(r.posttestScore)
    ) {
      const delta = r.posttestScore - r.pretestScore;
      pairedDeltas.push(delta);
      if (r.pretestScore < 100) {
        nGains.push(delta / (100 - r.pretestScore));
      }
    }
  }

  const ageLabels: ('Dewasa Muda' | 'Paruh Baya' | 'Lansia')[] = [
    'Dewasa Muda',
    'Paruh Baya',
    'Lansia',
  ];
  const byAgeGroup = ageLabels.map((label) => ({
    label,
    count: db.respondents.filter((r) => r.ageGroup === label).length,
  }));

  const genderLabels: ('Perempuan' | 'Laki-laki')[] = ['Perempuan', 'Laki-laki'];
  const byGender = genderLabels.map((label) => ({
    label,
    count: db.respondents.filter((r) => r.gender === label).length,
  }));

  const sortedModules = [...db.educationModules].sort((a, b) => a.order - b.order);
  const completedModuleCounts = sortedModules.map((mod) => ({
    moduleId: mod.id,
    title: mod.title,
    count: db.respondents.filter((r) => (r.completedModules || []).includes(mod.id)).length,
  }));

  const surveyRatings: number[] = [];
  const surveyEase: number[] = [];
  const surveyContent: number[] = [];
  const surveySusScores: number[] = [];
  let susAcceptableCount = 0;
  const recentFeedback: {
    respondentCode: string;
    rating: number;
    easeOfUse: number;
    contentRating: number;
    susScore?: number;
    susCategory?: string;
    comments: string;
    submittedAt: string;
  }[] = [];

  for (const r of db.respondents) {
    if (r.satisfactionSurvey) {
      surveyRatings.push(r.satisfactionSurvey.rating);
      surveyEase.push(r.satisfactionSurvey.easeOfUse);
      surveyContent.push(r.satisfactionSurvey.contentRating);
      if (
        typeof r.satisfactionSurvey.susScore === 'number' &&
        Number.isFinite(r.satisfactionSurvey.susScore)
      ) {
        surveySusScores.push(r.satisfactionSurvey.susScore);
        if (r.satisfactionSurvey.susScore >= 68) {
          susAcceptableCount += 1;
        }
      }
      recentFeedback.push({
        respondentCode: r.code,
        rating: r.satisfactionSurvey.rating,
        easeOfUse: r.satisfactionSurvey.easeOfUse,
        contentRating: r.satisfactionSurvey.contentRating,
        ...(r.satisfactionSurvey.susScore !== undefined
          ? { susScore: r.satisfactionSurvey.susScore }
          : {}),
        ...(r.satisfactionSurvey.susCategory
          ? { susCategory: r.satisfactionSurvey.susCategory }
          : {}),
        comments: r.satisfactionSurvey.comments || '',
        submittedAt: r.satisfactionSurvey.submittedAt,
      });
    }
  }

  recentFeedback.sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt));

  return {
    totalRespondents,
    activeRespondents,
    consentedCount,
    consentRate,
    completedModuleCounts,
    demographicDistribution: {
      byAgeGroup,
      byGender,
    },
    scores: {
      pretest: computeDescriptiveStat(preScores, totalRespondents),
      posttest: computeDescriptiveStat(postScores, totalRespondents),
      pairedDelta: computeDescriptiveStat(pairedDeltas, totalRespondents),
      nGain: computeDescriptiveStat(nGains, pairedDeltas.length),
      pairedSampleCount: pairedDeltas.length,
    },
    satisfactionSurvey: {
      responseCount: recentFeedback.length,
      responseRatePct:
        totalRespondents > 0 ? Math.round((recentFeedback.length / totalRespondents) * 100) : 0,
      ratingStats: computeDescriptiveStat(surveyRatings, totalRespondents),
      easeOfUseStats: computeDescriptiveStat(surveyEase, totalRespondents),
      contentRatingStats: computeDescriptiveStat(surveyContent, totalRespondents),
      susStats: computeDescriptiveStat(surveySusScores, totalRespondents),
      susAcceptableCount,
      recentFeedback: recentFeedback.slice(0, 15),
    },
    methodologyNote:
      'Statistik ini menyajikan ringkasan deskriptif atas skor pretest/posttest eksternal dan kuesioner System Usability Scale (SUS, tolok ukur ≥ 68) yang tercatat. Pengujian inferensial (seperti uji-t berpasangan atau Wilcoxon) perlu dilakukan pada perangkat lunak statistik penelitian sesuai desain studi dan kecukupan ukuran sampel.',
    formulas: {
      mean: 'Rata-rata = Σx / n',
      sd: 'Simpangan baku sampel (SD) = √[ Σ(x - x̄)² / (n - 1) ], dihitung jika n ≥ 2',
      median: 'Nilai tengah dari data terurut (rata-rata dua nilai tengah jika n genap)',
      delta: 'Selisih berpasangan (Δ) = Skor Posttest - Skor Pretest',
      nGain: 'N-Gain = (Posttest - Pretest) / (100 - Pretest), untuk responden dengan Pretest < 100',
    },
  };
}

export function computeScheduleAdherencePct(
  schedules: MedicationSchedule[],
  todayDateWib: string,
  days: number
): number {
  const active = schedules.filter((s) => s.enabled);
  if (active.length === 0) return 0;

  const todayMs = Date.parse(`${todayDateWib}T00:00:00Z`);
  if (Number.isNaN(todayMs)) return 0;

  let expectedSum = 0;
  let takenSum = 0;

  for (const s of active) {
    const createdStr = getJakartaDateString(s.createdAt || todayDateWib);
    const createdMs = Date.parse(`${createdStr}T00:00:00Z`);
    const daysSinceCreate = Number.isNaN(createdMs)
      ? 1
      : Math.max(1, Math.floor((todayMs - createdMs) / 86400000) + 1);
    const windowDays = Math.min(days, daysSinceCreate);
    const windowStartMs = todayMs - (windowDays - 1) * 86400000;

    const dateSet = new Set(Array.isArray(s.takenHistoryDates) ? s.takenHistoryDates : []);
    if (s.lastTakenDate) {
      dateSet.add(s.lastTakenDate);
    }

    let takenInWindow = 0;
    for (const dStr of dateSet) {
      const dMs = Date.parse(`${dStr}T00:00:00Z`);
      if (!Number.isNaN(dMs) && dMs >= windowStartMs && dMs <= todayMs) {
        takenInWindow += 1;
      }
    }

    expectedSum += windowDays;
    takenSum += Math.min(windowDays, takenInWindow);
  }

  if (expectedSum === 0) return 0;
  return Math.min(100, Math.round((takenSum / expectedSum) * 100));
}

