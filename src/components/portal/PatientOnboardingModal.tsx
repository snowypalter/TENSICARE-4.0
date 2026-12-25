import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  HeartPulse,
  MessageSquare,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  isSpeechSupported,
  stopSpeech,
  subscribeSpeechStatus,
  toggleIndonesianSpeech,
} from '../../utils/speechReader';

interface PatientOnboardingModalProps {
  open: boolean;
  patientName: string;
  patientCode: string;
  onClose: () => void;
  onNavigate?: (tab: string) => void;
}

const STEPS = [
  {
    title: 'Selamat Datang di Portal Pasien TensiCare',
    subtitle: 'Pendamping harian mudah dibaca untuk menjaga tekanan darah tetap stabil.',
    description:
      'Semua menu penting tersedia di panel samping kiri berbentuk gelombang. Ketuk ikon menu atau tombol garis tiga untuk membuka label lengkap.',
    icon: HeartPulse,
    ctaLabel: null,
    ctaTab: null,
  },
  {
    title: 'Catat Tensi & Cek Obat Harian',
    subtitle: 'Pantau grafik tekanan darah dan tanda bahaya setiap hari.',
    description:
      'Di halaman Dasbor Anda bisa langsung menekan Sudah Diminum atau Terlewat, melihat tren mingguan, dan menyalakan pengingat suara Bahasa Indonesia.',
    icon: BellRing,
    ctaLabel: 'Buka Alarm & Catat Tensi',
    ctaTab: 'tracker',
  },
  {
    title: 'Jadwal Kontrol Dokter & Stok Obat',
    subtitle: 'Cegah obat habis mendadak sebelum jadwal kontrol tiba.',
    description:
      'Catat sisa tablet di rumah dan tanggal kontrol berikutnya. Anda akan melihat peringatan otomatis bila stok obat tinggal 7 hari lagi atau jadwal kontrol sudah dekat.',
    icon: CalendarClock,
    ctaLabel: null,
    ctaTab: null,
  },
  {
    title: 'Baca Edukasi & Chat Apoteker',
    subtitle: 'Tersedia materi hipertensi bergambar, audio baca, dan konsultasi langsung.',
    description:
      'Gunakan menu Edukasi untuk mempelajari cara kerja obat serta tips pola hidup sehat, atau kirim pertanyaan melalui Chat dengan Apoteker kapan saja.',
    icon: BookOpen,
    ctaLabel: 'Mulai Baca Edukasi',
    ctaTab: 'education',
  },
];

export const PatientOnboardingModal: React.FC<PatientOnboardingModalProps> = ({
  open,
  patientName,
  patientCode,
  onClose,
  onNavigate,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const speechOk = isSpeechSupported();

  useEffect(() => {
    const unsub = subscribeSpeechStatus(setSpeakingId);
    return () => {
      unsub();
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (open) setStepIdx(0);
    else stopSpeech();
  }, [open]);

  if (!open) return null;

  const current = STEPS[stepIdx];
  const Icon = current.icon;
  const isLast = stepIdx === STEPS.length - 1;
  const speechId = `patient-guide-step-${stepIdx}`;

  const handleFinish = () => {
    stopSpeech();
    onClose();
  };

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tc-onboarding-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleFinish}
          className="fixed inset-0 bg-[#0E1420]/60 backdrop-blur-[2px]"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-lg rounded-3xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 shadow-2xl overflow-hidden"
        >
          {/* Top Navy Header */}
          <div className="bg-gradient-to-br from-[#5C6B8A] via-[#3B4C6D] to-[#2F3A55] px-6 py-5 text-white flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-2xl bg-white/18 flex items-center justify-center shrink-0">
                <Icon className="w-6 h-6 text-white" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[0.6875rem] font-semibold tracking-wider uppercase text-[#DCE6F7]">
                  Panduan Pasien · Langkah {stepIdx + 1} dari {STEPS.length}
                </p>
                <p className="text-xs text-[#E4EBF6]/90 mt-0.5">
                  {patientName} ({patientCode})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleFinish}
              aria-label="Tutup panduan"
              className="w-8 h-8 rounded-lg bg-white/12 hover:bg-white/24 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          </div>

          {/* Step Body */}
          <div className="p-6 space-y-4">
            <div className="space-y-1.5">
              <h2
                id="tc-onboarding-title"
                className="text-xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug"
              >
                {current.title}
              </h2>
              <p className="text-sm font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                {current.subtitle}
              </p>
            </div>

            <p className="text-[0.9375rem] leading-relaxed text-[#2F3A55]/90 dark:text-[#DCE6F7]">
              {current.description}
            </p>

            {/* Quick Voice Reader + Optional Jump Link */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {speechOk && (
                <button
                  type="button"
                  onClick={() =>
                    toggleIndonesianSpeech(
                      speechId,
                      `${current.title}. ${current.subtitle}. ${current.description}`
                    )
                  }
                  className={`inline-flex items-center gap-2 px-3.5 min-h-[40px] rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    speakingId === speechId
                      ? 'bg-[#2F3A55] text-white border-[#2F3A55]'
                      : 'bg-[#F5F6F3] dark:bg-[#1E293D] border-[#2F3A55]/15 text-[#2F3A55] dark:text-[#EBF0F7]'
                  }`}
                >
                  {speakingId === speechId ? (
                    <Square className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                  <span>{speakingId === speechId ? 'Hentikan Suara' : 'Bacakan Langkah Ini'}</span>
                </button>
              )}

              {current.ctaLabel && current.ctaTab && onNavigate && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate(current.ctaTab!);
                    handleFinish();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-[#DCE6F7]/70 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#DCE6F7] text-xs font-bold hover:bg-[#DCE6F7] cursor-pointer"
                >
                  {current.ctaTab === 'education' ? (
                    <BookOpen className="w-3.5 h-3.5" />
                  ) : (
                    <MessageSquare className="w-3.5 h-3.5" />
                  )}
                  <span>{current.ctaLabel}</span>
                </button>
              )}
            </div>

            {/* Step Dots */}
            <div className="flex items-center justify-center gap-2 pt-2">
              {STEPS.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  aria-label={`Langkah ${idx + 1}`}
                  onClick={() => {
                    stopSpeech();
                    setStepIdx(idx);
                  }}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === stepIdx
                      ? 'w-7 bg-[#2F3A55] dark:bg-[#8DA5D1]'
                      : 'w-2 bg-[#DCE6F7] dark:bg-[#27354D]'
                  }`}
                />
              ))}
            </div>

            {/* Navigation Footer */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
              <button
                type="button"
                onClick={handleFinish}
                className="text-xs font-semibold text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-white cursor-pointer"
              >
                Lewati panduan
              </button>

              <div className="flex items-center gap-2">
                {stepIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeech();
                      setStepIdx((i) => Math.max(0, i - 1));
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    if (isLast) handleFinish();
                    else setStepIdx((i) => Math.min(STEPS.length - 1, i + 1));
                  }}
                  className="inline-flex items-center gap-1.5 px-4 min-h-[42px] rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BBE0] text-white dark:text-[#0E1420] text-sm font-bold cursor-pointer shadow-sm"
                >
                  {isLast ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Mengerti, Mulai</span>
                    </>
                  ) : (
                    <>
                      <span>Lanjut</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
