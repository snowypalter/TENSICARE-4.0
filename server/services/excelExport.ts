import ExcelJS from 'exceljs';
import type { TensiCareDB } from '../../src/types.ts';
import { sanitizeExcelCell } from '../security/excel.ts';
import {
  computeDescriptiveStat,
  computeResearchAnalytics,
  computeScheduleAdherencePct,
  formatJakartaDateTime,
  getJakartaDateString,
} from './analytics.ts';

export async function buildResearchWorkbook(db: TensiCareDB): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TensiCare Research Platform';
  workbook.created = new Date();
  const todayDateWib = getJakartaDateString(new Date());

  // Sheet 1: Responden & Skor (Preserved structure + formula-injection sanitization)
  const respSheet = workbook.addWorksheet('Responden & Skor');
  respSheet.columns = [
    { header: 'Kode Responden', key: 'code', width: 18 },
    { header: 'Label Peserta', key: 'label', width: 28 },
    { header: 'Kelompok Usia', key: 'ageGroup', width: 16 },
    { header: 'Jenis Kelamin', key: 'gender', width: 15 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Persetujuan', key: 'consented', width: 16 },
    { header: 'Waktu Persetujuan (WIB)', key: 'consentedAt', width: 24 },
    { header: 'Modul Selesai', key: 'completedModulesCount', width: 15 },
    { header: 'Skor Pretest (Eksternal)', key: 'pretestScore', width: 22 },
    { header: 'Skor Posttest (Eksternal)', key: 'posttestScore', width: 22 },
    { header: 'Selisih Skor', key: 'delta', width: 15 },
    { header: 'N-Gain', key: 'nGain', width: 14 },
    { header: 'Catatan Peneliti', key: 'scoreNotes', width: 38 },
    { header: 'Rata-rata Kuis Modul (%)', key: 'avgQuizPct', width: 22 },
    { header: 'Kepatuhan Obat 7 Hari (%)', key: 'adherence7dPct', width: 24 },
    { header: 'Skor SUS (0-100)', key: 'surveySusScore', width: 18 },
    { header: 'Kategori SUS', key: 'surveySusCategory', width: 28 },
    { header: 'Rating Kepuasan (1-5)', key: 'surveyRating', width: 20 },
    { header: 'Kemudahan Pakai (1-5)', key: 'surveyEaseOfUse', width: 20 },
    { header: 'Kualitas Materi (1-5)', key: 'surveyContentRating', width: 20 },
    { header: 'Komentar Survei', key: 'surveyComments', width: 40 },
    { header: 'Waktu Survei (WIB)', key: 'surveySubmittedAt', width: 24 },
  ];
  respSheet.getRow(1).font = { bold: true };

  for (const r of db.respondents) {
    const delta =
      r.pretestScore !== null && r.posttestScore !== null
        ? Math.round((r.posttestScore - r.pretestScore) * 100) / 100
        : null;
    const nGain =
      delta !== null && r.pretestScore !== null && r.pretestScore < 100
        ? Math.round((delta / (100 - r.pretestScore)) * 100) / 100
        : null;

    const quizEntries = Object.values(r.moduleQuizScores || {});
    const avgQuizPct =
      quizEntries.length > 0
        ? Math.round(
            (quizEntries.reduce(
              (acc, q) => acc + (q.total > 0 ? (q.score / q.total) * 100 : 0),
              0
            ) /
              quizEntries.length) *
              10
          ) / 10
        : null;

    const respScheds = (db.medicationSchedules || []).filter((s) => s.respondentCode === r.code);
    const hasActiveSched = respScheds.some((s) => s.enabled);
    const adherence7dPct = hasActiveSched
      ? computeScheduleAdherencePct(respScheds, todayDateWib, 7)
      : null;

    respSheet.addRow({
      code: sanitizeExcelCell(r.code),
      label: sanitizeExcelCell(r.label),
      ageGroup: sanitizeExcelCell(r.ageGroup),
      gender: sanitizeExcelCell(r.gender),
      status: r.status === 'active' ? 'Aktif' : 'Nonaktif',
      consented: r.consented ? 'Setuju' : 'Belum Setuju',
      consentedAt: sanitizeExcelCell(formatJakartaDateTime(r.consentedAt)),
      completedModulesCount: (r.completedModules || []).length,
      pretestScore: r.pretestScore !== null ? r.pretestScore : '-',
      posttestScore: r.posttestScore !== null ? r.posttestScore : '-',
      delta: delta !== null ? delta : '-',
      nGain: nGain !== null ? nGain : '-',
      scoreNotes: sanitizeExcelCell(r.scoreNotes || '-'),
      avgQuizPct: avgQuizPct !== null ? avgQuizPct : '-',
      adherence7dPct: adherence7dPct !== null ? adherence7dPct : '-',
      surveySusScore:
        typeof r.satisfactionSurvey?.susScore === 'number' ? r.satisfactionSurvey.susScore : '-',
      surveySusCategory: sanitizeExcelCell(r.satisfactionSurvey?.susCategory || '-'),
      surveyRating: r.satisfactionSurvey ? r.satisfactionSurvey.rating : '-',
      surveyEaseOfUse: r.satisfactionSurvey ? r.satisfactionSurvey.easeOfUse : '-',
      surveyContentRating: r.satisfactionSurvey ? r.satisfactionSurvey.contentRating : '-',
      surveyComments: sanitizeExcelCell(r.satisfactionSurvey?.comments || '-'),
      surveySubmittedAt: sanitizeExcelCell(
        formatJakartaDateTime(r.satisfactionSurvey?.submittedAt)
      ),
    });
  }

  // Sheet 2: Log Aktivitas
  const actSheet = workbook.addWorksheet('Log Aktivitas');
  actSheet.columns = [
    { header: 'Waktu (WIB)', key: 'timestamp', width: 24 },
    { header: 'Kode Responden', key: 'respondentCode', width: 18 },
    { header: 'Jenis Aktivitas', key: 'action', width: 20 },
    { header: 'Detail', key: 'detail', width: 54 },
  ];
  actSheet.getRow(1).font = { bold: true };
  for (const l of db.activityLogs) {
    actSheet.addRow({
      timestamp: sanitizeExcelCell(formatJakartaDateTime(l.timestamp)),
      respondentCode: sanitizeExcelCell(l.respondentCode),
      action: sanitizeExcelCell(l.action),
      detail: sanitizeExcelCell(l.detail),
    });
  }

  // Sheet 3: Percakapan Ditandai
  const flagSheet = workbook.addWorksheet('Percakapan Ditandai');
  flagSheet.columns = [
    { header: 'Waktu (WIB)', key: 'createdAt', width: 24 },
    { header: 'Kode Responden', key: 'respondentCode', width: 18 },
    { header: 'Tingkat', key: 'severity', width: 14 },
    { header: 'Alasan Penandaan', key: 'flagReason', width: 36 },
    { header: 'Pesan Pasien', key: 'userMessage', width: 45 },
    { header: 'Respon AI', key: 'aiResponse', width: 45 },
    { header: 'Status Tinjauan', key: 'status', width: 16 },
    { header: 'Catatan Peninjau', key: 'reviewerNotes', width: 36 },
  ];
  flagSheet.getRow(1).font = { bold: true };
  for (const f of db.flaggedConversations) {
    flagSheet.addRow({
      createdAt: sanitizeExcelCell(formatJakartaDateTime(f.createdAt)),
      respondentCode: sanitizeExcelCell(f.respondentCode),
      severity: sanitizeExcelCell(f.severity),
      flagReason: sanitizeExcelCell(f.flagReason),
      userMessage: sanitizeExcelCell(f.userMessage),
      aiResponse: sanitizeExcelCell(f.aiResponse),
      status: sanitizeExcelCell(f.status === 'reviewed' ? 'Sudah Ditinjau' : 'Perlu Tinjauan'),
      reviewerNotes: sanitizeExcelCell(f.reviewerNotes || '-'),
    });
  }

  // Sheet 4: Ringkasan Statistik Deskriptif
  const analytics = computeResearchAnalytics(db);
  const statSheet = workbook.addWorksheet('Ringkasan Statistik');
  statSheet.columns = [
    { header: 'Metrik', key: 'metric', width: 32 },
    { header: 'N Valid', key: 'n', width: 12 },
    { header: 'Missing', key: 'missing', width: 12 },
    { header: 'Mean', key: 'mean', width: 14 },
    { header: 'SD', key: 'sd', width: 14 },
    { header: 'Median', key: 'median', width: 14 },
    { header: 'Min', key: 'min', width: 12 },
    { header: 'Max', key: 'max', width: 12 },
  ];
  statSheet.getRow(1).font = { bold: true };

  const statRows: { label: string; block: typeof analytics.scores.pretest }[] = [
    { label: 'Skor Pretest Eksternal', block: analytics.scores.pretest },
    { label: 'Skor Posttest Eksternal', block: analytics.scores.posttest },
    { label: 'Selisih Berpasangan (Delta)', block: analytics.scores.pairedDelta },
    { label: 'Normalized Gain (N-Gain)', block: analytics.scores.nGain },
    ...(analytics.satisfactionSurvey
      ? [
          ...(analytics.satisfactionSurvey.susStats
            ? [
                {
                  label: 'Skor SUS Kepraktisan (0-100, layak ≥68)',
                  block: analytics.satisfactionSurvey.susStats,
                },
              ]
            : []),
          {
            label: 'Skor Kepuasan Umum (1-5)',
            block: analytics.satisfactionSurvey.ratingStats,
          },
          {
            label: 'Skor Kemudahan Pakai Lansia (1-5)',
            block: analytics.satisfactionSurvey.easeOfUseStats,
          },
          {
            label: 'Skor Kualitas Materi Edukasi (1-5)',
            block: analytics.satisfactionSurvey.contentRatingStats,
          },
        ]
      : []),
  ];

  for (const row of statRows) {
    statSheet.addRow({
      metric: row.label,
      n: row.block.n,
      missing: row.block.missing,
      mean: row.block.mean ?? '-',
      sd: row.block.sd ?? '-',
      median: row.block.median ?? '-',
      min: row.block.min ?? '-',
      max: row.block.max ?? '-',
    });
  }

  statSheet.addRow({});
  statSheet.addRow({ metric: 'Catatan Metodologi', n: sanitizeExcelCell(analytics.methodologyNote) });
  statSheet.addRow({ metric: 'Rumus Mean', n: analytics.formulas.mean });
  statSheet.addRow({ metric: 'Rumus SD', n: analytics.formulas.sd });
  statSheet.addRow({ metric: 'Rumus Delta', n: analytics.formulas.delta });
  statSheet.addRow({ metric: 'Rumus N-Gain', n: analytics.formulas.nGain });

  // Sheet 5: Audit Persetujuan & Revisi
  const auditSheet = workbook.addWorksheet('Audit Persetujuan & Revisi');
  auditSheet.columns = [
    { header: 'Jenis Audit', key: 'kind', width: 20 },
    { header: 'Waktu (WIB)', key: 'timestamp', width: 22 },
    { header: 'Subjek / Entitas', key: 'subject', width: 28 },
    { header: 'Aksi', key: 'action', width: 22 },
    { header: 'Pelaku', key: 'actor', width: 24 },
    { header: 'Keterangan', key: 'detail', width: 48 },
  ];
  auditSheet.getRow(1).font = { bold: true };

  for (const c of db.consentAuditLogs || []) {
    auditSheet.addRow({
      kind: 'Persetujuan',
      timestamp: sanitizeExcelCell(formatJakartaDateTime(c.timestamp)),
      subject: sanitizeExcelCell(c.respondentCode),
      action: sanitizeExcelCell(c.action),
      actor: sanitizeExcelCell(c.actor),
      detail: sanitizeExcelCell(c.reason),
    });
  }
  for (const rev of db.contentRevisions || []) {
    auditSheet.addRow({
      kind: `Revisi ${rev.entityType}`,
      timestamp: sanitizeExcelCell(formatJakartaDateTime(rev.createdAt)),
      subject: sanitizeExcelCell(rev.entityTitle),
      action: sanitizeExcelCell(rev.action),
      actor: sanitizeExcelCell(rev.changedBy),
      detail: sanitizeExcelCell(rev.summary),
    });
  }

  return workbook;
}
