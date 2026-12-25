import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileText,
  HelpCircle,
  MessageCircle,
  Printer,
  ShieldCheck,
  Siren,
  Square,
  Stethoscope,
  Volume2,
  X,
} from 'lucide-react';
import type { BloodPressureLog, MedicationSchedule } from '../types';
import {
  DRUG_GROUP_MISSED_DOSE_GUIDES,
  EMERGENCY_RED_FLAGS,
  MISSED_DOSE_GENERAL_RULES,
  buildDoctorVisitReportText,
  computeDoctorVisitMetrics,
  type DrugGroupMissedDoseGuide,
} from '../data/missedDoseGuidance';
import {
  isSpeechSupported,
  stopSpeech,
  subscribeSpeechStatus,
  toggleIndonesianSpeech,
} from '../utils/speechReader';
import {
  buildShareWhatsappUrl,
  buildTrackerWhatsappSummary,
  copyTextToClipboard,
} from '../utils/whatsappHelper';
import { MissedDoseVisualDiagram } from './PatientVisualGuides';

interface MissedDoseModalProps {
  open: boolean;
  initialGroupId?: DrugGroupMissedDoseGuide['id'];
  drugContextName?: string | null;
  onClose: () => void;
}

export const MissedDoseModal: React.FC<MissedDoseModalProps> = ({
  open,
  initialGroupId = 'ccb',
  drugContextName,
  onClose,
}) => {
  const [selectedGroupId, setSelectedGroupId] =
    useState<DrugGroupMissedDoseGuide['id']>(initialGroupId);
  const [copiedGuide, setCopiedGuide] = useState(false);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const speechSupported = isSpeechSupported();

  useEffect(() => {
    const unsub = subscribeSpeechStatus(setActiveSpeechId);
    return () => unsub();
  }, []);

  React.useEffect(() => {
    if (open) {
      setSelectedGroupId(initialGroupId);
      setCopiedGuide(false);
    } else {
      stopSpeech();
    }
  }, [open, initialGroupId]);

  if (!open) return null;

  const activeGuide =
    DRUG_GROUP_MISSED_DOSE_GUIDES.find((g) => g.id === selectedGroupId) ||
    DRUG_GROUP_MISSED_DOSE_GUIDES[0];

  const guideSpeechText = [
    `Panduan lupa minum obat golongan ${activeGuide.label}.`,
    `Aturan emas: ${MISSED_DOSE_GENERAL_RULES.map((r) => `${r.title}: ${r.detail}`).join(' ')}`,
    `Instruksi khusus golongan ini: ${activeGuide.missedDoseRule}`,
    `Perhatian: ${activeGuide.criticalWarning}`,
  ].join(' ');

  const handleCopyGuide = async () => {
    const text = [
      `Panduan Lupa Minum Obat (${activeGuide.label} — ${activeGuide.examples})`,
      `Aturan Khusus: ${activeGuide.missedDoseRule}`,
      `Efek Samping Ringan: ${activeGuide.sideEffectWatch}`,
      `Waspada: ${activeGuide.criticalWarning}`,
      'Larangan Penting: JANGAN PERNAH menggandakan 2 dosis sekaligus.',
    ].join('\n');
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedGuide(true);
      setTimeout(() => setCopiedGuide(false), 2600);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="missed-dose-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/50 dark:bg-black/75 backdrop-blur-xs tc-no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-white dark:bg-[#161E2E] rounded-3xl p-5 sm:p-7 border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 shadow-[0_24px_60px_-15px_rgba(12,18,32,0.5)] space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-[#5C6B8A] dark:text-[#8DA5D1] uppercase flex items-center gap-1.5">
              <Stethoscope className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Panduan Apoteker Klinis TensiCare</span>
            </p>
            <h2
              id="missed-dose-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]"
            >
              {drugContextName
                ? `Lupa Minum ${drugContextName} & Efek Samping`
                : 'Panduan Aman Jika Lupa Minum Obat & Efek Samping'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan lupa minum obat"
            className="w-10 h-10 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Golden Rules */}
        <div className="rounded-2xl bg-[#2F3A55] dark:bg-[#1E293D] text-[#F5F6F3] p-4 sm:p-5 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#DCE6F7] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>3 Aturan Emas Saat Jadwal Obat Terlewat</span>
          </p>
          <div className="grid grid-cols-1 gap-2.5">
            {MISSED_DOSE_GENERAL_RULES.map((rule, idx) => (
              <div
                key={rule.title}
                className="rounded-xl bg-white/10 border border-white/12 p-3 space-y-1"
              >
                <p className="text-xs sm:text-sm font-bold text-white">
                  {idx + 1}. {rule.title}
                </p>
                <p className="text-xs text-[#E7E2DE]/95 leading-relaxed">{rule.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <MissedDoseVisualDiagram compact />

        {/* Drug Class Selector */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
              Pilih Golongan Obat Anda untuk Instruksi Spesifik:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DRUG_GROUP_MISSED_DOSE_GUIDES.map((g) => {
                const active = g.id === activeGuide.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGroupId(g.id)}
                    aria-pressed={active}
                    className={`px-3 min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                        : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] border border-[#2F3A55]/12 dark:border-[#9EB5DD]/20 hover:bg-[#E7E2DE]'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/12 dark:border-[#9EB5DD]/18 p-4 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#2F3A55]/10 dark:border-white/10 pb-2">
              <h3 className="text-sm sm:text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                {activeGuide.label}
              </h3>
              <span className="text-xs font-medium text-[#5C6B8A] dark:text-[#8DA5D1]">
                Contoh: {activeGuide.examples}
              </span>
            </div>
            <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
              <div>
                <p className="font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                  Aturan Bila Lupa Minum:
                </p>
                <p className="text-[#6E6F73] dark:text-[#A6B2C7]">{activeGuide.missedDoseRule}</p>
              </div>
              <div>
                <p className="font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                  Efek Samping Ringan yang Perlu Diamati:
                </p>
                <p className="text-[#6E6F73] dark:text-[#A6B2C7]">{activeGuide.sideEffectWatch}</p>
              </div>
              <div className="rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 p-3 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7] shrink-0 mt-0.5" />
                <p className="text-xs text-[#2F3A55] dark:text-[#EBF0F7] font-medium">
                  {activeGuide.criticalWarning}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Emergency Triage */}
        <div className="rounded-2xl bg-[#E7E2DE]/60 dark:bg-[#2A2029] border border-[#2F3A55]/20 dark:border-[#9EB5DD]/20 p-4 space-y-2">
          <p className="text-xs sm:text-sm font-bold text-[#2F3A55] dark:text-[#F5E6EB] flex items-center gap-2">
            <Siren className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Tanda Bahaya — Segera ke IGD atau Hubungi 119</span>
          </p>
          <ul className="space-y-1.5 text-xs text-[#2F3A55]/90 dark:text-[#EBF0F7]/90">
            {EMERGENCY_RED_FLAGS.map((flag, i) => (
              <li key={i} className="flex items-start gap-2">
                <span aria-hidden="true" className="font-bold">
                  •
                </span>
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {speechSupported && (
            <button
              type="button"
              onClick={() => toggleIndonesianSpeech('modal-missed-dose', guideSpeechText)}
              className={`flex-1 min-w-[160px] min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer border ${
                activeSpeechId === 'modal-missed-dose'
                  ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-[#2F3A55]'
                  : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] border-[#2F3A55]/15'
              }`}
            >
              {activeSpeechId === 'modal-missed-dose' ? (
                <Square className="w-4 h-4 fill-current" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{activeSpeechId === 'modal-missed-dose' ? 'Hentikan Suara' : 'Bacakan Panduan'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyGuide}
            className="min-h-[44px] px-4 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border border-[#2F3A55]/15 text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {copiedGuide ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
            <span>{copiedGuide ? 'Tersalin!' : 'Salin Panduan'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-w-[150px] min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#4F6694] hover:bg-[#5C6B8A] text-white text-sm font-semibold cursor-pointer"
          >
            Mengerti &amp; Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

interface DoctorVisitSummaryModalProps {
  open: boolean;
  respondentCode: string;
  todayDate: string;
  adherence7dPct: number;
  adherence30dPct: number;
  schedules: MedicationSchedule[];
  bpLogs: BloodPressureLog[];
  onClose: () => void;
  onDownloaded?: () => void;
}

export const DoctorVisitSummaryModal: React.FC<DoctorVisitSummaryModalProps> = ({
  open,
  respondentCode,
  todayDate,
  adherence7dPct,
  adherence30dPct,
  schedules,
  bpLogs,
  onClose,
  onDownloaded,
}) => {
  const metrics = useMemo(() => computeDoctorVisitMetrics(bpLogs), [bpLogs]);
  const hasEnabledSchedules = schedules.some((s) => s.enabled);
  const [copiedWhatsapp, setCopiedWhatsapp] = useState(false);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const speechSupported = isSpeechSupported();

  useEffect(() => {
    const unsub = subscribeSpeechStatus(setActiveSpeechId);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!open) {
      stopSpeech();
      setCopiedWhatsapp(false);
    }
  }, [open]);

  const whatsappSummaryText = useMemo(
    () =>
      buildTrackerWhatsappSummary({
        respondentCode,
        todayDate,
        adherence7dPct,
        schedules,
        bpLogs,
      }),
    [respondentCode, todayDate, adherence7dPct, schedules, bpLogs]
  );

  if (!open) return null;

  const summarySpeechText = [
    `Ringkasan pemantauan kesehatan peserta ${respondentCode || 'TensiCare'}.`,
    metrics.meanSys !== null && metrics.meanDia !== null
      ? `Rata-rata tekanan darah ${metrics.meanSys} per ${metrics.meanDia} milimeter air raksa dari ${metrics.totalLogs} pengukuran.`
      : 'Belum ada catatan tekanan darah.',
    hasEnabledSchedules
      ? `Kepatuhan minum obat 7 hari terakhir ${adherence7dPct} persen.`
      : 'Belum ada jadwal obat aktif.',
  ].join(' ');

  const handleCopyWhatsapp = async () => {
    const ok = await copyTextToClipboard(whatsappSummaryText);
    if (ok) {
      setCopiedWhatsapp(true);
      setTimeout(() => setCopiedWhatsapp(false), 2600);
    }
  };

  const handleDownloadTxt = () => {
    const content = buildDoctorVisitReportText({
      respondentCode,
      todayDate,
      adherence7dPct,
      adherence30dPct,
      schedules,
      bpLogs,
    });
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ringkasan_Kontrol_TENSI_CARE_${respondentCode || 'Pasien'}_${todayDate}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onDownloaded?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="doctor-summary-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/50 dark:bg-black/75 backdrop-blur-xs tc-print-modal-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#161E2E] rounded-3xl p-5 sm:p-8 border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 shadow-[0_24px_60px_-15px_rgba(12,18,32,0.5)] space-y-5 tc-print-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#2F3A55]/12 dark:border-white/12 pb-4">
          <div className="space-y-1">
            <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-[#5C6B8A] dark:text-[#8DA5D1] uppercase flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Laporan Pemantauan Mandiri Pasien · TensiCare</span>
            </p>
            <h2
              id="doctor-summary-title"
              className="font-display text-xl sm:text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]"
            >
              Ringkasan Tensi &amp; Kepatuhan untuk Kontrol Dokter
            </h2>
            <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums">
              Kode Peserta: <strong className="text-[#2F3A55] dark:text-[#EBF0F7]">{respondentCode || 'Peserta'}</strong> · Tanggal Ringkasan: {todayDate} (WIB)
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup ringkasan kontrol dokter"
            className="w-10 h-10 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center shrink-0 cursor-pointer tc-no-print"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Strip */}
        <div className="flex flex-wrap items-center gap-2 tc-no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#4F6694] hover:bg-[#5C6B8A] text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Cetak / Simpan PDF</span>
          </button>
          <button
            type="button"
            onClick={handleCopyWhatsapp}
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-[#2F3A55] dark:text-[#EBF0F7] text-xs sm:text-sm font-semibold cursor-pointer"
          >
            {copiedWhatsapp ? (
              <Check className="w-4 h-4 text-[#2F3A55] dark:text-[#8DA5D1]" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{copiedWhatsapp ? 'Tersalin!' : 'Salin untuk WhatsApp'}</span>
          </button>
          <a
            href={buildShareWhatsappUrl(whatsappSummaryText)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-[#2F3A55] dark:text-[#EBF0F7] text-xs sm:text-sm font-semibold"
          >
            <MessageCircle className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
            <span>Kirim WhatsApp</span>
          </a>
          {speechSupported && (
            <button
              type="button"
              onClick={() => toggleIndonesianSpeech('modal-doctor-summary', summarySpeechText)}
              className={`inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer ${
                activeSpeechId === 'modal-doctor-summary'
                  ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-[#2F3A55]'
                  : 'bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border-[#2F3A55]/15 text-[#2F3A55] dark:text-[#EBF0F7]'
              }`}
            >
              {activeSpeechId === 'modal-doctor-summary' ? (
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{activeSpeechId === 'modal-doctor-summary' ? 'Hentikan Suara' : 'Bacakan'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-[#2F3A55] dark:text-[#EBF0F7] text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Unduh (.txt)</span>
          </button>
        </div>

        {/* Clinical Summary Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] p-3.5 border border-[#2F3A55]/10">
            <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">Rata-rata Tensi</p>
            <p className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums mt-0.5">
              {metrics.meanSys !== null && metrics.meanDia !== null
                ? `${metrics.meanSys}/${metrics.meanDia}`
                : '-'}
            </p>
            <p className="text-[0.6875rem] text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
              {metrics.totalLogs} ukur HBPM
            </p>
          </div>

          <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] p-3.5 border border-[#2F3A55]/10">
            <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">Rentang Sistolik</p>
            <p className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums mt-0.5">
              {metrics.minSys !== null && metrics.maxSys !== null
                ? `${metrics.minSys}–${metrics.maxSys}`
                : '-'}
            </p>
            <p className="text-[0.6875rem] text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
              {metrics.alertCount} catatan ekstrem
            </p>
          </div>

          <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] p-3.5 border border-[#2F3A55]/10">
            <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">Kepatuhan 7 Hari</p>
            <p className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums mt-0.5">
              {hasEnabledSchedules ? `${adherence7dPct}%` : '-'}
            </p>
            <p className="text-[0.6875rem] text-[#5C6B8A] dark:text-[#8DA5D1]">Obat rutin aktif</p>
          </div>

          <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] p-3.5 border border-[#2F3A55]/10">
            <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">Kepatuhan 30 Hari</p>
            <p className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums mt-0.5">
              {hasEnabledSchedules ? `${adherence30dPct}%` : '-'}
            </p>
            <p className="text-[0.6875rem] text-[#5C6B8A] dark:text-[#8DA5D1]">
              {metrics.meanPulse !== null ? `Nadi rata² ${metrics.meanPulse} bpm` : 'Rata² periode'}
            </p>
          </div>
        </div>

        {/* Medication Regimen */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            1. Daftar Obat Antihipertensi &amp; Jadwal Konsumsi
          </h3>
          {schedules.length === 0 ? (
            <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] italic">
              Belum ada jadwal obat yang tersimpan.
            </p>
          ) : (
            <div className="rounded-2xl border border-[#2F3A55]/12 dark:border-white/12 divide-y divide-[#2F3A55]/10">
              {schedules.map((s) => (
                <div key={s.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono font-bold text-[#2F3A55] dark:text-[#EBF0F7] mr-2">
                      {s.timeOfDay} WIB
                    </span>
                    <strong className="text-[#2F3A55] dark:text-[#EBF0F7]">{s.drugName}</strong>{' '}
                    <span className="text-[#5C6B8A] dark:text-[#8DA5D1]">({s.doseLabel})</span>
                  </div>
                  <span className="text-[#6E6F73] dark:text-[#A6B2C7]">
                    {s.mealRule} · {s.enabled ? 'Aktif' : 'Dijeda'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Last 15 BP Readings Table */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            2. Riwayat Tekanan Darah Mandiri (Maks. 15 Catatan Terbaru)
          </h3>
          {bpLogs.length === 0 ? (
            <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] italic">
              Belum ada catatan tekanan darah HBPM.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[#2F3A55]/12 dark:border-white/12">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F6F3] dark:bg-[#1E293D] text-[#5C6B8A] dark:text-[#8DA5D1]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Tanggal (WIB)</th>
                    <th className="px-3 py-2 font-semibold">Waktu</th>
                    <th className="px-3 py-2 font-semibold">Tensi (mmHg)</th>
                    <th className="px-3 py-2 font-semibold">Nadi</th>
                    <th className="px-3 py-2 font-semibold">Klasifikasi</th>
                    <th className="px-3 py-2 font-semibold">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2F3A55]/10">
                  {bpLogs.slice(0, 15).map((log) => (
                    <tr key={log.id}>
                      <td className="px-3 py-2 tabular-nums whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString('id-ID', {
                          timeZone: 'Asia/Jakarta',
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </td>
                      <td className="px-3 py-2">{log.period}</td>
                      <td className="px-3 py-2 font-mono font-bold tabular-nums">
                        {log.systolic}/{log.diastolic}
                      </td>
                      <td className="px-3 py-2 tabular-nums">{log.pulse ? `${log.pulse} bpm` : '-'}</td>
                      <td className="px-3 py-2 font-medium">{log.classification}</td>
                      <td className="px-3 py-2 text-[#6E6F73] dark:text-[#A6B2C7]">
                        {log.notes || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7] border-t border-[#2F3A55]/10 pt-3 flex items-center gap-1.5">
          <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            Ringkasan ini membantu dokter &amp; apoteker menilai respons terapi selama di rumah dan
            tidak menggantikan evaluasi medis langsung.
          </span>
        </p>
      </div>
    </div>
  );
};
