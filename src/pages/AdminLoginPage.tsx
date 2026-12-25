import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck, AlertCircle, Mail, KeyRound } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';

export interface AdminLoginInfo {
  email: string;
  name: string;
  roleTitle: string;
}

interface AdminLoginPageProps {
  onAdminLoginSuccess: (token: string, admin?: AdminLoginInfo) => void;
  onBackHome: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onAdminLoginSuccess,
  onBackHome,
}) => {
  const [mode, setMode] = useState<'email' | 'passcode'>('email');
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/admin/status', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => setNeedsSetup(Boolean(d.needsSetup)))
      .catch(() => setNeedsSetup(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'passcode' && needsSetup) {
      if (passcode.trim().length < 6) {
        setError('Kata sandi admin minimal harus 6 karakter.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setError('Konfirmasi kata sandi tidak cocok.');
        return;
      }
    } else if (mode === 'email' && (!email.trim() || !passcode.trim())) {
      setError('Masukkan email dan kata sandi admin.');
      return;
    } else if (!passcode.trim()) {
      setError('Masukkan kata sandi admin.');
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        mode === 'passcode' && needsSetup ? '/api/auth/admin/setup' : '/api/auth/admin/login';
      const bodyPayload =
        mode === 'email'
          ? { email: email.trim(), password: passcode.trim() }
          : { passcode: passcode.trim() };

      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'TENSI-CARE',
        },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needsSetup) setNeedsSetup(true);
        setError(data.error || 'Gagal masuk ke Portal Admin.');
        return;
      }
      onAdminLoginSuccess(data.token, data.admin);
    } catch {
      setError('Gagal menghubungi server. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6F3] dark:bg-[#0E1420] flex items-center justify-center px-4 py-10 transition-colors">
      <div className="w-full max-w-[480px] bg-white dark:bg-[#161E2E] rounded-3xl p-7 sm:p-10 shadow-[0_20px_50px_-15px_rgba(29,95,138,0.14)] dark:shadow-none border border-slate-200/90 dark:border-slate-800">
        <div className="flex flex-col items-center text-center mb-6">
          <BrandMark variant="auto" size="lg" layout="stacked" showTagline />
          <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F3A55] dark:text-[#8DA5D1]">
            <ShieldCheck className="w-4 h-4" />
            <span>Portal Admin · Apoteker / Peneliti</span>
          </div>
          <h1 className="text-[1.5rem] sm:text-[1.625rem] font-bold text-slate-900 dark:text-slate-100 mt-1.5">
            {mode === 'passcode' && needsSetup
              ? 'Atur Kata Sandi Admin'
              : 'Masuk Dasbor Admin'}
          </h1>
          <p className="text-[0.9375rem] text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
            Kelola data seluruh pasien, Edukasi hipertensi lengkap, data obat, video edukasi, laporan, dan Insight AI.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900/70 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('email');
              setError(null);
            }}
            className={`min-h-[40px] rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'email'
                ? 'bg-white dark:bg-[#17282F] text-[#2F3A55] dark:text-[#DCE6F7] shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Mail className="w-4 h-4" />
            Email Admin
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('passcode');
              setError(null);
            }}
            className={`min-h-[40px] rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'passcode'
                ? 'bg-white dark:bg-[#17282F] text-[#2F3A55] dark:text-[#DCE6F7] shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            Passcode Lama
          </button>
        </div>

        {needsSetup === null && mode === 'passcode' ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Memeriksa konfigurasi portal admin...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'email' && (
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Email Tim Pengembang / Admin
                </label>
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="nama@gmail.com"
                  autoComplete="username"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-base focus:outline-none focus:ring-2 focus:ring-[#5C6B8A]/40"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="admin-passcode"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                {mode === 'passcode' && needsSetup
                  ? 'Kata Sandi Admin Baru (min. 6 karakter)'
                  : 'Kata Sandi'}
              </label>
              <div className="relative">
                <input
                  id="admin-passcode"
                  type={showPassword ? 'text' : 'password'}
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full min-h-[48px] pl-4 pr-12 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-base focus:outline-none focus:ring-2 focus:ring-[#5C6B8A]/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 cursor-pointer"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'passcode' && needsSetup && (
              <div>
                <label
                  htmlFor="admin-passcode-confirm"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Konfirmasi Kata Sandi Admin
                </label>
                <input
                  id="admin-passcode-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPasscode}
                  onChange={(e) => {
                    setConfirmPasscode(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Ulangi kata sandi"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-base"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800 text-sm text-rose-900 dark:text-rose-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[50px] rounded-xl bg-[#2F3A55] hover:bg-[#232D44] disabled:opacity-55 text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>
                {loading ? 'Memproses...' : mode === 'passcode' && needsSetup ? 'Simpan & Masuk' : 'Masuk Dasbor Admin'}
              </span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>

            {mode === 'email' && (
              <div className="rounded-2xl bg-[#DCE6F7]/45 dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/20 p-4 space-y-2.5">
                <div>
                  <p className="text-xs font-bold text-[#2F3A55] dark:text-[#DCE6F7]">
                    Email Tim Pengembang Terdaftar
                  </p>
                  <p className="text-[0.6875rem] text-slate-600 dark:text-slate-400">
                    Pilih email Anda lalu masukkan kata sandi admin.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {[
                    { name: 'Syahrul Ramdhani', email: 'bulepotan47@gmail.com' },
                    { name: 'Andika Bella P.P.', email: 'andikka2005@gmail.com' },
                    { name: 'Nur Abdullah Kholiq', email: 'snowypalter@gmail.com' },
                    { name: 'Nur Abdullah Kholiq', email: 'nopaldhoclo@gmail.com' },
                  ].map((member) => (
                    <button
                      key={member.email}
                      type="button"
                      onClick={() => {
                        setEmail(member.email);
                        setError(null);
                        document.getElementById('admin-passcode')?.focus();
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl border text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        email.trim().toLowerCase() === member.email
                          ? 'bg-[#2F3A55] text-white border-[#2F3A55] dark:bg-[#8DA5D1] dark:text-[#0E1420] dark:border-[#8DA5D1]'
                          : 'bg-white dark:bg-[#161E2E] text-slate-800 dark:text-slate-200 border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 hover:border-[#2F3A55]'
                      }`}
                    >
                      <span className="font-semibold truncate">{member.name}</span>
                      <span
                        className={`text-[0.6875rem] truncate ${
                          email.trim().toLowerCase() === member.email
                            ? 'text-[#DCE6F7] dark:text-[#0E1420]/80'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {member.email}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 text-center">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 min-h-[42px] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Halaman Utama</span>
          </button>
        </div>
      </div>
    </div>
  );
};
