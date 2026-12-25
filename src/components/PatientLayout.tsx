import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Home,
  BookOpen,
  Pill,
  MessageSquareHeart,
  User,
  LogOut,
  Shield,
  Lock,
  Type as TypeIcon,
  Mail,
  UserRound,
  BellRing,
  Sun,
  Moon,
  LogIn,
  UserCheck,
  Star,
  HelpCircle,
  Menu,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { TextZoomIcon } from './TextZoomIcon';
import { TENSICARE_SOCIALS } from '../data/homeCampaignPosters';
import { IosInstallModal, OfflineStatusBanner, PWAInstallMenuItem } from './PWAInstallBanner';

export type PatientRoute =
  | 'home'
  | 'login'
  | 'consent'
  | 'education'
  | 'medications'
  | 'tracker'
  | 'chat'
  | 'survey'
  | 'admin-login'
  | 'admin';

export type FontScale = 'normal' | 'large' | 'xlarge';
export type AppTheme = 'light' | 'dark';

interface PatientLayoutProps {
  activeRoute: PatientRoute;
  onNavigate: (route: PatientRoute) => void;
  respondent: { code: string; label: string; consented: boolean } | null;
  onLogoutRespondent: () => void;
  onOpenInfoModal: (topic: 'about' | 'help' | 'privacy') => void;
  fontScale: FontScale;
  onChangeFontScale: (scale: FontScale) => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  elderlyMode: boolean;
  onToggleElderlyMode: (next: boolean) => void;
  children: React.ReactNode;
}

export const PatientLayout: React.FC<PatientLayoutProps> = ({
  activeRoute,
  onNavigate,
  respondent,
  onLogoutRespondent,
  onOpenInfoModal,
  fontScale,
  onChangeFontScale,
  theme,
  onChangeTheme,
  elderlyMode,
  onToggleElderlyMode,
  children,
}) => {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [iosInstallOpen, setIosInstallOpen] = useState(false);
  const [bubbleMenuOpen, setBubbleMenuOpen] = useState(false);

  React.useEffect(() => {
    if (!bubbleMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBubbleMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bubbleMenuOpen]);

  const navItems: { id: PatientRoute; label: string; icon: React.ReactNode; protected?: boolean }[] = [
    { id: 'home', label: 'Beranda', icon: <Home className="w-4 h-4" /> },
    { id: 'education', label: 'Edukasi', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'medications', label: 'Obat', icon: <Pill className="w-4 h-4" /> },
    { id: 'tracker', label: 'Pantau', icon: <BellRing className="w-4 h-4" /> },
    {
      id: 'chat',
      label: 'Tanya AI',
      icon: <MessageSquareHeart className="w-4 h-4" />,
      protected: true,
    },
  ];

  const handleNavClick = (route: PatientRoute) => {
    setAccountMenuOpen(false);
    setBubbleMenuOpen(false);
    onNavigate(route);
  };

  const scaleOptions: { id: FontScale; label: string }[] = [
    { id: 'normal', label: 'Standar' },
    { id: 'large', label: 'Besar' },
    { id: 'xlarge', label: 'Ekstra' },
  ];

  const nextFontScale: Record<FontScale, FontScale> = {
    normal: 'large',
    large: 'xlarge',
    xlarge: 'normal',
  };
  const fontScaleTitle: Record<FontScale, string> = {
    normal: 'Perbesar ukuran tulisan (Standar)',
    large: 'Perbesar lagi ukuran tulisan (Besar)',
    xlarge: 'Kembalikan ukuran tulisan normal (Ekstra Besar)',
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-[#F5F6F3] dark:bg-[#0E1420] text-[#2F3A55] dark:text-[#EBF0F7] transition-colors">
      {/* Top Bar Contract: 3 zones (Brand - 5 Single-Line Nav Links - Accessibility, Theme & Account) */}
      <header className="sticky top-0 z-40 w-full bg-[#F5F6F3]/95 dark:bg-[#0E1420]/95 backdrop-blur-sm border-b border-[#2F3A55]/10 dark:border-white/10">
        <div className="max-w-[1200px] mx-auto px-[12px] sm:px-[24px] min-h-[64px] md:min-h-[72px] py-[6px] flex items-center justify-between gap-[8px] sm:gap-[16px] md:gap-[24px]">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="text-left focus-visible:outline-2 focus-visible:outline-offset-4 rounded-lg min-h-[40px] flex items-center cursor-pointer min-w-0 shrink"
            aria-label="Kembali ke Beranda TensiCare"
          >
            <BrandMark variant="auto" size="md" />
          </button>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav
            aria-label="Navigasi Utama Pasien"
            className="hidden md:flex items-center md:gap-[16px] lg:gap-[26px]"
          >
            {navItems.map((item) => {
              const isActive = activeRoute === item.id;
              const locked = item.protected && (!respondent || !respondent.consented);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative inline-flex items-center gap-[6px] py-[8px] min-h-[44px] text-[0.875rem] lg:text-[0.9375rem] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#2F3A55] dark:text-[#EBF0F7] font-semibold'
                      : 'text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-white'
                  }`}
                >
                  {isActive && <span aria-hidden="true">{item.icon}</span>}
                  <span>{item.label}</span>
                  {locked && (
                    <Lock
                      className="w-[14px] h-[14px] text-[#5C6B8A] dark:text-[#8DA5D1]"
                      aria-label="Perlu masuk"
                    />
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-[#2F3A55] dark:bg-[#8DA5D1]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Quick Text Size + Help + Theme Toggle + Account Menu */}
          <div className="flex items-center gap-[6px] sm:gap-[8px] shrink-0 relative">
            <button
              type="button"
              onClick={() => onChangeFontScale(nextFontScale[fontScale])}
              aria-label={fontScaleTitle[fontScale]}
              title={fontScaleTitle[fontScale]}
              data-testid="global-font-scale-btn"
              className={`inline-flex items-center justify-center w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full transition-colors cursor-pointer shrink-0 border ${
                fontScale === 'normal'
                  ? 'bg-[#E7E2DE]/75 dark:bg-[#1E293D] border-transparent text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE] dark:hover:bg-[#27364F]'
                  : 'bg-[#2F3A55] dark:bg-[#8DA5D1] border-[#2F3A55] dark:border-[#8DA5D1] text-white dark:text-[#0E1420]'
              }`}
            >
              <TextZoomIcon scale={fontScale} className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setAccountMenuOpen(false);
                setIosInstallOpen(true);
              }}
              aria-label="Panduan Pasang HP & Bantuan Lansia"
              title="Pasang ke Layar HP & Bantuan Lansia"
              className="hidden sm:inline-flex items-center justify-center w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-[#E7E2DE]/75 dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27364F] text-[#2F3A55] dark:text-[#EBF0F7] transition-colors cursor-pointer shrink-0"
            >
              <HelpCircle className="w-[16px] h-[16px] text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Aktifkan Tema Terang' : 'Aktifkan Tema Gelap'}
              title={theme === 'dark' ? 'Tema Terang' : 'Tema Gelap'}
              className="inline-flex items-center justify-center w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-[#E7E2DE]/75 dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27364F] text-[#2F3A55] dark:text-[#EBF0F7] transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-[16px] h-[16px] text-[#DCE6F7]" aria-hidden="true" />
              ) : (
                <Moon className="w-[16px] h-[16px] text-[#2F3A55]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setAccountMenuOpen((prev) => !prev)}
              className={`inline-flex items-center gap-[6px] sm:gap-[8px] px-[12px] sm:px-[14px] min-h-[38px] sm:min-h-[42px] py-1.5 rounded-full text-[0.78125rem] sm:text-[0.875rem] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                respondent
                  ? 'bg-[#E7E2DE]/75 dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27364F] text-[#2F3A55] dark:text-[#EBF0F7]'
                  : 'bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BAE0] text-white dark:text-[#0E1420]'
              }`}
              aria-expanded={accountMenuOpen}
              aria-label={respondent ? 'Menu Akun, Tema & Ukuran Teks' : 'Masuk Peserta, Tema & Ukuran Teks'}
            >
              {respondent ? (
                <UserCheck className="w-[16px] h-[16px] shrink-0" aria-hidden="true" />
              ) : (
                <LogIn className="w-[16px] h-[16px] shrink-0" aria-hidden="true" />
              )}
              {respondent ? (
                <span className="tabular-nums max-w-[78px] sm:max-w-none truncate">
                  {respondent.code}
                </span>
              ) : (
                <span>
                  <span className="sm:hidden">Masuk</span>
                  <span className="hidden sm:inline">Masuk Peserta</span>
                </span>
              )}
            </button>

            {accountMenuOpen && (
              <>
                <div
                  aria-hidden="true"
                  onClick={() => setAccountMenuOpen(false)}
                  className="fixed inset-0 z-40"
                />
                <div
                  role="menu"
                  className="fixed inset-x-3 top-[68px] sm:inset-x-auto sm:absolute sm:right-0 sm:top-[calc(100%+8px)] sm:w-72 max-h-[calc(100vh-88px)] overflow-y-auto rounded-2xl bg-white dark:bg-[#161E2E] shadow-[0_12px_32px_rgba(47,58,85,0.16)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.5)] border border-[#2F3A55]/10 dark:border-white/12 p-2.5 z-50 space-y-1.5"
                >
                {respondent ? (
                  <div className="px-3 py-2.5 border-b border-[#2F3A55]/10 dark:border-white/10">
                    <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                      Kode Responden Aktif
                    </p>
                    <p className="text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                      {respondent.code}
                    </p>
                    <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] mt-0.5">
                      {respondent.consented
                        ? 'Persetujuan penelitian aktif'
                        : 'Menunggu persetujuan penelitian'}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleNavClick('login')}
                    className="w-full text-left px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center gap-2.5 cursor-pointer"
                  >
                    <User className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" />
                    Masuk dengan Kode Responden
                  </button>
                )}

                {respondent && respondent.consented && (
                  <button
                    type="button"
                    onClick={() => handleNavClick('survey')}
                    className="w-full text-left px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Star className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" />
                    Survei Kepuasan Pasien
                  </button>
                )}

                {respondent && !respondent.consented && (
                  <button
                    type="button"
                    onClick={() => handleNavClick('consent')}
                    className="w-full text-left px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Shield className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" />
                    Lanjutkan Persetujuan
                  </button>
                )}

                <PWAInstallMenuItem
                  onCloseMenu={() => setAccountMenuOpen(false)}
                  onOpenIosGuide={() => setIosInstallOpen(true)}
                />

                {/* Dual Theme Control (Terang & Gelap) */}
                <div className="px-3 py-2 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-white/10 space-y-1.5">
                  <p className="text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-1.5">
                    {theme === 'dark' ? (
                      <Moon className="w-3.5 h-3.5 text-[#8DA5D1]" />
                    ) : (
                      <Sun className="w-3.5 h-3.5 text-[#5C6B8A]" />
                    )}
                    Tema Tampilan
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => onChangeTheme('light')}
                      aria-pressed={theme === 'light'}
                      className={`min-h-[36px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        theme === 'light'
                          ? 'bg-[#2F3A55] text-white'
                          : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/70 dark:hover:bg-[#25334C]'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Terang</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeTheme('dark')}
                      aria-pressed={theme === 'dark'}
                      className={`min-h-[36px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        theme === 'dark'
                          ? 'bg-[#8DA5D1] text-[#0E1420]'
                          : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/70 dark:hover:bg-[#25334C]'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Gelap</span>
                    </button>
                  </div>
                </div>

                {/* Elderly Simplified Mode Switch */}
                <div className="px-3 py-2 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                      Mode Ringkas Lansia
                    </p>
                    <p className="text-[0.65625rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-tight">
                      Tampilan sederhana &amp; suara bantu
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={elderlyMode}
                    onClick={() => onToggleElderlyMode(!elderlyMode)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                      elderlyMode
                        ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                        : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] border border-[#2F3A55]/15'
                    }`}
                  >
                    {elderlyMode ? 'Aktif' : 'Mati'}
                  </button>
                </div>

                {/* Elderly Accessibility Font Scale Control */}
                <div className="px-3 py-2 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-white/10 space-y-1.5">
                  <p className="text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-1.5">
                    <TypeIcon className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1]" />
                    Ukuran Teks Layar
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {scaleOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeFontScale(opt.id)}
                        aria-pressed={fontScale === opt.id}
                        className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          fontScale === opt.id
                            ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                            : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/70 dark:hover:bg-[#25334C]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {respondent && (
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onLogoutRespondent();
                    }}
                    className="w-full text-left px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/70 dark:hover:bg-[#1E293D] flex items-center gap-2.5 border-t border-[#2F3A55]/10 dark:border-white/10 pt-2.5 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Keluar Sesi Pasien
                  </button>
                )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <OfflineStatusBanner />

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Desktop & Mobile Editorial Footer */}
      <footer className="bg-[#2F3A55] dark:bg-[#090D16] text-[#F5F6F3] pb-6 md:pb-0 border-t border-white/10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            {/* Brand, App Summary & Social Channels */}
            <div className="md:col-span-5 space-y-3.5">
              <BrandMark variant="light" size="md" showTagline />
              <p className="text-sm text-[#E7E2DE]/90 leading-relaxed max-w-md">
                Platform edukasi kesehatan yang berfokus pada pemahaman hipertensi, penggunaan obat
                antihipertensi secara bijak, dan pemantauan harian berbasis pedoman resmi.
              </p>

              {/* Instagram & Email Official Contacts */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={TENSICARE_SOCIALS.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Instagram TensiCare ${TENSICARE_SOCIALS.instagramLabel}`}
                  className="inline-flex items-center gap-2 px-3.5 min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-[#F5F6F3] text-xs font-medium transition-colors"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-4 h-4 shrink-0"
                    aria-hidden="true"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                  <span>{TENSICARE_SOCIALS.instagramLabel}</span>
                </a>

                <a
                  href={`mailto:${TENSICARE_SOCIALS.email}`}
                  aria-label={`Email TensiCare ${TENSICARE_SOCIALS.email}`}
                  className="inline-flex items-center gap-2 px-3.5 min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-[#F5F6F3] text-xs font-medium transition-colors"
                >
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{TENSICARE_SOCIALS.email}</span>
                </a>
              </div>
            </div>

            {/* Primary Feature Navigation */}
            <div className="md:col-span-3 space-y-2.5">
              <h2 className="text-xs font-bold tracking-wider text-[#E7E2DE]/75 uppercase">
                Navigasi Utama
              </h2>
              <ul className="space-y-1 text-sm text-[#E7E2DE]">
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('home')}
                    className="hover:text-white underline-offset-4 hover:underline min-h-[38px] cursor-pointer"
                  >
                    Beranda
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('education')}
                    className="hover:text-white underline-offset-4 hover:underline min-h-[38px] cursor-pointer"
                  >
                    Halaman Edukasi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('medications')}
                    className="hover:text-white underline-offset-4 hover:underline min-h-[38px] cursor-pointer"
                  >
                    Katalog Obat Antihipertensi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('tracker')}
                    className="hover:text-white underline-offset-4 hover:underline min-h-[38px] cursor-pointer"
                  >
                    Pantau Tensi &amp; Alarm Obat
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('chat')}
                    className="hover:text-white underline-offset-4 hover:underline min-h-[38px] cursor-pointer"
                  >
                    Tanya AI Edukasi
                  </button>
                </li>
              </ul>
            </div>

            {/* Developer Team & Institutional Links */}
            <div className="md:col-span-4 space-y-2.5">
              <h2 className="text-xs font-bold tracking-wider text-[#E7E2DE]/75 uppercase">
                Tim Pengembang TensiCare
              </h2>
              <ul className="space-y-2 text-xs text-[#E7E2DE]/90">
                <li className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="w-6 h-6 rounded-full bg-white/12 flex items-center justify-center shrink-0"
                  >
                    <UserRound className="w-3.5 h-3.5" />
                  </span>
                  <span>Andika Bella Pratama Putra</span>
                </li>
                <li className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="w-6 h-6 rounded-full bg-white/12 flex items-center justify-center shrink-0"
                  >
                    <UserRound className="w-3.5 h-3.5" />
                  </span>
                  <span>Nur Abdullah Kholiq</span>
                </li>
                <li className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="w-6 h-6 rounded-full bg-white/12 flex items-center justify-center shrink-0"
                  >
                    <UserRound className="w-3.5 h-3.5" />
                  </span>
                  <span>Syahrul Ramdhani</span>
                </li>
              </ul>

              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#E7E2DE]">
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('about')}
                  className="hover:text-white underline-offset-4 hover:underline min-h-[36px] cursor-pointer"
                >
                  Tentang Kami
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('help')}
                  className="hover:text-white underline-offset-4 hover:underline min-h-[36px] cursor-pointer"
                >
                  Bantuan
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('privacy')}
                  className="hover:text-white underline-offset-4 hover:underline min-h-[36px] cursor-pointer"
                >
                  Kebijakan Privasi
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('admin-login')}
                  className="hover:text-white underline-offset-4 hover:underline min-h-[36px] cursor-pointer"
                >
                  Portal Admin
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-white/12 pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#E7E2DE]/80">
            <p className="leading-relaxed">
              Penyangkalan Medis: Informasi edukasi di TensiCare bertujuan membantu pemahaman pasien
              dan bukan pengganti pemeriksaan, diagnosis, maupun konsultasi langsung dengan dokter
              atau apoteker.
            </p>
            <p className="sm:whitespace-nowrap shrink-0 text-[#E7E2DE]/70 leading-relaxed">
              TensiCare · Pahami · Kendalikan · Hidup Lebih Sehat
            </p>
          </div>
        </div>
      </footer>

      {/* Left Floating Curved Liquid Wave Navigation (matches reference rail aesthetic) */}
      <AnimatePresence>
        {bubbleMenuOpen && (
          <motion.div
            key="bubble-backdrop"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setBubbleMenuOpen(false)}
            className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>

      <nav
        aria-label="Menu Navigasi Bubble Kiri"
        className="fixed left-3 sm:left-5 bottom-4 sm:bottom-5 z-50 flex flex-col items-start gap-3"
      >
        <AnimatePresence>
          {bubbleMenuOpen && (
            <motion.div
              key="bubble-wave-rail"
              initial={{ opacity: 0, x: -24, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -20, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="relative flex flex-col items-start py-4 px-2.5 rounded-[34px] bg-gradient-to-b from-[#5C6B8A] via-[#3B4C6D] to-[#192236] border border-[#DCE6F7]/20 shadow-[0_20px_48px_-12px_rgba(25,34,54,0.58)] origin-bottom-left"
            >
              <div className="flex flex-col gap-3">
                {navItems.map((item, idx) => {
                  const isActive = activeRoute === item.id;
                  const locked = item.protected && (!respondent || !respondent.consented);
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: isActive ? 14 : 0 }}
                      transition={{
                        delay: idx * 0.045,
                        type: 'spring',
                        stiffness: 420,
                        damping: 26,
                      }}
                      whileHover={{ x: isActive ? 18 : 6, scale: 1.04 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => handleNavClick(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className="group relative flex items-center gap-2.5 cursor-pointer text-left"
                    >
                      {/* Crisp White Circular Icon Button */}
                      <span
                        className={`relative w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all ${
                          isActive
                            ? 'bg-white text-[#2F3A55] scale-110 shadow-[0_10px_24px_-4px_rgba(25,34,54,0.55)] ring-[4px] ring-[#8DA5D1]/70'
                            : 'bg-white/95 text-[#2F3A55] group-hover:text-[#192236] shadow-md'
                        }`}
                      >
                        {item.icon}
                        {locked && (
                          <Lock
                            className="w-2.5 h-2.5 absolute -top-0.5 -right-0.5 text-[#5C6B8A]"
                            aria-hidden="true"
                          />
                        )}
                      </span>

                      {/* Floating Pill Label beside Circle */}
                      <span
                        className={`px-3 py-1.5 rounded-full text-[0.8125rem] max-w-[calc(100vw-6.5rem)] truncate sm:max-w-none whitespace-nowrap shadow-md transition-colors ${
                          isActive
                            ? 'bg-white text-[#2F3A55] font-bold border border-[#DCE6F7]'
                            : 'bg-[#192236]/94 text-[#F5F6F3] font-semibold border border-[#DCE6F7]/25'
                        }`}
                      >
                        {item.label}
                        {locked && (
                          <span className="ml-1.5 text-[0.65625rem] opacity-75 font-medium">
                            (Masuk)
                          </span>
                        )}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 450, damping: 24 }}
          onClick={() => setBubbleMenuOpen((prev) => !prev)}
          aria-expanded={bubbleMenuOpen}
          aria-label={bubbleMenuOpen ? 'Tutup menu bubble navigasi' : 'Buka menu bubble navigasi'}
          title={bubbleMenuOpen ? 'Tutup menu' : 'Menu Navigasi'}
          className={`relative w-14 h-14 rounded-full flex flex-col items-center justify-center gap-0.5 text-white shadow-[0_14px_34px_-6px_rgba(25,34,54,0.62)] ring-4 ring-white/90 dark:ring-[#0E1420]/90 cursor-pointer transition-colors ${
            bubbleMenuOpen
              ? 'bg-[#192236] dark:bg-[#2F3A55] hover:bg-[#232D44]'
              : 'bg-gradient-to-b from-[#5C6B8A] via-[#3B4C6D] to-[#192236]'
          }`}
        >
          <motion.span
            key={bubbleMenuOpen ? 'icon-close' : 'icon-menu'}
            initial={false}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="flex flex-col items-center justify-center gap-0.5"
          >
            {bubbleMenuOpen ? (
              <X className="w-6 h-6" aria-hidden="true" />
            ) : (
              <>
                <Menu className="w-5 h-5" aria-hidden="true" />
                <span className="text-[0.59375rem] font-bold leading-none tracking-wide">Menu</span>
              </>
            )}
          </motion.span>
        </motion.button>
      </nav>

      <IosInstallModal
        open={iosInstallOpen}
        onClose={() => setIosInstallOpen(false)}
        fontScale={fontScale}
        onChangeFontScale={onChangeFontScale}
        elderlyMode={elderlyMode}
        onToggleElderlyMode={onToggleElderlyMode}
      />
    </div>
  );
};
