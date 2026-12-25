import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  AlertCircle,
  ShieldCheck,
  Lock,
  Stethoscope,
  ClipboardCheck,
  Building2,
  MessageCircle,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import type { ResearchSettings } from '../types';
import { buildSafeWhatsappUrl } from '../utils/whatsappHelper';

interface ConsentPageProps {
  token: string;
  respondentCode: string;
  onConsentAccepted: (respondent: {
    code: string;
    label: string;
    consented: boolean;
    consentedAt: string | null;
    completedModules?: string[];
  }) => void;
  onExit: () => void;
  researchSettings?: ResearchSettings | null;
}

export const ConsentPage: React.FC<ConsentPageProps> = ({
  token,
  respondentCode,
  onConsentAccepted,
  onExit,
  researchSettings,
}) => {
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const whatsappUrl = buildSafeWhatsappUrl(
    researchSettings?.contactWhatsapp,
    `Halo Tim Peneliti TensiCare, saya peserta ${respondentCode} ingin menanyakan informasi penelitian.`
  );

  const handleContinue = async () => {
    if (!agreed) {
      setError('Centang kotak persetujuan terlebih dahulu untuk melanjutkan.');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/respondent/consent', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'TENSI-CARE',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ agreed: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal menyimpan persetujuan penelitian.');
        return;
      }
      onConsentAccepted(data.respondent);
    } catch {
      setError('Terjadi kendala koneksi. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[#F5F6F3] dark:bg-[#0E1420] py-8 sm:py-12 px-4 transition-colors">
      <div className="max-w-[920px] mx-auto bg-white dark:bg-[#161E2E] rounded-3xl overflow-hidden shadow-[0_20px_50px_-15px_rgba(47,58,85,0.14)] dark:shadow-none border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18">
        {/* Card Header Bar */}
        <div className="px-6 sm:px-8 py-5 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 flex items-center justify-between gap-4">
          <BrandMark variant="auto" size="sm" />
          <span className="text-sm font-medium text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums">
            Persetujuan Penelitian · Kode {respondentCode}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          {/* Left Clipboard & Shield Illustration */}
          <div className="md:col-span-5 bg-[#E7E2DE]/45 dark:bg-[#1E293D]/60 p-6 sm:p-8 flex items-center justify-center">
            <img
              src="/src/assets/images/consent_clipboard_shield_1796460488886.jpg"
              alt="Ilustrasi formulir persetujuan penelitian dengan perisai keamanan data"
              referrerPolicy="no-referrer"
              className="w-full max-w-[260px] rounded-2xl object-cover shadow-[0_10px_30px_-10px_rgba(47,58,85,0.12)]"
            />
          </div>

          {/* Right Consent Copy & Actions */}
          <div className="md:col-span-7 p-6 sm:p-8 md:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <h1 className="font-display text-[1.625rem] sm:text-[1.875rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight flex items-center gap-2.5">
                <ShieldCheck className="w-6 h-6 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
                <span>Persetujuan Penelitian</span>
              </h1>

              <p className="text-[1.03125rem] leading-relaxed text-[#2F3A55] dark:text-[#EBF0F7]">
                Dengan ini, saya menyetujui secara sukarela untuk berpartisipasi dan mengizinkan
                catatan aktivitas edukasi saya di platform TensiCare digunakan untuk keperluan
                penelitian edukasi hipertensi.
              </p>

              {researchSettings && (
                <div className="rounded-2xl bg-[#DCE6F7]/45 dark:bg-[#1E293D] border border-[#5C6B8A]/20 dark:border-[#8DA5D1]/25 p-3.5 space-y-1.5 text-xs sm:text-sm">
                  <p className="font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
                    <span>{researchSettings.studyTitle}</span>
                  </p>
                  <p className="text-[#2F3A55]/85 dark:text-[#EBF0F7]/90">
                    Peneliti: <span className="font-semibold">{researchSettings.researcherName}</span> ·{' '}
                    <span>{researchSettings.institutionName}</span>
                  </p>
                  {researchSettings.ethicsApprovalNumber && (
                    <p className="text-[#6E6F73] dark:text-[#A6B2C7]">
                      Keterangan Etik / KEPK: {researchSettings.ethicsApprovalNumber}
                    </p>
                  )}
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#2F3A55] dark:text-[#DCE6F7] underline underline-offset-4 pt-0.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Kontak Pendamping Penelitian (WhatsApp)</span>
                    </a>
                  )}
                </div>
              )}

              <ul className="space-y-2.5 text-[0.9375rem] leading-relaxed text-[#2F3A55]/85 dark:text-[#EBF0F7]/90">
                <li className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/8 dark:border-[#8DA5D1]/15 p-3 flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-1" aria-hidden="true" />
                  <span>
                    Identitas Anda dijaga kerahasiaannya menggunakan kode responden anonim (
                    <span className="font-mono font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">{respondentCode}</span>
                    ).
                  </span>
                </li>
                <li className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/8 dark:border-[#8DA5D1]/15 p-3 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-1" aria-hidden="true" />
                  <span>
                    Pertanyaan pada fitur Tanya AI disamarkan otomatis jika memuat data pribadi dan
                    dicatat secara anonim untuk evaluasi penelitian serta pengawasan tanda bahaya medis.
                  </span>
                </li>
                <li className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/8 dark:border-[#8DA5D1]/15 p-3 flex items-start gap-2.5">
                  <Stethoscope className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-1" aria-hidden="true" />
                  <span>
                    Informasi di dalam aplikasi bersifat edukatif dan tidak menggantikan konsultasi
                    langsung dengan dokter atau apoteker.
                  </span>
                </li>
                <li className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/8 dark:border-[#8DA5D1]/15 p-3 flex items-start gap-2.5">
                  <ClipboardCheck className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-1" aria-hidden="true" />
                  <span>
                    Evaluasi pretest dan posttest penelitian dilakukan secara terpisah oleh tim
                    peneliti di luar situs web ini.
                  </span>
                </li>
              </ul>
            </div>

            <div className="space-y-4 pt-2">
              <label className="flex items-center gap-3.5 min-h-[52px] p-3.5 rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/20 cursor-pointer select-none hover:bg-[#E7E2DE]/45 dark:hover:bg-[#27354D] focus-within:ring-2 focus-within:ring-[#5C6B8A] transition-colors">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => {
                    setAgreed(e.target.checked);
                    if (error) setError(null);
                  }}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                    agreed
                      ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] border-[#2F3A55] dark:border-[#5C6B8A] text-white'
                      : 'bg-white dark:bg-[#161E2E] border-[#6E6F73]/50 dark:border-[#8DA5D1]/40'
                  }`}
                >
                  {agreed && <Check className="w-4 h-4 stroke-[3]" />}
                </span>
                <span className="text-[1rem] font-medium text-[#2F3A55] dark:text-[#EBF0F7]">
                  Saya setuju dengan ketentuan di atas
                </span>
              </label>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-[#2F3A55]/8 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm"
                >
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onExit}
                  className="sm:flex-1 min-h-[52px] px-6 rounded-2xl bg-[#E7E2DE] hover:bg-[#E7E2DE]/80 dark:bg-[#1E293D] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-base font-semibold transition-colors cursor-pointer"
                >
                  Keluar
                </button>
                <button
                  type="button"
                  onClick={handleContinue}
                  disabled={!agreed || loading}
                  className="sm:flex-1 min-h-[52px] px-6 rounded-2xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] disabled:opacity-45 disabled:cursor-not-allowed text-[#F5F6F3] dark:text-white text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{loading ? 'Menyimpan...' : 'Lanjutkan'}</span>
                  {!loading && <ArrowRight className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
