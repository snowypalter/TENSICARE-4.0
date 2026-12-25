import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  HeartPulse,
  Plus,
  Siren,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BloodPressureLog, MedicationSchedule } from '../../types';
import { portalFetch } from '../../utils/portalApi';
import {
  isSpeechSupported,
  stopSpeech,
  subscribeSpeechStatus,
  toggleIndonesianSpeech,
} from '../../utils/speechReader';

interface TrackerPayload {
  todayDate: string;
  bpLogs: BloodPressureLog[];
  schedules: MedicationSchedule[];
  adherenceSummary: {
    adherence7dPct: number;
    adherence30dPct: number;
  };
}

interface PatientBpAdherenceCardProps {
  token: string;
  patientName: string;
  onOpenFullTracker: () => void;
}

const DAY_LABELS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function formatDateKey(date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function formatShortDate(iso: string): string {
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

export const PatientBpAdherenceCard: React.FC<PatientBpAdherenceCardProps> = ({
  token,
  patientName,
  onOpenFullTracker,
}) => {
  const [data, setData] = useState<TrackerPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showQuickBpForm, setShowQuickBpForm] = useState(false);
  const [sysInput, setSysInput] = useState('130');
  const [diaInput, setDiaInput] = useState('82');
  const [pulseInput, setPulseInput] = useState('72');
  const [periodInput, setPeriodInput] = useState<'Pagi' | 'Siang' | 'Malam'>('Pagi');
  const [notesInput, setNotesInput] = useState('');
  const [savingBp, setSavingBp] = useState(false);
  const [bpError, setBpError] = useState<string | null>(null);
  const [missedIds, setMissedIds] = useState<Record<string, boolean>>({});
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const speechOk = isSpeechSupported();

  useEffect(() => {
    const unsub = subscribeSpeechStatus((id) => setSpeakingId(id));
    return () => {
      unsub();
      stopSpeech();
    };
  }, []);

  const loadTracker = useCallback(async () => {
    setLoading(true);
    try {
      const res = await portalFetch<TrackerPayload>('/api/tracker', token);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadTracker();
  }, [loadTracker]);

  const todayDate = data?.todayDate || formatDateKey(new Date());
  const schedules = data?.schedules || [];
  const enabledSchedules = schedules.filter((s) => s.enabled);
  const bpLogs = data?.bpLogs || [];
  const latestBp = bpLogs[0] || null;

  const isEmergencyBp = latestBp ? latestBp.systolic >= 180 || latestBp.diastolic >= 120 : false;
  const isWarningBp =
    latestBp && !isEmergencyBp ? latestBp.systolic >= 160 || latestBp.diastolic >= 100 : false;

  // Build Recharts chronological BP data (oldest -> newest, up to 14 entries)
  const bpChartData = useMemo(() => {
    return [...bpLogs]
      .slice(0, 14)
      .reverse()
      .map((l) => ({
        label: `${formatShortDate(l.createdAt)} ${l.period === 'Pagi' ? 'Pg' : l.period === 'Siang' ? 'Sg' : 'Ml'}`,
        sistolik: l.systolic,
        diastolik: l.diastolic,
        nadi: l.pulse,
        status: l.classification,
      }));
  }, [bpLogs]);

  // Build 7-day weekly adherence strip (Sen..Min / trailing 7 days)
  const weeklyDays = useMemo(() => {
    const result: {
      dateKey: string;
      dayLabel: string;
      taken: number;
      total: number;
      pct: number;
      isToday: boolean;
    }[] = [];
    const total = enabledSchedules.length;
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = formatDateKey(d);
      const taken = enabledSchedules.filter(
        (s) => s.lastTakenDate === key || (s.takenHistoryDates || []).includes(key)
      ).length;
      result.push({
        dateKey: key,
        dayLabel: DAY_LABELS_ID[d.getDay()],
        taken,
        total,
        pct: total > 0 ? Math.round((taken / total) * 100) : 0,
        isToday: i === 0,
      });
    }
    return result;
  }, [enabledSchedules]);

  const weeklyStreak = useMemo(() => {
    let streak = 0;
    for (let i = weeklyDays.length - 1; i >= 0; i--) {
      if (weeklyDays[i].total > 0 && weeklyDays[i].taken === weeklyDays[i].total) {
        streak += 1;
      } else if (i === weeklyDays.length - 1 && weeklyDays[i].taken > 0) {
        continue;
      } else {
        break;
      }
    }
    return streak;
  }, [weeklyDays]);

  const handleToggleTaken = async (sched: MedicationSchedule, markTaken: boolean) => {
    setBusyId(sched.id);
    try {
      await portalFetch(`/api/tracker/schedules/${sched.id}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ markTakenToday: markTaken }),
      });
      setMissedIds((prev) => ({ ...prev, [sched.id]: !markTaken }));
      await loadTracker();
    } catch {
      // keep state unchanged on network error
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickBpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBpError(null);
    const sys = Number(sysInput);
    const dia = Number(diaInput);
    const pulse = pulseInput.trim() ? Number(pulseInput) : null;
    if (!Number.isFinite(sys) || !Number.isFinite(dia) || dia >= sys) {
      setBpError('Pastikan angka sistolik (atas) lebih tinggi dari diastolik (bawah).');
      return;
    }
    setSavingBp(true);
    try {
      await portalFetch('/api/tracker/bp', token, {
        method: 'POST',
        body: JSON.stringify({
          systolic: sys,
          diastolic: dia,
          pulse,
          period: periodInput,
          notes: notesInput.trim(),
        }),
      });
      setNotesInput('');
      setShowQuickBpForm(false);
      await loadTracker();
    } catch (err) {
      setBpError(err instanceof Error ? err.message : 'Gagal menyimpan catatan tensi.');
    } finally {
      setSavingBp(false);
    }
  };

  const handleVoiceReminder = () => {
    const takenCount = enabledSchedules.filter(
      (s) => s.lastTakenDate === todayDate || (s.takenHistoryDates || []).includes(todayDate)
    ).length;
    const remaining = enabledSchedules.filter(
      (s) => s.lastTakenDate !== todayDate && !(s.takenHistoryDates || []).includes(todayDate)
    );
    const bpSentence = latestBp
      ? `Catatan tekanan darah terakhir Anda adalah ${latestBp.systolic} per ${latestBp.diastolic} milimeter air raksa, kategori ${latestBp.classification}.`
      : 'Anda belum mencatat tekanan darah terbaru.';
    const remSentence =
      remaining.length > 0
        ? `Masih ada ${remaining.length} jadwal obat hari ini: ${remaining
            .map((r) => `${r.drugName} ${r.doseLabel} pukul ${r.timeOfDay}`)
            .join(', ')}. Jangan lupa minum obat dengan air putih.`
        : enabledSchedules.length > 0
        ? 'Hebat! Seluruh jadwal obat hari ini sudah Anda minum.'
        : 'Belum ada jadwal alarm obat aktif.';
    const text = `Halo ${patientName}. Ini pengingat kesehatan TensiCare Anda. ${bpSentence} Kepatuhan minum obat tujuh hari terakhir Anda mencapai ${data?.adherenceSummary.adherence7dPct ?? 0} persen. Hari ini ${takenCount} dari ${enabledSchedules.length} obat sudah dicentang. ${remSentence}`;
    toggleIndonesianSpeech('patient-daily-reminder', text);
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 h-80 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-slate-800 animate-pulse" />
        <div className="lg:col-span-5 h-80 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-slate-800 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Tanda Bahaya Automatic Banner */}
      {isEmergencyBp && latestBp && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-600 text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg"
        >
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Siren className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-bold text-base">
                Tanda Bahaya: Tekanan Darah {latestBp.systolic}/{latestBp.diastolic} mmHg
              </p>
              <p className="text-sm text-rose-50 leading-relaxed">
                Angka mencapai batas krisis hipertensi (≥ 180/120 mmHg). Bila disertai nyeri dada,
                sesak napas, bicara pelo, atau lemah separuh tubuh, segera ke IGD atau hubungi 119.
              </p>
            </div>
          </div>
        </div>
      )}

      {isWarningBp && latestBp && (
        <div
          role="alert"
          className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                Perhatian: Tensi Terakhir Tinggi ({latestBp.systolic}/{latestBp.diastolic} mmHg)
              </p>
              <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-100/90">
                Termasuk Hipertensi Derajat 2. Ulangi pengukuran sesudah istirahat tenang 5 menit
                dan konsultasikan hasilnya dengan dokter atau apoteker Anda.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Voice Reminder Strip (Elderly Friendly) */}
      {speechOk && (
        <div className="rounded-2xl bg-gradient-to-r from-[#F5F6F3] via-[#EBF0F7]/70 to-[#DCE6F7]/45 dark:from-[#192338] dark:via-[#1E293D] dark:to-[#161E2E] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#5C6B8A] to-[#2F3A55] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Volume2 className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Pengingat Suara Bahasa Indonesia
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Bacakan status tensi, jadwal minum obat hari ini, dan ringkasan kepatuhan mingguan dengan suara jelas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleVoiceReminder}
            className={`min-h-[42px] px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-all shadow-sm ${
              speakingId === 'patient-daily-reminder'
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BBE0] text-white'
            }`}
          >
            {speakingId === 'patient-daily-reminder' ? (
              <>
                <Square className="w-4 h-4" aria-hidden="true" />
                <span>Hentikan Suara</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>Dengarkan Pengingat</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Main Split: Grafik Tren Tensi + Centang Obat & Ringkasan Mingguan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Interactive Recharts BP Trend Card */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-slate-800 p-5 sm:p-6 flex flex-col gap-4 shadow-[0_10px_30px_-18px_rgba(25,34,54,0.22)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#DCE6F7]/65 dark:bg-[#1E293D] text-[#3B4C6D] dark:text-[#8DA5D1] flex items-center justify-center shrink-0">
                <Activity className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Grafik Tren Tekanan Darah Harian
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Garis putus-putus: batas hipertensi 140 mmHg &amp; krisis 180 mmHg
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowQuickBpForm((v) => !v)}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BBE0] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{showQuickBpForm ? 'Tutup Form' : 'Catat Tensi'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenFullTracker}
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-[#DCE6F7]/45 dark:hover:bg-slate-800 cursor-pointer"
              >
                Detail
              </button>
            </div>
          </div>

          {/* Quick BP Log Form */}
          {showQuickBpForm && (
            <form
              onSubmit={handleQuickBpSubmit}
              className="rounded-xl bg-[#DCE6F7]/45 dark:bg-slate-900/70 border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 p-4 space-y-3"
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[0.6875rem] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Sistolik (Atas)
                  </label>
                  <input
                    type="number"
                    min={60}
                    max={280}
                    required
                    value={sysInput}
                    onChange={(e) => setSysInput(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#161E2E] border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[0.6875rem] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Diastolik (Bawah)
                  </label>
                  <input
                    type="number"
                    min={35}
                    max={180}
                    required
                    value={diaInput}
                    onChange={(e) => setDiaInput(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#161E2E] border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[0.6875rem] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nadi (bpm)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={220}
                    value={pulseInput}
                    onChange={(e) => setPulseInput(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#161E2E] border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[0.6875rem] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Waktu
                  </label>
                  <select
                    value={periodInput}
                    onChange={(e) => setPeriodInput(e.target.value as 'Pagi' | 'Siang' | 'Malam')}
                    className="w-full min-h-[40px] px-2.5 rounded-lg bg-white dark:bg-[#161E2E] border border-slate-300 dark:border-slate-700 text-sm"
                  >
                    <option value="Pagi">Pagi</option>
                    <option value="Siang">Siang</option>
                    <option value="Malam">Malam</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Catatan singkat (mis. sesudah istirahat / agak pusing)"
                  className="flex-1 min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#161E2E] border border-slate-300 dark:border-slate-700 text-sm"
                />
                <button
                  type="submit"
                  disabled={savingBp}
                  className="min-h-[40px] px-4 rounded-lg bg-[#2F3A55] hover:bg-[#232D44] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <HeartPulse className="w-4 h-4" />
                  <span>{savingBp ? 'Menyimpan...' : 'Simpan'}</span>
                </button>
              </div>
              {bpError && <p className="text-xs font-semibold text-rose-600">{bpError}</p>}
            </form>
          )}

          {/* Recharts Line Chart */}
          {bpChartData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-900/50 p-6 text-center gap-2 min-h-[220px]">
              <HeartPulse className="w-7 h-7 text-[#5C6B8A]" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Belum ada catatan tekanan darah harian
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Klik &ldquo;Catat Tensi&rdquo; untuk mulai memantau grafik perkembangan Anda.
              </p>
            </div>
          ) : (
            <div className="h-[250px] w-full flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={bpChartData} margin={{ top: 10, right: 18, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[60, 200]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <ReferenceLine
                    y={140}
                    stroke="#5C6B8A"
                    strokeDasharray="4 4"
                    label={{ value: '140', position: 'insideTopRight', fontSize: 10, fill: '#0284C7' }}
                  />
                  <ReferenceLine
                    y={180}
                    stroke="#E11D48"
                    strokeDasharray="4 4"
                    label={{ value: '180 Darurat', position: 'insideTopRight', fontSize: 10, fill: '#E11D48' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="sistolik"
                    name="Sistolik (Atas)"
                    stroke="#5C6B8A"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#5C6B8A', strokeWidth: 2, stroke: '#fff' }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="diastolik"
                    name="Diastolik (Bawah)"
                    stroke="#2F3A55"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#2F3A55', strokeWidth: 2, stroke: '#fff' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Right: Daily Medication Check-off + 7-Day Weekly Adherence Strip */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-slate-800 p-5 sm:p-6 flex flex-col gap-4 shadow-[0_10px_30px_-18px_rgba(25,34,54,0.22)]">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-[#DCE6F7]/65 dark:bg-[#1E293D] text-[#3B4C6D] dark:text-[#8DA5D1] flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Centang Minum Obat Hari Ini
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tandai Sudah atau Terlewat setiap jadwal obat Anda
                </p>
              </div>
            </div>
          </div>

          {/* Daily Check-off List */}
          {enabledSchedules.length === 0 ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 p-4 text-sm text-slate-500 dark:text-slate-400">
              Belum ada alarm jadwal obat aktif. Buka menu <strong>Alarm Obat &amp; Tensi</strong> untuk menambahkan jadwal.
            </div>
          ) : (
            <div className="space-y-2.5">
              {enabledSchedules.map((sched) => {
                const isTaken =
                  sched.lastTakenDate === todayDate ||
                  (sched.takenHistoryDates || []).includes(todayDate);
                const isMissed = !isTaken && missedIds[sched.id];
                const isBusy = busyId === sched.id;

                return (
                  <div
                    key={sched.id}
                    className={`rounded-xl border p-3.5 transition-colors space-y-2.5 ${
                      isTaken
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/60'
                        : isMissed
                        ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200 dark:border-amber-800/60'
                        : 'bg-slate-50/80 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {sched.drugName} · {sched.doseLabel}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3.5 h-3.5 text-[#5C6B8A]" aria-hidden="true" />
                          <span className="tabular-nums font-semibold">{sched.timeOfDay}</span>
                          <span>· {sched.mealRule}</span>
                        </p>
                      </div>
                      <span
                        className={`text-[0.6875rem] font-bold shrink-0 ${
                          isTaken
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : isMissed
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {isTaken ? 'Sudah' : isMissed ? 'Terlewat' : 'Belum'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleTaken(sched, true)}
                        className={`min-h-[36px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          isTaken
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-white dark:bg-[#161E2E] border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sudah Minum</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleTaken(sched, false)}
                        className={`min-h-[36px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          isMissed
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-white dark:bg-[#161E2E] border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-amber-50 hover:text-amber-700'
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Terlewat</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 7-Day Weekly Adherence Visual Strip */}
          <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Ringkasan Kepatuhan 7 Hari Terakhir
              </p>
              <span className="text-sm font-extrabold text-[#3B4C6D] dark:text-[#8DA5D1] tabular-nums">
                {data?.adherenceSummary.adherence7dPct ?? 0}%
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {weeklyDays.map((day) => (
                <div key={day.dateKey} className="flex flex-col items-center gap-1">
                  <div
                    title={`${day.dayLabel}: ${day.taken}/${day.total} obat (${day.pct}%)`}
                    className="w-full h-14 rounded-lg bg-slate-100 dark:bg-slate-800/80 overflow-hidden flex items-end p-0.5"
                  >
                    <div
                      style={{ height: `${day.total > 0 ? Math.max(8, day.pct) : 0}%` }}
                      className={`w-full rounded-md transition-all duration-500 ${
                        day.pct === 100
                          ? 'bg-gradient-to-t from-[#2F3A55] to-[#8DA5D1]'
                          : day.pct > 0
                          ? 'bg-gradient-to-t from-amber-500 to-amber-300'
                          : 'bg-slate-300/60 dark:bg-slate-700'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[0.65625rem] font-semibold ${
                      day.isToday
                        ? 'text-[#3B4C6D] dark:text-[#8DA5D1] font-bold'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {day.dayLabel}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-[0.71875rem] text-slate-500 dark:text-slate-400">
              {weeklyStreak > 0
                ? `Konsistensi luar biasa: ${weeklyStreak} hari berturut-turut minum obat lengkap.`
                : 'Lengkapi semua centang obat hari ini untuk membangun kebiasaan patuh.'}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
