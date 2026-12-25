import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Moon, Save, Sun, User } from 'lucide-react';
import { portalFetch } from '../../utils/portalApi';
import type { AppTheme, FontScale } from '../PatientLayout';

interface AccountSettingsViewProps {
  token: string;
  roleLabel: string;
  initialName: string;
  initialEmail: string;
  theme: AppTheme;
  onChangeTheme: (t: AppTheme) => void;
  fontScale: FontScale;
  onChangeFontScale: (s: FontScale) => void;
  elderlyMode: boolean;
  onToggleElderlyMode: (next: boolean) => void;
  onProfileUpdated: (name: string, email: string) => void;
}

export const AccountSettingsView: React.FC<AccountSettingsViewProps> = ({
  token,
  roleLabel,
  initialName,
  initialEmail,
  theme,
  onChangeTheme,
  fontScale,
  onChangeFontScale,
  elderlyMode,
  onToggleElderlyMode,
  onProfileUpdated,
}) => {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<string | null>(null);
  const [pwdErr, setPwdErr] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    setProfileErr(null);
    try {
      await portalFetch('/api/auth/account/profile', token, {
        method: 'PATCH',
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      onProfileUpdated(name.trim(), email.trim());
      setProfileMsg('Informasi akun berhasil disimpan.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Gagal memperbarui akun.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    setPwdErr(null);
    if (newPassword.length < 6) {
      setPwdErr('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdErr('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    setSavingPwd(true);
    try {
      await portalFetch('/api/auth/account/password', token, {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdMsg('Kata sandi berhasil diperbarui.');
    } catch (err) {
      setPwdErr(err instanceof Error ? err.message : 'Gagal mengubah kata sandi.');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Profil Akun */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/90 dark:border-slate-800 p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100 dark:border-slate-800">
          <User className="w-5 h-5 text-[#3B4C6D] dark:text-[#8DA5D1]" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Profil Akun</h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">Peran aktif: <strong>{roleLabel}</strong></p>

        <div>
          <label className="block text-sm font-semibold mb-1">Nama Tampilan</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>

        {profileMsg && (
          <p className="text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            {profileMsg}
          </p>
        )}
        {profileErr && <p className="text-sm text-rose-600 dark:text-rose-400">{profileErr}</p>}

        <button
          type="submit"
          disabled={savingProfile}
          className="min-h-[44px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
        </button>
      </form>

      {/* Ubah Kata Sandi */}
      <form
        onSubmit={handleSavePassword}
        className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/90 dark:border-slate-800 p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100 dark:border-slate-800">
          <KeyRound className="w-5 h-5 text-[#3B4C6D] dark:text-[#8DA5D1]" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Ubah Kata Sandi</h2>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1">Kata Sandi Saat Ini</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Kosongkan jika belum pernah membuat sandi"
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Kata Sandi Baru</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Konfirmasi Kata Sandi Baru</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>

        {pwdMsg && (
          <p className="text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            {pwdMsg}
          </p>
        )}
        {pwdErr && <p className="text-sm text-rose-600 dark:text-rose-400">{pwdErr}</p>}

        <button
          type="submit"
          disabled={savingPwd}
          className="min-h-[44px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <KeyRound className="w-4 h-4" />
          {savingPwd ? 'Memproses...' : 'Perbarui Kata Sandi'}
        </button>
      </form>

      {/* Preferensi Kenyamanan Baca (Ramah Lansia) */}
      <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/90 dark:border-slate-800 p-6 space-y-5">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 pb-2 border-b border-slate-100 dark:border-slate-800">
          Kenyamanan Tampilan (Ramah Lansia)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <p className="text-sm font-semibold mb-2">Tema Layar</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                className={`flex-1 min-h-[42px] px-3 rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  theme === 'light'
                    ? 'bg-[#2F3A55] border-[#2F3A55] text-white'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                <Sun className="w-4 h-4" /> Terang
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                className={`flex-1 min-h-[42px] px-3 rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-[#2F3A55] border-[#2F3A55] text-white'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                <Moon className="w-4 h-4" /> Gelap
              </button>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold mb-2">Ukuran Teks</p>
            <div className="flex gap-2">
              {([
                ['normal', 'Normal'],
                ['large', 'Besar'],
                ['xlarge', 'Sangat Besar'],
              ] as [FontScale, string][]).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onChangeFontScale(val)}
                  className={`flex-1 min-h-[42px] px-2 rounded-xl border text-xs sm:text-sm font-medium cursor-pointer ${
                    fontScale === val
                      ? 'bg-[#2F3A55] border-[#2F3A55] text-white'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold mb-2">Mode Kontras Lansia</p>
            <button
              type="button"
              onClick={() => onToggleElderlyMode(!elderlyMode)}
              className={`w-full min-h-[42px] px-4 rounded-xl border text-sm font-semibold cursor-pointer ${
                elderlyMode
                  ? 'bg-[#2F3A55] border-[#2F3A55] text-white'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {elderlyMode ? 'Aktif (Teks & Tombol Lebih Besar)' : 'Aktifkan Mode Lansia'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
