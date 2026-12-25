import React from 'react';
import { BarChart3, Download, Info, MessageSquareQuote, Star } from 'lucide-react';
import type { DescriptiveStatBlock, ResearchAnalyticsSummary } from '../types';

interface AdminAnalyticsTabProps {
  analytics: ResearchAnalyticsSummary | null;
  exporting: boolean;
  onExportExcel: () => void;
}

const STAT_ROWS: {
  key: keyof ResearchAnalyticsSummary['scores'];
  label: string;
}[] = [
  { key: 'pretest', label: 'Skor Pretest (Eksternal)' },
  { key: 'posttest', label: 'Skor Posttest (Eksternal)' },
  { key: 'pairedDelta', label: 'Selisih Berpasangan (Post - Pre)' },
  { key: 'nGain', label: 'Normalized Gain (N-Gain)' },
];

export const AdminAnalyticsTab: React.FC<AdminAnalyticsTabProps> = ({
  analytics,
  exporting,
  onExportExcel,
}) => {
  if (!analytics) {
    return (
      <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-8 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 text-center text-[#6E6F73] dark:text-[#A6B2C7]">
        Memuat ringkasan analitik penelitian...
      </div>
    );
  }

  const maxAgeCount = Math.max(1, ...analytics.demographicDistribution.byAgeGroup.map((d) => d.count));
  const maxGenderCount = Math.max(1, ...analytics.demographicDistribution.byGender.map((d) => d.count));
  const totalResp = Math.max(1, analytics.totalRespondents);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#E7E2DE]/65 dark:bg-[#1E293D] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#5C6B8A] dark:text-[#8DA5D1]" />
            <span>Statistik Deskriptif &amp; Analitik Penelitian</span>
          </h2>
          <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
            Rekapitulasi deskriptif partisipasi responden, penyelesaian modul edukasi, dan skor
            pretest/posttest eksternal.
          </p>
        </div>

        <button
          type="button"
          onClick={onExportExcel}
          disabled={exporting}
          className="min-h-[44px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>{exporting ? 'Menyiapkan...' : 'Ekspor Excel + Statistik'}</span>
        </button>
      </div>

      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-4 sm:p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18">
          <p className="text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7]">Total Responden (N)</p>
          <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums mt-1">
            {analytics.totalRespondents}
          </p>
          <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] mt-0.5 tabular-nums">
            Aktif: {analytics.activeRespondents}
          </p>
        </div>

        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-4 sm:p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18">
          <p className="text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7]">Persetujuan Penelitian</p>
          <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums mt-1">
            {analytics.consentRate}%
          </p>
          <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] mt-0.5 tabular-nums">
            {analytics.consentedCount} dari {analytics.totalRespondents} setuju
          </p>
        </div>

        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-4 sm:p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18">
          <p className="text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7]">Sampel Berpasangan (Pre-Post)</p>
          <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums mt-1">
            {analytics.scores.pairedSampleCount}
          </p>
          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5 tabular-nums">
            Missing: {analytics.scores.pairedDelta.missing}
          </p>
        </div>

        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-4 sm:p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18">
          <p className="text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7]">Rata-rata Selisih (Δ)</p>
          <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums mt-1">
            {analytics.scores.pairedDelta.mean !== null
              ? `${analytics.scores.pairedDelta.mean >= 0 ? '+' : ''}${analytics.scores.pairedDelta.mean}`
              : '-'}
          </p>
          <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] mt-0.5 tabular-nums">
            Mean N-Gain: {analytics.scores.nGain.mean ?? '-'}
          </p>
        </div>
      </div>

      {/* Descriptive Statistics Table */}
      <div className="bg-white dark:bg-[#161E2E] rounded-2xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Ringkasan Statistik Skor Pengetahuan (Deskriptif)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F6F3] dark:bg-[#1E293D] text-[#6E6F73] dark:text-[#A6B2C7]">
              <tr>
                <th className="px-4 py-3 font-semibold">Variabel</th>
                <th className="px-4 py-3 font-semibold">N Valid</th>
                <th className="px-4 py-3 font-semibold">Missing</th>
                <th className="px-4 py-3 font-semibold">Mean</th>
                <th className="px-4 py-3 font-semibold">SD</th>
                <th className="px-4 py-3 font-semibold">Median</th>
                <th className="px-4 py-3 font-semibold">Min – Max</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2F3A55]/10 dark:divide-[#8DA5D1]/15">
              {STAT_ROWS.map((row) => {
                const block = analytics.scores[row.key] as DescriptiveStatBlock;
                return (
                  <tr key={row.key} className="hover:bg-[#F5F6F3]/60 dark:hover:bg-[#1E293D]/60">
                    <td className="px-4 py-3 font-medium text-[#2F3A55] dark:text-[#EBF0F7]">{row.label}</td>
                    <td className="px-4 py-3 tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]">{block.n}</td>
                    <td className="px-4 py-3 tabular-nums text-[#6E6F73] dark:text-[#A6B2C7]">{block.missing}</td>
                    <td className="px-4 py-3 tabular-nums font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                      {block.mean ?? '-'}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[#6E6F73] dark:text-[#A6B2C7]">{block.sd ?? '-'}</td>
                    <td className="px-4 py-3 tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]">{block.median ?? '-'}</td>
                    <td className="px-4 py-3 tabular-nums text-[#6E6F73] dark:text-[#A6B2C7]">
                      {block.min !== null && block.max !== null ? `${block.min} – ${block.max}` : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Demographics & Module Completion */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-5">
          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Distribusi Demografi Responden</h3>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] uppercase tracking-wide">
              Kelompok Usia
            </p>
            {analytics.demographicDistribution.byAgeGroup.map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-[#2F3A55] dark:text-[#EBF0F7]">{item.label}</span>
                  <span className="font-semibold tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]">{item.count}</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#F5F6F3] dark:bg-[#1E293D] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2F3A55] dark:bg-[#8DA5D1]"
                    style={{ width: `${Math.round((item.count / maxAgeCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-2 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
            <p className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] uppercase tracking-wide">
              Jenis Kelamin
            </p>
            {analytics.demographicDistribution.byGender.map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-[#2F3A55] dark:text-[#EBF0F7]">{item.label}</span>
                  <span className="font-semibold tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]">{item.count}</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#F5F6F3] dark:bg-[#1E293D] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#5C6B8A] dark:bg-[#7184A8]"
                    style={{ width: `${Math.round((item.count / maxGenderCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4">
          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Penyelesaian Modul Edukasi oleh Responden
          </h3>
          <div className="space-y-3">
            {analytics.completedModuleCounts.map((mod) => {
              const pct = Math.round((mod.count / totalResp) * 100);
              return (
                <div key={mod.moduleId} className="space-y-1">
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="text-[#2F3A55] dark:text-[#EBF0F7] truncate">{mod.title}</span>
                    <span className="font-semibold tabular-nums text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0">
                      {mod.count}/{analytics.totalRespondents} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F5F6F3] dark:bg-[#1E293D] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#5C6B8A] dark:bg-[#8DA5D1]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Patient Satisfaction Survey Summary */}
      {analytics.satisfactionSurvey && (
        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
                <Star className="w-5 h-5 text-[#5C6B8A] dark:text-[#8DA5D1]" />
                <span>Rekap Survei Kepuasan Pasien</span>
              </h3>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5">
                Skala penilaian 1 (Sangat Kurang) hingga 5 (Sangat Puas) yang diisi mandiri oleh pasien
              </p>
            </div>
            <span className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
              {analytics.satisfactionSurvey.responseCount}/{analytics.totalRespondents} responden (
              {analytics.satisfactionSurvey.responseRatePct}%)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {analytics.satisfactionSurvey.susStats && (
              <div className="rounded-xl bg-[#2F3A55] dark:bg-[#23324D] text-white p-4 border border-[#2F3A55] dark:border-[#8DA5D1]/30 space-y-1">
                <p className="text-xs font-medium text-[#DCE6F7]/85">Skor Rata-Rata SUS (0–100)</p>
                <p className="text-2xl font-bold tabular-nums">
                  {analytics.satisfactionSurvey.susStats.mean !== null
                    ? `${analytics.satisfactionSurvey.susStats.mean}`
                    : '-'}
                </p>
                <p className="text-[0.6875rem] text-[#DCE6F7]/85 tabular-nums">
                  N = {analytics.satisfactionSurvey.susStats.n}
                  {analytics.satisfactionSurvey.susStats.n > 0
                    ? ` · ${analytics.satisfactionSurvey.susAcceptableCount ?? 0} layak (≥68)`
                    : ' · Tolok ukur ≥68'}
                </p>
              </div>
            )}
            {[
              {
                label: 'Kepuasan Keseluruhan',
                block: analytics.satisfactionSurvey.ratingStats,
              },
              {
                label: 'Kemudahan Pakai (Lansia)',
                block: analytics.satisfactionSurvey.easeOfUseStats,
              },
              {
                label: 'Kualitas Materi Edukasi',
                block: analytics.satisfactionSurvey.contentRatingStats,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] p-4 border border-[#2F3A55]/10 dark:border-white/10 space-y-1"
              >
                <p className="text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7]">{item.label}</p>
                <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                  {item.block.mean !== null ? `${item.block.mean} / 5` : '-'}
                </p>
                <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
                  N = {item.block.n}
                  {item.block.sd !== null ? ` · SD ${item.block.sd}` : ''}
                </p>
              </div>
            ))}
          </div>

          {analytics.satisfactionSurvey.recentFeedback.filter((f) => f.comments.trim()).length > 0 ? (
            <div className="space-y-2.5 pt-2 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
              <p className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] uppercase tracking-wide flex items-center gap-1.5">
                <MessageSquareQuote className="w-3.5 h-3.5" />
                <span>Masukan Terbaru Responden (Anonim)</span>
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {analytics.satisfactionSurvey.recentFeedback
                  .filter((f) => f.comments.trim())
                  .slice(0, 6)
                  .map((fb) => (
                    <div
                      key={`${fb.respondentCode}-${fb.submittedAt}`}
                      className="rounded-xl bg-[#F5F6F3]/80 dark:bg-[#1E293D]/80 border border-[#2F3A55]/10 dark:border-white/10 p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                          {fb.respondentCode}
                        </span>
                        <span className="text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums font-semibold">
                          Skor {fb.rating}/5 · Mudah {fb.easeOfUse}/5
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#2F3A55] dark:text-[#EBF0F7] leading-relaxed">
                        &ldquo;{fb.comments}&rdquo;
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
              Belum ada komentar tertulis dari responden pada survei kepuasan.
            </p>
          )}
        </div>
      )}

      {/* Methodology & Formulas */}
      <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 p-5 space-y-3 text-sm text-[#2F3A55] dark:text-[#EBF0F7]">
        <div className="flex items-start gap-2.5">
          <Info className="w-5 h-5 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-0.5" />
          <p className="leading-relaxed">{analytics.methodologyNote}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
          <p>• {analytics.formulas.mean}</p>
          <p>• {analytics.formulas.sd}</p>
          <p>• {analytics.formulas.median}</p>
          <p>• {analytics.formulas.delta}</p>
          <p className="md:col-span-2">• {analytics.formulas.nGain}</p>
        </div>
      </div>
    </div>
  );
};
