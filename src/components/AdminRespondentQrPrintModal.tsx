import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, QrCode, X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import type { ResearchSettings, Respondent } from '../types';

interface AdminRespondentQrPrintModalProps {
  open: boolean;
  onClose: () => void;
  respondents: Respondent[];
  researchSettings: ResearchSettings | null;
}

const SAMPLE_IDS = new Set(['resp-1', 'resp-2', 'resp-3', 'resp-4', 'resp-5', 'resp-6']);

export const AdminRespondentQrPrintModal: React.FC<AdminRespondentQrPrintModalProps> = ({
  open,
  onClose,
  respondents,
  researchSettings,
}) => {
  const [filterMode, setFilterMode] = useState<'active' | 'unconsented' | 'non_sample'>('active');
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  const visibleList = useMemo(() => {
    return respondents.filter((r) => {
      if (filterMode === 'unconsented') return r.status === 'active' && !r.consented;
      if (filterMode === 'non_sample') return r.status === 'active' && !SAMPLE_IDS.has(r.id);
      return r.status === 'active';
    });
  }, [respondents, filterMode]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const origin = window.location.origin;

    const generateAll = async () => {
      const entries: Record<string, string> = {};
      for (const r of visibleList) {
        const loginUrl = `${origin}/#/masuk?code=${encodeURIComponent(r.code)}`;
        try {
          entries[r.id] = await QRCode.toDataURL(loginUrl, {
            width: 220,
            margin: 1,
            color: { dark: '#2F3A55', light: '#FFFFFF' },
          });
        } catch {
          // Ignore single card QR error
        }
      }
      if (!cancelled) setQrMap(entries);
    };

    void generateAll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, visibleList, onClose]);

  if (!open) return null;

  const origin = window.location.origin;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-print-modal-title"
      className="tc-print-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#2F3A55]/55 dark:bg-black/75 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="tc-print-sheet w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-white dark:bg-[#161E2E] rounded-3xl p-5 sm:p-7 shadow-2xl border border-[#2F3A55]/14 dark:border-white/15 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Non-print toolbar */}
        <div className="tc-no-print flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#2F3A55]/10 dark:border-white/10">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#2F3A55] text-white flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="qr-print-modal-title"
                className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]"
              >
                Cetak Kartu Peserta &amp; QR Code ({visibleList.length} Kartu)
              </h2>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                Format siap cetak kertas A4 (2 kolom). Pasien cukup scan QR atau ketik kode tanpa password.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter kartu peserta"
              value={filterMode}
              onChange={(e) =>
                setFilterMode(e.target.value as 'active' | 'unconsented' | 'non_sample')
              }
              className="min-h-[42px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7]"
            >
              <option value="active">Semua Peserta Aktif</option>
              <option value="unconsented">Peserta Baru (Belum Setuju)</option>
              <option value="non_sample">Selain Data Contoh (Non R-001..R-006)</option>
            </select>

            <button
              type="button"
              onClick={() => window.print()}
              disabled={visibleList.length === 0}
              className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BAE0] disabled:opacity-50 text-white dark:text-[#0E1420] text-xs sm:text-sm font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Cetak / Simpan PDF (A4)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau kartu QR"
              className="w-10 h-10 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {visibleList.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
            Tidak ada peserta yang cocok dengan filter ini. Buat kode peserta terlebih dahulu di tab Responden.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {visibleList.map((r) => {
              const qrSrc = qrMap[r.id];
              const shortHost = origin.replace(/^https?:\/\//i, '');
              return (
                <div
                  key={r.id}
                  className="break-inside-avoid rounded-2xl border-2 border-[#2F3A55]/25 bg-white text-[#2F3A55] p-4 flex items-center gap-4"
                >
                  <div className="w-[118px] h-[118px] rounded-xl border border-[#2F3A55]/15 bg-[#F5F6F3] flex items-center justify-center shrink-0 p-1.5">
                    {qrSrc ? (
                      <img
                        src={qrSrc}
                        alt={`QR Code masuk peserta ${r.code}`}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-[0.6875rem] text-[#6E6F73]">Membuat QR...</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <BrandMark variant="dark" size="sm" />
                      <span className="text-[0.625rem] font-bold uppercase tracking-wider text-[#5C6B8A]">
                        Kartu Peserta
                      </span>
                    </div>

                    <div>
                      <p className="text-[0.6875rem] text-[#6E6F73]">Kode Masuk Anda:</p>
                      <p className="text-2xl font-extrabold font-mono tracking-wider text-[#2F3A55] tabular-nums">
                        {r.code}
                      </p>
                    </div>

                    <p className="text-[0.6875rem] text-[#2F3A55]/90 leading-snug">
                      Pindai QR dengan kamera HP atau buka{' '}
                      <span className="font-mono font-semibold">{shortHost}/#/masuk</span> lalu ketik kode di atas (tanpa password).
                    </p>

                    <p className="text-[0.625rem] text-[#6E6F73] truncate pt-0.5 border-t border-[#2F3A55]/10">
                      {researchSettings?.institutionName || 'Tim Peneliti TensiCare'}
                      {researchSettings?.contactWhatsapp
                        ? ` · WA: +${researchSettings.contactWhatsapp}`
                        : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
