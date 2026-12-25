import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlarmClock,
  ArrowUpRight,
  BellRing,
  BookOpen,
  CheckCircle2,
  HeartPulse,
  HelpCircle,
  MessageSquare,
  Pill,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AiInsightRecord,
  AssignedMedication,
  MedicationSchedule,
  QuestionnaireSubmission,
  Respondent,
} from '../../types';
import { formatWibDateTime, portalFetch } from '../../utils/portalApi';
import { PatientBpAdherenceCard } from './PatientBpAdherenceCard';
import { DoctorVisitAndStockCard } from './DoctorVisitAndStockCard';
import { PatientOnboardingModal } from './PatientOnboardingModal';

interface PatientDashboardPayload {
  patient: Respondent;
  latestMmas: QuestionnaireSubmission | null;
  latestHkls: QuestionnaireSubmission | null;
  submissionHistory: QuestionnaireSubmission[];
  assignedMedications: AssignedMedication[];
  schedules: MedicationSchedule[];
  completedModulesCount: number;
  totalValidatedModules: number;
  unreadChatCount: number;
  insight: AiInsightRecord | null;
}

interface PatientDashboardViewProps {
  token: string;
  onNavigate: (tab: string) => void;
}

function classifyBloodPressure(sys?: number | null, dia?: number | null): {
  label: string;
  className: string;
} | null {
  if (!sys || !dia) return null;
  if (sys >= 160 || dia >= 100) {
    return {
      label: 'Perlu Perhatian',
      className:
        'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60',
    };
  }
  if (sys >= 140 || dia >= 90) {
    return {
      label: 'Tinggi',
      className:
        'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
    };
  }
  return {
    label: 'Terkendali',
    className:
      'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
  };
}

function formatShortChartDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
    });
  } catch {
    return iso.slice(5, 10);
  }
}

export const PatientDashboardView: React.FC<PatientDashboardViewProps> = ({
  token,
  onNavigate,
}) => {
  const [data, setData] = useState<PatientDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await portalFetch<PatientDashboardPayload>('/api/portal/patient/dashboard', token);
      setData(res);
      try {
        const key = `tensicare_patient_onboarded_${res.patient.code}`;
        if (!localStorage.getItem(key)) {
          setShowOnboarding(true);
        }
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat ringkasan pribadi.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRegenerate = async () => {
    setGenerating(true);
    setAiError(null);
    try {
      const res = await portalFetch<{ insight: AiInsightRecord }>(
        '/api/portal/patient/dashboard/regenerate-insight',
        token,
        { method: 'POST' }
      );
      setData((prev) => (prev ? { ...prev, insight: res.insight } : prev));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Gagal membuat saran AI.');
    } finally {
      setGenerating(false);
    }
  };

  const scoreTrendData = useMemo(() => {
    const history = data?.submissionHistory || [];
    if (history.length === 0) return [];
    const sorted = [...history].sort(
      (a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
    );
    const grouped = new Map<
      string,
      { label: string; mmasScore: number | null; hklsScore: number | null; sortTs: number }
    >();
    for (const sub of sorted) {
      const dateKey = sub.submittedAt.slice(0, 10);
      const phaseShort = sub.phase === 'posttest' ? 'Post' : 'Pre';
      const key = `${dateKey}-${sub.phase}`;
      const existing = grouped.get(key) || {
        label: `${formatShortChartDate(sub.submittedAt)} (${phaseShort})`,
        mmasScore: null,
        hklsScore: null,
        sortTs: new Date(sub.submittedAt).getTime(),
      };
      if (sub.instrument === 'mmas8') existing.mmasScore = sub.score;
      if (sub.instrument === 'hkls') existing.hklsScore = sub.score;
      grouped.set(key, existing);
    }
    return Array.from(grouped.values()).sort((a, b) => a.sortTs - b.sortTs);
  }, [data?.submissionHistory]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 animate-pulse"
            />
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
          className="px-4 py-2 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] text-white text-sm font-semibold cursor-pointer"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const { patient, latestMmas, latestHkls, assignedMedications, schedules, insight } = data;
  const activeMeds = assignedMedications.filter((m) => m.active);
  const eduPct =
    data.totalValidatedModules > 0
      ? Math.round((data.completedModulesCount / data.totalValidatedModules) * 100)
      : 0;
  const displayName = patient.fullName || patient.label;
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'PS';
  const bpStatus = classifyBloodPressure(patient.lastSystolic, patient.lastDiastolic);
  const activeScheduleCount = schedules.filter((s) => s.enabled).length;

  return (
    <div className="space-y-6">
      {/* Executive Greeting & Status Header */}
      <section className="rounded-2xl bg-gradient-to-br from-white via-[#F5F6F3] to-[#DCE6F7]/45 dark:from-[#161E2E] dark:via-[#192338] dark:to-[#1E293D] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/20 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.2)]">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div
            aria-hidden="true"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#5C6B8A] to-[#2F3A55] dark:from-[#8DA5D1] dark:to-[#5C6B8A] text-white dark:text-[#0E1420] font-bold text-lg flex items-center justify-center shrink-0 shadow-sm"
          >
            {initials}
          </div>
          <div className="space-y-1 min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight">
              Halo, {displayName}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
              <span>
                Kode:{' '}
                <strong className="font-mono text-[#2F3A55] dark:text-[#DCE6F7]">
                  {patient.code}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Kelompok <strong className="text-[#2F3A55] dark:text-[#DCE6F7]">{patient.researchGroup || 'Aplikasi'}</strong>
              </span>
              {patient.lastSystolic && patient.lastDiastolic && bpStatus && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]">
                    <HeartPulse className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                    {patient.lastSystolic}/{patient.lastDiastolic} mmHg
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[0.6875rem] font-bold ${bpStatus.className}`}
                    >
                      {bpStatus.label}
                    </span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <button
            type="button"
            onClick={() => onNavigate('education')}
            className="min-h-[42px] px-4 py-1.5 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BBE0] text-white dark:text-[#0E1420] text-sm font-bold cursor-pointer shadow-sm transition-colors sm:whitespace-nowrap text-center"
          >
            Buka Edukasi
          </button>
          <button
            type="button"
            onClick={() => onNavigate('chat')}
            className="min-h-[42px] px-4 py-1.5 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors sm:whitespace-nowrap text-center"
          >
            <MessageSquare className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
            <span>
              Chat Apoteker{data.unreadChatCount > 0 ? ` (${data.unreadChatCount})` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowOnboarding(true)}
            title="Buka panduan singkat cara pakai"
            aria-label="Buka panduan singkat cara pakai"
            className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors sm:whitespace-nowrap"
          >
            <HelpCircle className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Panduan</span>
          </button>
        </div>
      </section>

      {/* 4 Executive KPI Cards (Mirrors Admin Dashboard Style) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Ringkasan Kesehatan Pribadi">
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="text-left rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 hover:border-[#5C6B8A]/45 dark:hover:border-[#8DA5D1]/45 p-5 space-y-2 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.16)] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-[#6E6F73] dark:text-[#A6B2C7]">
            <span className="text-sm font-medium">Kepatuhan Obat</span>
            <span className="w-8 h-8 rounded-full bg-[#DCE6F7]/65 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center">
              <Activity className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
            {latestMmas ? `${latestMmas.score}` : '-'}
            <span className="text-base font-medium text-[#6E6F73] dark:text-[#A6B2C7]"> / 8</span>
          </p>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#3B4C6D] dark:text-[#8DA5D1] truncate">
              {latestMmas ? latestMmas.category : 'Skor MMAS-8 belum tersedia'}
            </p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#6E6F73] group-hover:text-[#2F3A55] dark:group-hover:text-[#8DA5D1] shrink-0" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="text-left rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 hover:border-[#5C6B8A]/45 dark:hover:border-[#8DA5D1]/45 p-5 space-y-2 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.16)] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-[#6E6F73] dark:text-[#A6B2C7]">
            <span className="text-sm font-medium">Pengetahuan Hipertensi</span>
            <span className="w-8 h-8 rounded-full bg-[#DCE6F7]/65 dark:bg-[#1E293D] text-[#5C6B8A] dark:text-[#8DA5D1] flex items-center justify-center">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
            {latestHkls ? `${latestHkls.score}` : '-'}
            <span className="text-base font-medium text-[#6E6F73] dark:text-[#A6B2C7]"> / 100</span>
          </p>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#3B4C6D] dark:text-[#8DA5D1] truncate">
              {latestHkls ? latestHkls.category : 'Skor HK-LS belum tersedia'}
            </p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#6E6F73] group-hover:text-[#2F3A55] dark:group-hover:text-[#8DA5D1] shrink-0" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('my-medications')}
          className="text-left rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 hover:border-[#5C6B8A]/45 dark:hover:border-[#8DA5D1]/45 p-5 space-y-2 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.16)] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-[#6E6F73] dark:text-[#A6B2C7]">
            <span className="text-sm font-medium">Obat Aktif Saya</span>
            <span className="w-8 h-8 rounded-full bg-[#DCE6F7]/65 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center">
              <Pill className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
            {activeMeds.length}
            <span className="text-base font-medium text-[#6E6F73] dark:text-[#A6B2C7]">
              {' '}
              · {activeScheduleCount} alarm
            </span>
          </p>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] truncate">
              {activeMeds.length > 0
                ? activeMeds.map((m) => m.drugName).join(', ')
                : 'Belum ada resep dicatat'}
            </p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#6E6F73] group-hover:text-[#2F3A55] dark:group-hover:text-[#8DA5D1] shrink-0" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('education')}
          className="text-left rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 hover:border-[#5C6B8A]/45 dark:hover:border-[#8DA5D1]/45 p-5 space-y-2 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.16)] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-[#6E6F73] dark:text-[#A6B2C7]">
            <span className="text-sm font-medium">Progres Edukasi</span>
            <span className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
            {eduPct}%
          </p>
          <div className="space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-[#DCE6F7]/70 dark:bg-[#1E293D] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2F3A55] dark:bg-[#8DA5D1] transition-all duration-500"
                style={{ width: `${eduPct}%` }}
              />
            </div>
            <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums">
              {data.completedModulesCount} dari {data.totalValidatedModules} modul selesai
            </p>
          </div>
        </button>
      </section>

      {/* 4-Card Quick Access Strip (Mirrors Admin Quick Access Strip) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Akses Cepat Pasien">
        {[
          {
            tab: 'tracker',
            label: 'Alarm & Catat Tensi',
            desc: 'Pantau tekanan darah harian',
            icon: AlarmClock,
          },
          {
            tab: 'education',
            label: 'Materi Edukasi',
            desc: 'Pelajari topik hipertensi',
            icon: BookOpen,
          },
          {
            tab: 'my-medications',
            label: 'Daftar Obat Saya',
            desc: 'Aturan minum & info obat',
            icon: Pill,
          },
          {
            tab: 'chat',
            label: 'Chat Apoteker',
            desc:
              data.unreadChatCount > 0
                ? `${data.unreadChatCount} pesan belum dibaca`
                : 'Tanya seputar terapi Anda',
            icon: MessageSquare,
            badge: data.unreadChatCount,
          },
        ].map(({ tab, label, desc, icon: Icon, badge }) => (
          <button
            key={tab}
            type="button"
            onClick={() => onNavigate(tab)}
            className="relative text-left rounded-2xl bg-white dark:bg-[#161E2E] hover:bg-[#E7E2DE]/45 dark:hover:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 px-4 py-3.5 flex items-center gap-3 transition-colors cursor-pointer"
          >
            <span className="w-9 h-9 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] truncate">{label}</p>
              <p className="text-[0.71875rem] text-[#6E6F73] dark:text-[#A6B2C7] truncate">{desc}</p>
            </div>
            {typeof badge === 'number' && badge > 0 && (
              <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-rose-600 text-white text-[0.625rem] font-bold flex items-center justify-center tabular-nums shrink-0">
                {badge > 9 ? '9+' : badge}
              </span>
            )}
          </button>
        ))}
      </section>

      {/* Live Daily BP Trend Graph, Danger Alert, Daily Medication Check-off & Voice Reminder */}
      <PatientBpAdherenceCard
        token={token}
        patientName={displayName}
        onOpenFullTracker={() => onNavigate('tracker')}
      />

      {/* Doctor Visit Schedule & Home Medication Stock Alert Card */}
      <DoctorVisitAndStockCard
        patientCode={patient.code}
        assignedMedications={assignedMedications}
      />

      {/* 2-Column Analytics & Medication Reminder Row (Matches Admin 12-Col Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Personal Score Progress Chart */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 p-5 sm:p-6 space-y-4 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.16)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                Riwayat Skor Kepatuhan &amp; Pengetahuan
              </h3>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                Perkembangan nilai pengetahuan HK-LS (0–100) &amp; kepatuhan MMAS-8 (0–8) Anda
              </p>
            </div>
            <TrendingUp
              className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-1"
              aria-hidden="true"
            />
          </div>

          {scoreTrendData.length > 0 ? (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={scoreTrendData}
                  margin={{ top: 10, right: 14, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="left" domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 8]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="hklsScore"
                    name="Pengetahuan (HK-LS)"
                    stroke="#5C6B8A"
                    strokeWidth={3}
                    connectNulls
                    dot={{ r: 4, fill: '#5C6B8A', strokeWidth: 2, stroke: '#fff' }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="mmasScore"
                    name="Kepatuhan (MMAS-8)"
                    stroke="#2F3A55"
                    strokeWidth={3}
                    connectNulls
                    dot={{ r: 4, fill: '#2F3A55', strokeWidth: 2, stroke: '#fff' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 p-6 text-center space-y-2">
              <p className="text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                Belum ada riwayat evaluasi skor
              </p>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                Selesaikan kuesioner penelitian atau cek materi edukasi untuk melihat grafik perkembangan Anda.
              </p>
            </div>
          )}
        </section>

        {/* Right: Structured Daily Medication Cards */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 p-5 sm:p-6 space-y-4 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.16)] flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <BellRing className="w-4.5 h-4.5 text-[#3B4C6D] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
              <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] truncate">
                Pengingat Obat Saya
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('my-medications')}
              className="text-xs font-bold text-[#3B4C6D] dark:text-[#8DA5D1] hover:underline cursor-pointer shrink-0"
            >
              Semua Obat
            </button>
          </div>

          <div className="flex-1 space-y-2.5">
            {activeMeds.length === 0 ? (
              <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 p-4 text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
                Belum ada obat aktif yang dicatat. Hubungi apoteker bila resep Anda belum tampil.
              </div>
            ) : (
              activeMeds.map((med) => (
                <div
                  key={med.id}
                  className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 p-3.5 space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                      {med.drugName}{' '}
                      <span className="font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                        {med.dose}
                      </span>
                    </p>
                    <span className="text-[0.65625rem] font-semibold px-2 py-0.5 rounded-md bg-[#DCE6F7]/75 dark:bg-[#27354D] text-[#2F3A55] dark:text-[#DCE6F7] shrink-0">
                      {med.category}
                    </span>
                  </div>
                  <p className="text-xs text-[#2F3A55]/85 dark:text-[#DCE6F7]">{med.schedule}</p>
                  {med.notes && (
                    <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">
                      Catatan: {med.notes}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="w-full min-h-[40px] rounded-xl bg-[#DCE6F7]/65 hover:bg-[#2F3A55] text-[#2F3A55] hover:text-white dark:bg-[#1E293D] dark:hover:bg-[#8DA5D1] dark:text-[#DCE6F7] dark:hover:text-[#0E1420] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <AlarmClock className="w-4 h-4" aria-hidden="true" />
            <span>Atur Alarm Minum Obat</span>
          </button>
        </section>
      </div>

      {/* Signature Gradient Saran AI Pribadi Panel (Mirrors Admin Insight AI Card) */}
      <section className="rounded-2xl bg-gradient-to-br from-white via-[#F5F6F3] to-[#DCE6F7]/40 dark:from-[#161E2E] dark:via-[#192338] dark:to-[#1E293D] border border-[#5C6B8A]/25 dark:border-[#8DA5D1]/30 p-5 sm:p-6 space-y-4 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.18)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#5C6B8A] to-[#2F3A55] dark:from-[#8DA5D1] dark:to-[#5C6B8A] text-white dark:text-[#0E1420] flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                Saran AI Pribadi untuk Anda
              </h3>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                Disusun dari skor kepatuhan, pengetahuan, obat aktif, dan progres edukasi Anda
                {insight?.generatedAt ? ` · Diperbarui ${formatWibDateTime(insight.generatedAt)}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={() => void handleRegenerate()}
            className="min-h-[42px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BBE0] disabled:opacity-60 text-white dark:text-[#0E1420] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{generating ? 'Membuat Saran...' : 'Buat ulang insight'}</span>
          </button>
        </div>

        {aiError && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 px-4 py-3 text-sm text-rose-800 dark:text-rose-200"
          >
            {aiError}
          </div>
        )}

        {insight ? (
          <div className="space-y-4">
            <p className="text-[0.96875rem] leading-relaxed text-[#2F3A55] dark:text-[#EBF0F7]">
              {insight.summaryText}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
              <div className="space-y-2">
                <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                  Hal Baik &amp; Perlu Diperhatikan
                </p>
                <ul className="space-y-1.5 text-sm text-[#2F3A55]/85 dark:text-[#DCE6F7] list-disc pl-5">
                  {insight.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                  Langkah Sederhana Hari Ini
                </p>
                <ul className="space-y-1.5 text-sm text-[#2F3A55]/85 dark:text-[#DCE6F7] list-disc pl-5">
                  {insight.recommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/20 p-4 text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
            Klik tombol <strong>Buat ulang insight</strong> untuk mendapatkan saran singkat harian sesuai catatan kesehatan pribadi Anda.
          </div>
        )}

        <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] pt-2 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
          {insight?.disclaimer ||
            'Catatan: Insight AI bersifat pendukung edukasi dan bukan pengganti keputusan klinis dokter atau apoteker.'}
        </p>
      </section>

      <PatientOnboardingModal
        open={showOnboarding}
        patientName={displayName}
        patientCode={patient.code}
        onNavigate={onNavigate}
        onClose={() => {
          setShowOnboarding(false);
          try {
            localStorage.setItem(`tensicare_patient_onboarded_${patient.code}`, '1');
          } catch {
            // Ignore storage errors
          }
        }}
      />
    </div>
  );
};
