import React, { useState } from 'react';
import {
  Download,
  HelpCircle,
  MoreVertical,
  QrCode,
  Share,
  Smartphone,
  Type as TypeIcon,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const OfflineStatusBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="tc-no-print bg-[#2F3A55] dark:bg-[#1E293D] text-[#F5F6F3] border-b border-white/15 px-4 py-2.5"
    >
      <div className="max-w-[1200px] mx-auto flex items-center justify-center gap-2 text-xs sm:text-sm text-center">
        <WifiOff className="w-4 h-4 text-[#DCE6F7] shrink-0" aria-hidden="true" />
        <span>
          Mode Offline: Koneksi internet terputus. Materi dan jadwal tersimpan tetap bisa dibaca,
          pencatatan baru memerlukan sambungan internet.
        </span>
      </div>
    </div>
  );
};

interface IosInstallModalProps {
  open: boolean;
  onClose: () => void;
  fontScale?: 'normal' | 'large' | 'xlarge';
  onChangeFontScale?: (scale: 'normal' | 'large' | 'xlarge') => void;
  elderlyMode?: boolean;
  onToggleElderlyMode?: (next: boolean) => void;
}

export const IosInstallModal: React.FC<IosInstallModalProps> = ({
  open,
  onClose,
  fontScale,
  onChangeFontScale,
  elderlyMode,
  onToggleElderlyMode,
}) => {
  const { canPromptInstall, triggerInstall } = usePWAInstall();
  const [installTab, setInstallTab] = useState<'android' | 'ios'>(() => {
    if (typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)) {
      return 'ios';
    }
    return 'android';
  });

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/45 dark:bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-[#161E2E] rounded-3xl p-5 sm:p-6 border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 shadow-2xl space-y-5 text-[#2F3A55] dark:text-[#EBF0F7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="ios-install-modal-title" className="text-base sm:text-lg font-bold leading-snug">
                Pasang di Layar HP &amp; Bantuan Lansia
              </h2>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                Panduan 1 menit agar mudah dibuka setiap hari dari beranda ponsel
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan pasang aplikasi"
            className="w-10 h-10 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* One-tap native install when Chrome/Edge prompt is available */}
        {canPromptInstall && (
          <div className="rounded-2xl bg-[#DCE6F7]/75 dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                Pasang Otomatis 1 Ketukan
              </p>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                Tambahkan ikon TensiCare langsung ke layar depan HP Anda.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                const ok = await triggerInstall();
                if (ok) onClose();
              }}
              className="min-h-[44px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BAE0] text-white dark:text-[#0E1420] text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Pasang Sekarang</span>
            </button>
          </div>
        )}

        {/* Home Screen Guide Switcher (Android vs iPhone) */}
        <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D]/80 border border-[#2F3A55]/10 dark:border-white/10 p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Cara Pasang Ikon di Layar Utama HP
            </h3>
            <div className="inline-flex rounded-xl bg-white dark:bg-[#161E2E] p-1 border border-[#2F3A55]/10 dark:border-white/10">
              <button
                type="button"
                onClick={() => setInstallTab('android')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  installTab === 'android'
                    ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                    : 'text-[#6E6F73] dark:text-[#A6B2C7]'
                }`}
              >
                HP Android
              </button>
              <button
                type="button"
                onClick={() => setInstallTab('ios')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  installTab === 'ios'
                    ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                    : 'text-[#6E6F73] dark:text-[#A6B2C7]'
                }`}
              >
                iPhone / iPad
              </button>
            </div>
          </div>

          {installTab === 'android' ? (
            <ol className="space-y-2.5 text-sm leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-white dark:bg-[#161E2E] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Buka aplikasi ini di <strong>Google Chrome</strong>, lalu ketuk ikon{' '}
                  <strong className="inline-flex items-center gap-0.5 font-semibold">
                    <MoreVertical className="w-3.5 h-3.5 inline" aria-hidden="true" /> Titik Tiga
                  </strong>{' '}
                  di pojok kanan atas layar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-white dark:bg-[#161E2E] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Pilih menu <strong>Tambahkan ke layar utama</strong> (<em>Add to Home screen</em>)
                  atau <strong>Instal aplikasi</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-white dark:bg-[#161E2E] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Tekan <strong>Tambah / Instal</strong>. Ikon TensiCare akan muncul di layar utama
                  HP seperti aplikasi biasa.
                </span>
              </li>
            </ol>
          ) : (
            <ol className="space-y-2.5 text-sm leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-white dark:bg-[#161E2E] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Buka di browser <strong>Safari</strong>, lalu ketuk ikon{' '}
                  <strong className="inline-flex items-center gap-1 font-semibold">
                    <Share className="w-3.5 h-3.5" aria-hidden="true" /> Bagikan (Share)
                  </strong>{' '}
                  di bilah menu bawah.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-white dark:bg-[#161E2E] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Gulir ke bawah lalu pilih{' '}
                  <strong className="font-semibold">Tambah ke Layar Utama (Add to Home Screen)</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-white dark:bg-[#161E2E] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Ketuk <strong className="font-semibold">Tambah</strong> agar ikon TensiCare muncul
                  di layar utama iPhone Anda.
                </span>
              </li>
            </ol>
          )}
        </div>

        {/* Elderly Quick Accessibility & Usage Tips */}
        <div className="rounded-2xl bg-[#E7E2DE]/45 dark:bg-[#1E293D]/55 border border-[#2F3A55]/10 dark:border-white/10 p-4 space-y-3">
          <h3 className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
            <span>Bantuan Cepat untuk Lansia &amp; Keluarga</span>
          </h3>

          {onToggleElderlyMode && (
            <div className="rounded-xl bg-white dark:bg-[#161E2E] p-3 border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                  Mode Ringkas Ramah Lansia
                </p>
                <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-snug">
                  Tombol lebih besar, alur sederhana, dan fokus suara bantu baca.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(elderlyMode)}
                onClick={() => onToggleElderlyMode(!elderlyMode)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                  elderlyMode
                    ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                    : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] border border-[#2F3A55]/15'
                }`}
              >
                {elderlyMode ? 'Aktif' : 'Aktifkan'}
              </button>
            </div>
          )}

          {onChangeFontScale && fontScale && (
            <div className="rounded-xl bg-white dark:bg-[#161E2E] p-3 border border-[#2F3A55]/10 dark:border-white/10 space-y-2">
              <p className="text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-1.5">
                <TypeIcon className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1]" />
                <span>Atur Besar Huruf Layar Sekarang:</span>
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'normal', label: 'Standar' },
                    { id: 'large', label: 'Besar' },
                    { id: 'xlarge', label: 'Ekstra Besar' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeFontScale(opt.id)}
                    aria-pressed={fontScale === opt.id}
                    className={`min-w-0 min-h-[38px] px-1.5 py-1 rounded-lg text-xs font-semibold leading-tight text-center transition-colors cursor-pointer ${
                      fontScale === opt.id
                        ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                        : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <ul className="space-y-2 text-xs sm:text-sm text-[#2F3A55] dark:text-[#EBF0F7] leading-relaxed">
            <li className="flex items-start gap-2">
              <Volume2 className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Baca dengan Suara:</strong> Ketuk tombol <em>Dengarkan</em> di halaman Edukasi
                atau Tanya AI bila mata lelah membaca tulisan kecil.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <QrCode className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Masuk Tanpa Kata Sandi:</strong> Cukup ketuk <em>Masuk / Scan QR</em> lalu
                arahkan kamera ke kartu peserta Anda.
              </span>
            </li>
          </ul>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] rounded-2xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BAE0] text-white dark:text-[#0E1420] text-sm font-bold cursor-pointer"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
};

interface PWAInstallMenuItemProps {
  onCloseMenu: () => void;
  onOpenIosGuide: () => void;
}

export const PWAInstallMenuItem: React.FC<PWAInstallMenuItemProps> = ({
  onCloseMenu,
  onOpenIosGuide,
}) => {
  const { canPromptInstall, isStandalone, triggerInstall } = usePWAInstall();

  if (isStandalone) {
    return (
      <button
        type="button"
        onClick={() => {
          onCloseMenu();
          onOpenIosGuide();
        }}
        className="w-full text-left px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center gap-2.5 cursor-pointer"
      >
        <HelpCircle className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
        <span>Bantuan Lansia &amp; Layar HP</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={async () => {
        onCloseMenu();
        if (canPromptInstall) {
          await triggerInstall();
        } else {
          onOpenIosGuide();
        }
      }}
      className="w-full text-left px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center gap-2.5 cursor-pointer"
    >
      <Download className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
      <span>{canPromptInstall ? 'Pasang Aplikasi (PWA)' : 'Pasang ke Layar HP & Bantuan'}</span>
    </button>
  );
};

export const PWAInstallCard: React.FC = () => {
  const {
    canPromptInstall,
    isStandalone,
    dismissed,
    dismiss,
    triggerInstall,
  } = usePWAInstall();
  const [guideModalOpen, setGuideModalOpen] = useState(false);

  if (isStandalone || dismissed) {
    return null;
  }

  return (
    <>
      <section
        aria-label="Pasang Aplikasi TensiCare"
        className="tc-no-print max-w-[1200px] mx-auto px-4 sm:px-6 pt-5"
      >
        <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/22 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_8px_24px_-12px_rgba(47,58,85,0.14)]">
          <div className="flex items-start gap-3.5">
            <span className="w-11 h-11 rounded-2xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="space-y-0.5">
              <h2 className="text-sm sm:text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                Pasang TensiCare di Layar Utama Ponsel
              </h2>
              <p className="text-xs sm:text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
                Buka lebih cepat seperti aplikasi harian — cocok untuk pasien lansia &amp; pendamping keluarga.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                if (canPromptInstall) {
                  await triggerInstall();
                } else {
                  setGuideModalOpen(true);
                }
              }}
              className="min-h-[44px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{canPromptInstall ? 'Pasang Aplikasi' : 'Panduan Pasang di HP'}</span>
            </button>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Tutup ajakan pasang aplikasi"
              className="w-11 h-11 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] text-[#6E6F73] dark:text-[#A6B2C7] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      <IosInstallModal open={guideModalOpen} onClose={() => setGuideModalOpen(false)} />
    </>
  );
};

