import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  QrCode,
  AlertCircle,
  MessageCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { QrScannerModal } from '../components/QrScannerModal';
import type { ResearchSettings } from '../types';
import { buildSafeWhatsappUrl } from '../utils/whatsappHelper';

interface LoginPageProps {
  onLoginSuccess: (
    token: string,
    respondent: {
      id?: string;
      code: string;
      label: string;
      fullName?: string;
      email?: string;
      researchGroup?: string;
      consented: boolean;
      consentedAt: string | null;
      completedModules?: string[];
    }
  ) => void;
  onGoAdminLogin: () => void;
  onExploreGuest?: () => void;
  initialCode?: string;
  researchSettings?: ResearchSettings | null;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  onGoAdminLogin,
  onExploreGuest,
  initialCode = '',
  researchSettings,
}) => {
  const [mode, setMode] = useState<'email' | 'code'>(initialCode ? 'code' : 'email');

  // Email + Password state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Legacy code/QR state
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [scannerOpen, setScannerOpen] = useState(false);
  const [qrBanner, setQrBanner] = useState<string | null>(
    initialCode ? `Kode ${initialCode.toUpperCase()} terisi otomatis dari tautan / QR peserta.` : null
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialCode) {
      const normalized = initialCode.trim().toUpperCase();
      setMode('code');
      setCode(normalized);
      setQrBanner(`Kode ${normalized} terisi otomatis dari tautan / QR peserta.`);
      setError(null);
    }
  }, [initialCode]);

  const performCodeLogin = useCallback(
    async (rawCode: string) => {
      const trimmed = rawCode.trim().toUpperCase();
      if (!trimmed) {
        setError('Masukkan kode responden Anda terlebih dahulu sesuai kartu peserta penelitian.');
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/auth/respondent/login', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'TENSI-CARE',
          },
          body: JSON.stringify({ code: trimmed }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Gagal masuk. Periksa kembali kode responden Anda.');
          return;
        }
        onLoginSuccess(data.token, data.respondent);
      } catch {
        setError('Tidak dapat terhubung ke server. Silakan coba beberapa saat lagi.');
      } finally {
        setLoading(false);
      }
    },
    [onLoginSuccess]
  );

  const performEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Masukkan email (atau kode pasien) dan kata sandi Anda.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/patient/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'TENSI-CARE',
        },
        body: JSON.stringify({
          identifier: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Email atau kata sandi tidak sesuai.');
        return;
      }
      onLoginSuccess(data.token, data.respondent);
    } catch {
      setError('Tidak dapat terhubung ke server. Silakan coba beberapa saat lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleQrDetected = (detectedCode: string) => {
    const clean = detectedCode.trim().toUpperCase();
    setScannerOpen(false);
    setMode('code');
    setCode(clean);
    setQrBanner(`QR berhasil terbaca untuk kode ${clean}. Sedang memproses masuk...`);
    void performCodeLogin(clean);
  };

  const whatsappUrl = buildSafeWhatsappUrl(
    researchSettings?.contactWhatsapp,
    'Halo Tim Peneliti TensiCare, saya peserta penelitian membutuhkan bantuan untuk masuk ke aplikasi.'
  );

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-8 sm:py-10 bg-[#F5F6F3] dark:bg-[#0E1420] transition-colors">
      <div className="w-full max-w-[500px] bg-white dark:bg-[#161E2E] rounded-3xl p-6 sm:p-9 shadow-[0_20px_50px_-15px_rgba(15,118,110,0.14)] dark:shadow-none border border-slate-200/90 dark:border-slate-800">
        <div className="flex flex-col items-center text-center mb-6">
          <BrandMark variant="auto" size="lg" layout="stacked" showTagline />
          <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F3A55] dark:text-[#8DA5D1]">
            <ShieldCheck className="w-4 h-4" />
            Portal Pasien Hipertensi
          </p>
          <h1 className="text-[1.5rem] sm:text-[1.6875rem] font-bold text-slate-900 dark:text-slate-100 mt-1.5">
            Masuk Akun Pasien
          </h1>
          <p className="text-[0.9375rem] text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
            Pantau kepatuhan minum obat, pengetahuan hipertensi, materi edukasi, dan konsultasi apoteker.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900/70 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('email');
              setError(null);
            }}
            className={`min-h-[40px] rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              mode === 'email'
                ? 'bg-white dark:bg-[#17282F] text-[#2F3A55] dark:text-[#DCE6F7] shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Mail className="w-4 h-4" />
            Email &amp; Sandi
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('code');
              setError(null);
            }}
            className={`min-h-[40px] rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              mode === 'code'
                ? 'bg-white dark:bg-[#17282F] text-[#2F3A55] dark:text-[#DCE6F7] shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <QrCode className="w-4 h-4" />
            Kode / QR Kartu
          </button>
        </div>

        {mode === 'email' ? (
          <form onSubmit={performEmailLogin} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="patient-email"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Email atau Kode Pasien
              </label>
              <input
                id="patient-email"
                type="text"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Contoh: budi@pasien.id atau R-003"
                autoComplete="username"
                className="w-full min-h-[48px] px-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-[0.96875rem] focus:outline-none focus:ring-2 focus:ring-[#5C6B8A]/40"
              />
            </div>

            <div>
              <label
                htmlFor="patient-password"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="patient-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full min-h-[48px] pl-4 pr-12 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-[0.96875rem] focus:outline-none focus:ring-2 focus:ring-[#5C6B8A]/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-sm"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[50px] rounded-xl bg-[#2F3A55] hover:bg-[#232D44] disabled:opacity-60 text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{loading ? 'Memeriksa Akun...' : 'Masuk Portal Pasien'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>

            {/* Akun Demo Pasien */}
            <div className="rounded-2xl bg-[#DCE6F7]/45 dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/20 p-4 space-y-2.5">
              <p className="text-xs font-bold text-[#2F3A55] dark:text-[#DCE6F7]">
                Akun Uji Pasien
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('budi@pasien.id');
                    setPassword('Pasien123');
                    setError(null);
                  }}
                  className="text-left p-2.5 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 hover:border-[#2F3A55] text-xs transition-colors cursor-pointer"
                >
                  <p className="font-bold text-slate-900 dark:text-slate-100">Pasien 1 (R-003)</p>
                  <p className="text-slate-600 dark:text-slate-400">budi@pasien.id</p>
                  <p className="text-[#3B4C6D] dark:text-[#8DA5D1] mt-0.5">Sandi: Pasien123</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('siti@pasien.id');
                    setPassword('Pasien123');
                    setError(null);
                  }}
                  className="text-left p-2.5 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 hover:border-[#2F3A55] text-xs transition-colors cursor-pointer"
                >
                  <p className="font-bold text-slate-900 dark:text-slate-100">Pasien 2 (R-004)</p>
                  <p className="text-slate-600 dark:text-slate-400">siti@pasien.id</p>
                  <p className="text-[#3B4C6D] dark:text-[#8DA5D1] mt-0.5">Sandi: Pasien123</p>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void performCodeLogin(code);
            }}
            className="space-y-4"
            noValidate
          >
            {qrBanner && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#DCE6F7]/45 dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-xs sm:text-sm text-[#2F3A55] dark:text-[#EBF0F7]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{qrBanner}</span>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="respondent-code"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  Kode Peserta / Responden
                </label>
                <button
                  type="button"
                  onClick={() => setScannerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#DCE6F7]/45 hover:bg-[#DCE6F7]/75 dark:bg-slate-800 text-[#2F3A55] dark:text-[#DCE6F7] text-xs font-bold cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Pindai QR
                </button>
              </div>
              <input
                id="respondent-code"
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  if (error) setError(null);
                }}
                placeholder="Contoh: R-003"
                autoComplete="off"
                autoCapitalize="characters"
                className="w-full min-h-[50px] px-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-lg font-bold tracking-wider text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5C6B8A]/40"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-sm"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[50px] rounded-xl bg-[#2F3A55] hover:bg-[#232D44] disabled:opacity-60 text-white text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{loading ? 'Memeriksa Kode...' : 'Masuk dengan Kode'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        )}

        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 w-full min-h-[42px] px-4 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4 text-[#3B4C6D] dark:text-[#8DA5D1]" />
            Butuh Bantuan? Hubungi Peneliti
          </a>
        )}

        {onExploreGuest && (
          <button
            type="button"
            onClick={onExploreGuest}
            className="mt-3 w-full min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold cursor-pointer"
          >
            Jelajahi Edukasi &amp; Katalog Obat Tanpa Masuk
          </button>
        )}

        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 text-center">
          <button
            type="button"
            onClick={onGoAdminLogin}
            className="text-sm font-semibold text-[#2F3A55] dark:text-[#8DA5D1] hover:underline underline-offset-4 min-h-[40px] cursor-pointer"
          >
            Masuk sebagai Admin / Tim Pengembang
          </button>
        </div>
      </div>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetectedCode={handleQrDetected}
      />
    </div>
  );
};
