import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  MessageSquare,
  RefreshCw,
  Sparkles,
  Users,
  Activity,
  Pill,
  QrCode,
  BarChart3,
  Database,
  History,
  Printer,
  Filter,
  Search,
  Presentation,
  CheckCircle2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import type { AiInsightRecord } from '../../types';
import { formatWibDateTime, portalFetch } from '../../utils/portalApi';

interface AdminDashboardAiData {
  metrics: {
    totalPatients: number;
    avgAdherence: number | null;
    avgKnowledge: number | null;
    nonAdherentCount: number;
    monthlyTrend: {
      monthKey: string;
      label: string;
      avgAdherence: number | null;
      avgKnowledge: number | null;
      submissionsCount: number;
    }[];
    drugClassDistribution: { name: string; count: number }[];
    riskPatients: {
      id: string;
      code: string;
      name: string;
      researchGroup: string;
      mmasScore: number | null;
      hklsScore: number | null;
      lastBp: string;
      category: string;
      comorbidities: string[];
    }[];
    groupComparison: {
      group: string;
      count: number;
      avgAdherence: number;
      avgKnowledge: number;
    }[];
  };
  insight: AiInsightRecord | null;
  unreadChatCount: number;
  totalVideos: number;
  totalModules: number;
}

interface AdminDashboardAiViewProps {
  token: string;
  onNavigateTab: (tab: string) => void;
  onOpenChatForPatient: (code: string) => void;
}

export const AdminDashboardAiView: React.FC<AdminDashboardAiViewProps> = ({
  token,
  onNavigateTab,
  onOpenChatForPatient,
}) => {
  const [data, setData] = useState<AdminDashboardAiData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [riskGroupFilter, setRiskGroupFilter] = useState<string>('all');
  const [riskLevelFilter, setRiskLevelFilter] = useState<'all' | 'high' | 'medium'>('all');
  const [riskSearch, setRiskSearch] = useState<string>('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await portalFetch<AdminDashboardAiData>('/api/portal/admin/dashboard-ai', token);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dasbor AI.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRegenerateInsight = async () => {
    setGenerating(true);
    setAiError(null);
    try {
      const res = await portalFetch<{ insight: AiInsightRecord }>(
        '/api/portal/admin/dashboard-ai/regenerate',
        token,
        { method: 'POST' }
      );
      setData((prev) => (prev ? { ...prev, insight: res.insight } : prev));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Gagal membuat ulang Insight AI.');
    } finally {
      setGenerating(false);
    }
  };

  const riskGroups = useMemo(() => {
    const groups = new Set<string>();
    data?.metrics.groupComparison.forEach((g) => {
      if (g.group) groups.add(g.group);
    });
    data?.metrics.riskPatients.forEach((p) => {
      if (p.researchGroup) groups.add(p.researchGroup);
    });
    return Array.from(groups);
  }, [data]);

  const filteredRiskPatients = useMemo(() => {
    if (!data) return [];
    const query = riskSearch.trim().toLowerCase();
    return data.metrics.riskPatients.filter((p) => {
      if (riskGroupFilter !== 'all' && p.researchGroup !== riskGroupFilter) return false;
      if (riskLevelFilter === 'high' && !(p.mmasScore !== null && p.mmasScore < 4)) return false;
      if (riskLevelFilter === 'medium' && !(p.mmasScore !== null && p.mmasScore >= 4 && p.mmasScore < 6)) return false;
      if (query) {
        const hay = `${p.name} ${p.code} ${p.researchGroup} ${p.comorbidities.join(' ')}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [data, riskGroupFilter, riskLevelFilter, riskSearch]);

  const thesisStats = useMemo(() => {
    if (!data) return null;
    const { totalPatients, nonAdherentCount, groupComparison, monthlyTrend } = data.metrics;
    const adherentCount = Math.max(0, totalPatients - nonAdherentCount);
    const adherentRate = totalPatients > 0 ? Math.round((adherentCount / totalPatients) * 100) : 0;
    const totalSubmissions = monthlyTrend.reduce((sum, m) => sum + (m.submissionsCount || 0), 0);

    const findByKeyword = (keywords: string[]) =>
      groupComparison.find((g) => keywords.some((k) => g.group.toLowerCase().includes(k)));
    const primaryGroup =
      findByKeyword(['aplikasi', 'intervensi', 'eksperimen']) || groupComparison[0] || null;
    const controlGroup =
      findByKeyword(['kontrol', 'pembanding']) || (groupComparison.length > 1 ? groupComparison[1] : null);

    const hasComparison =
      primaryGroup !== null && controlGroup !== null && primaryGroup.group !== controlGroup.group;
    const adherenceDelta = hasComparison
      ? Number((primaryGroup.avgAdherence - controlGroup.avgAdherence).toFixed(2))
      : null;
    const knowledgeDelta = hasComparison
      ? Number((primaryGroup.avgKnowledge - controlGroup.avgKnowledge).toFixed(1))
      : null;

    return {
      adherentCount,
      adherentRate,
      totalSubmissions,
      primaryGroup,
      controlGroup,
      hasComparison,
      adherenceDelta,
      knowledgeDelta,
    };
  }, [data]);

  const hasActiveFilter =
    riskGroupFilter !== 'all' || riskLevelFilter !== 'all' || riskSearch.trim() !== '';

  const resetRiskFilters = () => {
    setRiskGroupFilter('all');
    setRiskLevelFilter('all');
    setRiskSearch('');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-rose-200 dark:border-rose-900/50 p-6 space-y-3">
        <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
          {error || 'Data dasbor tidak tersedia.'}
        </p>
        <button
          type="button"
          onClick={() => void loadData()}
          className="px-4 py-2 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:text-[#0E1420] text-white text-sm font-semibold cursor-pointer"
        >
          Muat Ulang
        </button>
      </div>
    );
  }

  const { metrics, insight } = data;
  const printedAtLabel = formatWibDateTime(new Date().toISOString());

  return (
    <>
      {/* Print-Only Executive Research Summary Sheet */}
      <article className="hidden print:block text-slate-900 bg-white space-y-6 p-2">
        <div className="border-b-2 border-[#2F3A55] pb-4 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#2F3A55]">
              Laporan Ringkasan Riset TensiCare
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Pemantauan Kepatuhan Minum Obat (MMAS-8) &amp; Pengetahuan Hipertensi (HK-LS)
            </p>
          </div>
          <div className="text-right text-xs text-slate-600 shrink-0">
            <p className="font-semibold text-[#2F3A55]">Tim Pengembang TensiCare</p>
            <p>Andika, Nur Abdullah &amp; Syahrul</p>
            <p className="mt-1">Dicetak: {printedAtLabel}</p>
          </div>
        </div>

        <section className="grid grid-cols-4 gap-3">
          <div className="border border-slate-300 rounded-lg p-3">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500">Total Pasien</p>
            <p className="text-xl font-bold text-[#2F3A55] mt-1">{metrics.totalPatients}</p>
            <p className="text-[0.6875rem] text-slate-600">
              {thesisStats ? `${thesisStats.adherentRate}% patuh baik/sedang` : '-'}
            </p>
          </div>
          <div className="border border-slate-300 rounded-lg p-3">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500">Rata-rata MMAS-8</p>
            <p className="text-xl font-bold text-[#2F3A55] mt-1">
              {metrics.avgAdherence !== null ? `${metrics.avgAdherence} / 8` : '-'}
            </p>
            <p className="text-[0.6875rem] text-slate-600">Kepatuhan minum obat</p>
          </div>
          <div className="border border-slate-300 rounded-lg p-3">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500">Rata-rata HK-LS</p>
            <p className="text-xl font-bold text-[#2F3A55] mt-1">
              {metrics.avgKnowledge !== null ? `${metrics.avgKnowledge} / 100` : '-'}
            </p>
            <p className="text-[0.6875rem] text-slate-600">Pengetahuan hipertensi</p>
          </div>
          <div className="border border-slate-300 rounded-lg p-3">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500">Perlu Pendampingan</p>
            <p className="text-xl font-bold text-amber-800 mt-1">{metrics.nonAdherentCount}</p>
            <p className="text-[0.6875rem] text-slate-600">Skor MMAS-8 &lt; 6</p>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#2F3A55] border-b border-slate-300 pb-1">
            Perbandingan Antar Kelompok
          </h2>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300">
                <th className="py-2 px-3 font-semibold">Kelompok</th>
                <th className="py-2 px-3 font-semibold text-right">Jumlah Pasien</th>
                <th className="py-2 px-3 font-semibold text-right">Rata-rata MMAS-8</th>
                <th className="py-2 px-3 font-semibold text-right">Rata-rata HK-LS</th>
              </tr>
            </thead>
            <tbody>
              {metrics.groupComparison.map((g) => (
                <tr key={g.group} className="border-b border-slate-200">
                  <td className="py-2 px-3 font-medium">{g.group}</td>
                  <td className="py-2 px-3 text-right tabular-nums">{g.count}</td>
                  <td className="py-2 px-3 text-right tabular-nums">{g.avgAdherence} / 8</td>
                  <td className="py-2 px-3 text-right tabular-nums">{g.avgKnowledge} / 100</td>
                </tr>
              ))}
            </tbody>
          </table>
          {thesisStats?.hasComparison && thesisStats.primaryGroup && thesisStats.controlGroup && (
            <p className="text-xs text-slate-700 pt-1">
              Selisih {thesisStats.primaryGroup.group} dibanding {thesisStats.controlGroup.group}:{' '}
              <strong>
                {thesisStats.adherenceDelta !== null && thesisStats.adherenceDelta > 0 ? '+' : ''}
                {thesisStats.adherenceDelta} poin MMAS-8
              </strong>{' '}
              dan{' '}
              <strong>
                {thesisStats.knowledgeDelta !== null && thesisStats.knowledgeDelta > 0 ? '+' : ''}
                {thesisStats.knowledgeDelta} poin HK-LS
              </strong>
              .
            </p>
          )}
        </section>

        {insight && (
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#2F3A55] border-b border-slate-300 pb-1">
              Ringkasan Insight AI
            </h2>
            <p className="text-xs leading-relaxed text-slate-800">{insight.summaryText}</p>
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <h3 className="text-xs font-bold text-[#2F3A55] mb-1">Sorotan Tren Utama</h3>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                  {insight.highlights.map((h, idx) => (
                    <li key={idx}>{h}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#2F3A55] mb-1">Saran Edukasi Apoteker</h3>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                  {insight.recommendations.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="text-[0.6875rem] text-slate-500 italic pt-1">{insight.disclaimer}</p>
          </section>
        )}

        <section className="space-y-2">
          <div className="flex items-baseline justify-between border-b border-slate-300 pb-1">
            <h2 className="text-base font-bold text-[#2F3A55]">
              Daftar Pasien Prioritas Pendampingan (MMAS-8 &lt; 6)
            </h2>
            {hasActiveFilter && (
              <span className="text-[0.6875rem] text-slate-600">
                Sesuai filter aktif ({filteredRiskPatients.length} dari {metrics.riskPatients.length} pasien)
              </span>
            )}
          </div>
          {filteredRiskPatients.length === 0 ? (
            <p className="text-xs text-slate-600 py-2">
              Tidak ada pasien yang memenuhi kriteria filter saat ini.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300">
                  <th className="py-2 px-2 font-semibold">Kode</th>
                  <th className="py-2 px-2 font-semibold">Nama Pasien</th>
                  <th className="py-2 px-2 font-semibold">Kelompok</th>
                  <th className="py-2 px-2 font-semibold text-right">MMAS-8</th>
                  <th className="py-2 px-2 font-semibold text-right">HK-LS</th>
                  <th className="py-2 px-2 font-semibold">TD Terakhir</th>
                  <th className="py-2 px-2 font-semibold">Komorbid</th>
                </tr>
              </thead>
              <tbody>
                {filteredRiskPatients.map((p) => (
                  <tr key={p.id} className="border-b border-slate-200">
                    <td className="py-1.5 px-2 font-mono">{p.code}</td>
                    <td className="py-1.5 px-2 font-medium">{p.name}</td>
                    <td className="py-1.5 px-2">{p.researchGroup}</td>
                    <td className="py-1.5 px-2 text-right tabular-nums font-semibold">
                      {p.mmasScore ?? '-'} / 8
                    </td>
                    <td className="py-1.5 px-2 text-right tabular-nums">
                      {p.hklsScore !== null ? `${p.hklsScore}%` : '-'}
                    </td>
                    <td className="py-1.5 px-2 tabular-nums">{p.lastBp}</td>
                    <td className="py-1.5 px-2">
                      {p.comorbidities.length > 0 ? p.comorbidities.join(', ') : 'Tanpa komorbid'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </article>

      {/* Interactive Screen Dashboard */}
      <div className="space-y-6 print:hidden">
      {/* Intro & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Ringkasan kepatuhan minum obat (MMAS-8), pengetahuan hipertensi (HK-LS), dan risiko pasien.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0 tc-no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/20 dark:border-[#8DA5D1]/30 text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#DCE6F7]/50 dark:hover:bg-[#1E293D] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Cetak Laporan Riset</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('patients')}
            className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] cursor-pointer whitespace-nowrap"
          >
            Kelola Pasien
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('content-reports')}
            className="min-h-[42px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BBE0] text-white dark:text-[#0E1420] text-sm font-bold cursor-pointer whitespace-nowrap shadow-sm"
          >
            Lihat Laporan
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards (TensiCare Navy-Slate Palette) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Ringkasan Utama">
        <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 p-5 space-y-2 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.16)]">
          <div className="flex items-center justify-between text-[#6E6F73] dark:text-[#A6B2C7]">
            <span className="text-sm font-medium">Total Pasien</span>
            <span className="w-8 h-8 rounded-full bg-[#DCE6F7]/65 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center">
              <Users className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
            {metrics.totalPatients}
          </p>
          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
            {metrics.groupComparison.map((g) => `${g.group}: ${g.count}`).join(' · ')}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 p-5 space-y-2 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.16)]">
          <div className="flex items-center justify-between text-[#6E6F73] dark:text-[#A6B2C7]">
            <span className="text-sm font-medium">Rata-rata Kepatuhan</span>
            <span className="w-8 h-8 rounded-full bg-[#DCE6F7]/65 dark:bg-[#1E293D] text-[#5C6B8A] dark:text-[#8DA5D1] flex items-center justify-center">
              <Activity className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
            {metrics.avgAdherence !== null ? `${metrics.avgAdherence}` : '-'}
            <span className="text-base font-medium text-[#6E6F73] dark:text-[#A6B2C7]"> / 8</span>
          </p>
          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
            Skor Kepatuhan MMAS-8
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 p-5 space-y-2 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.16)]">
          <div className="flex items-center justify-between text-[#6E6F73] dark:text-[#A6B2C7]">
            <span className="text-sm font-medium">Rata-rata Pengetahuan</span>
            <span className="w-8 h-8 rounded-full bg-[#DCE6F7]/65 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
            {metrics.avgKnowledge !== null ? `${metrics.avgKnowledge}` : '-'}
            <span className="text-base font-medium text-[#6E6F73] dark:text-[#A6B2C7]"> / 100</span>
          </p>
          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
            Skor Pengetahuan HK-LS
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-amber-200/80 dark:border-amber-900/50 p-5 space-y-2 shadow-[0_10px_28px_-18px_rgba(245,158,11,0.18)]">
          <div className="flex items-center justify-between text-[#6E6F73] dark:text-[#A6B2C7]">
            <span className="text-sm font-medium">Pasien Tidak Patuh</span>
            <span className="w-8 h-8 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-bold text-amber-700 dark:text-amber-300 tabular-nums">
            {metrics.nonAdherentCount}
          </p>
          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
            Skor MMAS-8 &lt; 6 (perlu pendampingan)
          </p>
        </div>
      </section>

      {/* Kartu Ringkasan Statistik Presentasi Sidang */}
      {thesisStats && (
        <section
          aria-label="Ringkasan Statistik Presentasi Sidang"
          className="rounded-2xl bg-gradient-to-br from-[#2F3A55] via-[#3B4C6D] to-[#192236] text-white p-5 sm:p-6 shadow-[0_18px_40px_-22px_rgba(25,34,54,0.65)] space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <Presentation className="w-5 h-5 text-[#DCE6F7]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-bold tracking-tight">
                  Ringkasan Statistik Presentasi Sidang
                </h2>
                <p className="text-xs text-[#DCE6F7]/80">
                  Sorotan capaian utama penelitian untuk demo dosen · {metrics.totalPatients} responden aktif &amp; {thesisStats.totalSubmissions} isian kuesioner 6 bulan terakhir
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="self-start sm:self-auto min-h-[38px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors tc-no-print"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cetak / Simpan PDF</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-white/10 border border-white/15 p-4 space-y-1">
              <div className="flex items-center justify-between text-[#DCE6F7]/85">
                <span className="text-xs font-medium">Proporsi Kepatuhan Baik/Sedang</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
              </div>
              <p className="text-2xl font-bold tabular-nums">{thesisStats.adherentRate}%</p>
              <p className="text-[0.71875rem] text-[#DCE6F7]/80">
                {thesisStats.adherentCount} dari {metrics.totalPatients} pasien (MMAS-8 ≥ 6)
              </p>
            </div>

            {metrics.groupComparison.slice(0, 2).map((g) => (
              <div key={g.group} className="rounded-xl bg-white/10 border border-white/15 p-4 space-y-1">
                <span className="text-xs font-medium text-[#DCE6F7]/85 block truncate">
                  {g.group} ({g.count} pasien)
                </span>
                <p className="text-2xl font-bold tabular-nums">
                  {g.avgAdherence}
                  <span className="text-sm font-medium text-[#DCE6F7]/75"> / 8 MMAS</span>
                </p>
                <p className="text-[0.71875rem] text-[#DCE6F7]/80 tabular-nums">
                  Pengetahuan HK-LS: <strong className="text-white">{g.avgKnowledge}%</strong>
                </p>
              </div>
            ))}

            <div className="rounded-xl bg-white/10 border border-white/15 p-4 space-y-1">
              <span className="text-xs font-medium text-[#DCE6F7]/85 block">
                {thesisStats.hasComparison ? 'Selisih Antar Kelompok' : 'Kesiapan Edukasi & Layanan'}
              </span>
              {thesisStats.hasComparison && thesisStats.primaryGroup && thesisStats.controlGroup ? (
                <>
                  <p className="text-2xl font-bold tabular-nums text-emerald-300">
                    {thesisStats.adherenceDelta !== null && thesisStats.adherenceDelta > 0 ? '+' : ''}
                    {thesisStats.adherenceDelta}
                    <span className="text-sm font-medium text-[#DCE6F7]/80"> MMAS</span>
                  </p>
                  <p className="text-[0.71875rem] text-[#DCE6F7]/80 tabular-nums">
                    HK-LS:{' '}
                    <strong className="text-white">
                      {thesisStats.knowledgeDelta !== null && thesisStats.knowledgeDelta > 0 ? '+' : ''}
                      {thesisStats.knowledgeDelta} poin
                    </strong>{' '}
                    ({thesisStats.primaryGroup.group} vs {thesisStats.controlGroup.group})
                  </p>
                </>
              ) : (
                <>
                  <p className="text-2xl font-bold tabular-nums">
                    {data.totalModules + data.totalVideos}
                    <span className="text-sm font-medium text-[#DCE6F7]/80"> Materi</span>
                  </p>
                  <p className="text-[0.71875rem] text-[#DCE6F7]/80">
                    {data.totalModules} modul · {data.totalVideos} video · {data.unreadChatCount} chat baru
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Unified Admin & Research Quick Access Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Akses Cepat Alat Admin Penelitian">
        {[
          { tab: 'research-qr', label: 'QR & Responden', desc: 'Kode peserta & cetak kartu', icon: QrCode },
          { tab: 'research-analytics', label: 'Analitik Riset', desc: 'Statistik & grafik kelompok', icon: BarChart3 },
          { tab: 'research-kb', label: 'KB & Buku Acuan', desc: 'Sumber referensi Tanya AI', icon: Database },
          { tab: 'research-audit', label: 'Audit & Riwayat', desc: 'Log persetujuan & perubahan', icon: History },
        ].map(({ tab, label, desc, icon: Icon }) => (
          <button
            key={tab}
            type="button"
            onClick={() => onNavigateTab(tab)}
            className="text-left rounded-2xl bg-white dark:bg-[#161E2E] hover:bg-[#E7E2DE]/45 dark:hover:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 px-4 py-3.5 flex items-center gap-3 transition-colors cursor-pointer"
          >
            <span className="w-9 h-9 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] truncate">{label}</p>
              <p className="text-[0.71875rem] text-[#6E6F73] dark:text-[#A6B2C7] truncate">{desc}</p>
            </div>
          </button>
        ))}
      </section>

      {/* Panel Insight AI (Gemini API) */}
      <section className="rounded-2xl bg-gradient-to-br from-white via-[#F5F6F3] to-[#DCE6F7]/40 dark:from-[#161E2E] dark:via-[#192338] dark:to-[#1E293D] border border-[#5C6B8A]/25 dark:border-[#8DA5D1]/30 p-6 space-y-4 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.18)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#5C6B8A] to-[#2F3A55] dark:from-[#8DA5D1] dark:to-[#5C6B8A] text-white dark:text-[#0E1420] flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Insight AI</h2>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                Ringkasan otomatis berbahasa Indonesia berbasis Gemini API
                {insight?.generatedAt ? ` · Diperbarui ${formatWibDateTime(insight.generatedAt)}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={() => void handleRegenerateInsight()}
            className="min-h-[42px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BBE0] disabled:opacity-60 text-white dark:text-[#0E1420] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{generating ? 'Menganalisis...' : 'Buat ulang insight'}</span>
          </button>
        </div>

        {aiError && (
          <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 px-4 py-3 text-sm text-rose-800 dark:text-rose-200">
            {aiError}
          </div>
        )}

        {insight ? (
          <div className="space-y-4">
            <p className="text-[0.96875rem] leading-relaxed text-slate-800 dark:text-slate-200">
              {insight.summaryText}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Sorotan Tren Utama</h3>
                <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                  {insight.highlights.map((h, idx) => (
                    <li key={idx}>{h}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Saran Edukasi Apoteker</h3>
                <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                  {insight.recommendations.map((rec, idx) => (
                    <li key={idx}>{rec}</li>
                  ))}
                </ul>
              </div>
            </div>
            {insight.riskPatients && insight.riskPatients.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Perhatian Prioritas AI
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {insight.riskPatients.map((rp) => (
                    <div
                      key={rp.respondentCode}
                      className="rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 p-3.5 text-sm space-y-1"
                    >
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {rp.name} <span className="font-mono text-xs text-slate-500">· {rp.respondentCode}</span>
                      </p>
                      <p className="text-xs text-slate-700 dark:text-slate-300">{rp.reason}</p>
                      <p className="text-xs text-[#2F3A55] dark:text-[#8DA5D1] font-medium">
                        Saran: {rp.recommendation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/20 p-4 text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
            Belum ada Insight AI tersimpan. Klik tombol <strong>Buat ulang insight</strong> untuk menghasilkan ringkasan otomatis dari data pasien, tren kepatuhan, dan skor pengetahuan terbaru.
          </div>
        )}

        <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] pt-2 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
          {insight?.disclaimer ||
            'Catatan: Insight AI bersifat pendukung edukasi dan pemantauan penelitian, bukan pengganti keputusan klinis dokter atau apoteker.'}
        </p>
      </section>

      {/* Charts Row: Tren Bulanan + Distribusi Golongan Obat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Tren Kepatuhan &amp; Pengetahuan per Bulan
            </h2>
            <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
              Skala ganda: Pengetahuan HK-LS (0–100) &amp; Kepatuhan MMAS-8 (0–8) dalam 6 bulan terakhir
            </p>
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics.monthlyTrend} margin={{ top: 10, right: 16, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="left" domain={[0, 100]} tick={{ fontSize: 12 }} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 8]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="avgKnowledge"
                  name="Pengetahuan (HK-LS)"
                  stroke="#5C6B8A"
                  strokeWidth={3}
                  connectNulls
                  dot={{ r: 4, fill: '#5C6B8A', strokeWidth: 2, stroke: '#fff' }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="avgAdherence"
                  name="Kepatuhan (MMAS-8)"
                  stroke="#2F3A55"
                  strokeWidth={3}
                  connectNulls
                  dot={{ r: 4, fill: '#2F3A55', strokeWidth: 2, stroke: '#fff' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 p-5 sm:p-6 space-y-4 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.16)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                Distribusi Golongan Obat
              </h2>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                Jumlah pasien aktif per golongan antihipertensi
              </p>
            </div>
            <Pill className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-1" aria-hidden="true" />
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.drugClassDistribution}
                layout="vertical"
                margin={{ top: 8, right: 16, left: 20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="name" width={104} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Jumlah Obat Pasien" fill="#2F3A55" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Daftar Pasien Berisiko (Kepatuhan Rendah) */}
      <section className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Daftar Pasien Berisiko (Kepatuhan Rendah)
            </h2>
            <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
              Pasien dengan skor kepatuhan MMAS-8 terakhir di bawah 6 yang disarankan segera dihubungi apoteker
            </p>
          </div>
          {metrics.riskPatients.length > 0 && (
            <span className="text-xs font-semibold text-[#2F3A55] dark:text-[#DCE6F7] bg-[#DCE6F7]/60 dark:bg-[#1E293D] px-3 py-1 rounded-lg self-start sm:self-auto whitespace-nowrap">
              Menampilkan {filteredRiskPatients.length} dari {metrics.riskPatients.length} pasien
            </span>
          )}
        </div>

        {/* Filter Cepat Risiko & Kelompok */}
        {metrics.riskPatients.length > 0 && (
          <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D]/60 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 p-3.5 space-y-3 tc-no-print">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E6F73] dark:text-[#A6B2C7] mr-1">
                  <Filter className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Kelompok:</span>
                </span>
                <button
                  type="button"
                  onClick={() => setRiskGroupFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    riskGroupFilter === 'all'
                      ? 'bg-[#2F3A55] text-white dark:bg-[#8DA5D1] dark:text-[#0E1420]'
                      : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#DCE6F7] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/20 hover:bg-[#DCE6F7]/50 dark:hover:bg-[#1E293D]'
                  }`}
                >
                  Semua
                </button>
                {riskGroups.map((group) => (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setRiskGroupFilter(group)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      riskGroupFilter === group
                        ? 'bg-[#2F3A55] text-white dark:bg-[#8DA5D1] dark:text-[#0E1420]'
                        : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#DCE6F7] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/20 hover:bg-[#DCE6F7]/50 dark:hover:bg-[#1E293D]'
                    }`}
                  >
                    {group}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-64">
                <Search className="w-3.5 h-3.5 text-[#6E6F73] dark:text-[#A6B2C7] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  type="search"
                  value={riskSearch}
                  onChange={(e) => setRiskSearch(e.target.value)}
                  placeholder="Cari nama atau kode pasien..."
                  aria-label="Cari pasien berisiko"
                  className="w-full h-9 pl-8 pr-3 rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-xs text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/70 focus:outline-none focus:ring-2 focus:ring-[#5C6B8A]/40"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#6E6F73] dark:text-[#A6B2C7] mr-1">
                  Tingkat Risiko:
                </span>
                {[
                  { id: 'all' as const, label: 'Semua Risiko' },
                  { id: 'high' as const, label: 'Tinggi (< 4)' },
                  { id: 'medium' as const, label: 'Sedang (4–5.9)' },
                ].map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setRiskLevelFilter(tier.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      riskLevelFilter === tier.id
                        ? tier.id === 'high'
                          ? 'bg-rose-600 text-white'
                          : tier.id === 'medium'
                          ? 'bg-amber-600 text-white'
                          : 'bg-[#2F3A55] text-white dark:bg-[#8DA5D1] dark:text-[#0E1420]'
                        : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#DCE6F7] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/20 hover:bg-[#DCE6F7]/50 dark:hover:bg-[#1E293D]'
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetRiskFilters}
                  className="text-xs font-semibold text-[#3B4C6D] dark:text-[#8DA5D1] hover:underline cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>
        )}

        {metrics.riskPatients.length === 0 ? (
          <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] py-4">
            Tidak ada pasien dengan kategori kepatuhan rendah saat ini.
          </p>
        ) : filteredRiskPatients.length === 0 ? (
          <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D]/50 border border-dashed border-[#2F3A55]/20 dark:border-[#8DA5D1]/25 py-8 px-4 text-center space-y-2">
            <p className="text-sm font-medium text-[#2F3A55] dark:text-[#EBF0F7]">
              Tidak ada pasien yang cocok dengan filter saat ini.
            </p>
            <button
              type="button"
              onClick={resetRiskFilters}
              className="px-3.5 py-1.5 rounded-lg bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:text-[#0E1420] text-white text-xs font-semibold cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 text-xs font-semibold text-[#6E6F73] dark:text-[#A6B2C7]">
                  <th className="py-2.5 pr-4">Pasien</th>
                  <th className="py-2.5 px-3">Kelompok</th>
                  <th className="py-2.5 px-3 text-right">MMAS-8</th>
                  <th className="py-2.5 px-3 text-right">HK-LS</th>
                  <th className="py-2.5 px-3">TD Terakhir</th>
                  <th className="py-2.5 px-3">Komorbid</th>
                  <th className="py-2.5 pl-3 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2F3A55]/8 dark:divide-[#8DA5D1]/10">
                {filteredRiskPatients.map((p) => {
                  const isHighRisk = p.mmasScore !== null && p.mmasScore < 4;
                  return (
                    <tr key={p.id} className="hover:bg-[#E7E2DE]/40 dark:hover:bg-[#1E293D]/60">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">{p.name}</p>
                        <p className="text-xs font-mono text-[#6E6F73] dark:text-[#A6B2C7]">{p.code}</p>
                      </td>
                      <td className="py-3 px-3 text-[#2F3A55]/90 dark:text-[#DCE6F7]">{p.researchGroup}</td>
                      <td
                        className={`py-3 px-3 text-right tabular-nums font-bold ${
                          isHighRisk
                            ? 'text-rose-700 dark:text-rose-300'
                            : 'text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {p.mmasScore ?? '-'} / 8
                        <span className="block text-[0.65625rem] font-semibold opacity-80">
                          {isHighRisk ? 'Risiko Tinggi' : 'Risiko Sedang'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-[#2F3A55]/90 dark:text-[#DCE6F7]">
                        {p.hklsScore !== null ? `${p.hklsScore}%` : '-'}
                      </td>
                      <td className="py-3 px-3 tabular-nums text-[#2F3A55]/90 dark:text-[#DCE6F7]">{p.lastBp}</td>
                      <td className="py-3 px-3 text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                        {p.comorbidities.length > 0 ? p.comorbidities.join(', ') : 'Tanpa komorbid'}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenChatForPatient(p.code)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DCE6F7]/65 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#DCE6F7] hover:bg-[#2F3A55] hover:text-white dark:hover:bg-[#8DA5D1] dark:hover:text-[#0E1420] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Chat</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </div>
    </>
  );
};
