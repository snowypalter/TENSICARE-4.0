import React, { Suspense, useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  ArrowRight,
  BellRing,
  BookOpen,
  Pill,
  Bot,
  Sun,
  Quote,
  Play,
  HeartPulse,
  ShieldCheck,
  Utensils,
  Footprints,
  BookOpenCheck,
  Layers,
  Image as ImageIcon,
  Newspaper,
  Salad,
  Clock,
  QrCode,
  Volume2,
  Square,
  Eye,
  Lock,
} from 'lucide-react';
import {
  isSpeechSupported,
  stopSpeech,
  subscribeSpeechStatus,
  toggleIndonesianSpeech,
} from '../utils/speechReader';
import { HealthPosterSection } from '../components/HealthPosterSection';
import { HealthArticlesSection } from '../components/HealthArticlesSection';
import { PWAInstallCard } from '../components/PWAInstallBanner';
import {
  IntroVideoCard,
  IntroVideoModal,
  type IntroVideoId,
} from '../components/IntroVideoShowcase';
const TensiCareLogo3D = React.lazy(() =>
  import('../components/TensiCareLogo3D').then((m) => ({ default: m.TensiCareLogo3D }))
);
import {
  ArterialPulseAccent,
  BloodstreamDivider,
  ClosingBloodstreamWave,
  HeroBloodstreamBackdrop,
} from '../components/VascularMotionArt';
import {
  CAMPAIGN_POSTERS,
  FALLBACK_ARTICLES,
  FALLBACK_DAILY_TIPS,
} from '../data/homeCampaignPosters';
import hero3dPatientsAliveImg from '../assets/images/hero_3d_patients_alive_1797824514151.jpg';
import hero3dBpCheckHomeImg from '../assets/images/hero_3d_bp_check_home_1797824516910.jpg';
import hero3dMorningWalkImg from '../assets/images/hero_3d_morning_walk_1797824516864.jpg';
import hero3dArterialBgImg from '../assets/images/hero_3d_arterial_pulse_bg_1797824517802.jpg';
import patientElderlyYoungImg from '../assets/images/patient_elderly_male_young_female_1796460488468.jpg';
import educationBloodVesselImg from '../assets/images/education_blood_vessel_1796460488260.jpg';
import tabletCatalogBannerImg from '../assets/images/tablet_catalog_banner_1796707913837.jpg';
import bpMonitorEditorialImg from '../assets/images/bp_monitor_editorial_1796460486871.jpg';
import type { PatientRoute } from '../components/PatientLayout';
import type { DailyHealthTip, HealthArticle } from '../types';

interface HomePageProps {
  onNavigate: (route: PatientRoute) => void;
  onOpenAbout: () => void;
  respondent: { code: string; consented: boolean } | null;
  elderlyMode?: boolean;
  onToggleElderlyMode?: (next: boolean) => void;
}

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

function getTipVisualIcon(tip: Pick<DailyHealthTip, 'category' | 'title'>): React.ReactNode {
  const combined = `${tip.category} ${tip.title}`.toLowerCase();
  if (combined.includes('buah') || combined.includes('sayur') || combined.includes('pisang')) {
    return <Salad className="w-4 h-4 shrink-0" aria-hidden="true" />;
  }
  if (combined.includes('garam') || combined.includes('makan') || combined.includes('gizi')) {
    return <Utensils className="w-4 h-4 shrink-0" aria-hidden="true" />;
  }
  if (combined.includes('aktivitas') || combined.includes('gerak') || combined.includes('fisik')) {
    return <Footprints className="w-4 h-4 shrink-0" aria-hidden="true" />;
  }
  if (combined.includes('obat') || combined.includes('terapi')) {
    return <Pill className="w-4 h-4 shrink-0" aria-hidden="true" />;
  }
  return <HeartPulse className="w-4 h-4 shrink-0" aria-hidden="true" />;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  onOpenAbout,
  respondent,
  elderlyMode = false,
  onToggleElderlyMode,
}) => {
  const [articles, setArticles] = useState<HealthArticle[]>(FALLBACK_ARTICLES);
  const [dailyTips, setDailyTips] = useState<DailyHealthTip[]>(FALLBACK_DAILY_TIPS);
  const [expandedTipId, setExpandedTipId] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState<Record<string, boolean>>({});
  const [heroBgFailed, setHeroBgFailed] = useState(false);
  const [heroSceneId, setHeroSceneId] = useState<'diverse' | 'check' | 'active'>('diverse');
  const [pillarImgFailed, setPillarImgFailed] = useState<Record<string, boolean>>({});
  const [introModalOpen, setIntroModalOpen] = useState(false);
  const [selectedVideoId, setSelectedVideoId] = useState<IntroVideoId>('overview');
  const [mediaTab, setMediaTab] = useState<'poster' | 'artikel'>('poster');
  const [showFullElderlyHome, setShowFullElderlyHome] = useState(false);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const [mountLogo3D, setMountLogo3D] = useState(false);
  const speechSupported = isSpeechSupported();

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => setMountLogo3D(true), { timeout: 2200 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setMountLogo3D(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const unsub = subscribeSpeechStatus(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeech();
    };
  }, []);

  const homeGuidanceSpeechText =
    'Selamat datang di TensiCare, platform edukasi hipertensi. Anda dapat memilih empat langkah utama: pertama Edukasi modul hipertensi, kedua Kenali obat dan panduan jika lupa minum obat, ketiga Catat tensi harian serta jadwal minum obat pagi siang malam, dan keempat Tanya AI untuk konsultasi edukasi.';

  const openVideoModal = (id: IntroVideoId) => {
    setSelectedVideoId(id);
    setIntroModalOpen(true);
  };

  useEffect(() => {
    let cancelled = false;
    fetch('/api/public/home')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.articles) && data.articles.length > 0) {
          setArticles(data.articles);
        }
        if (Array.isArray(data.dailyTips) && data.dailyTips.length > 0) {
          setDailyTips(data.dailyTips);
        }
      })
      .catch(() => {
        // Resilient fallback to bundled starter articles and tips
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const heroScenes = [
    {
      id: 'diverse' as const,
      label: 'Semua Usia',
      caption: 'Keluarga Indonesia lintas usia saling mendukung hidup sehat',
      imageUrl: hero3dPatientsAliveImg,
      imageAlt:
        'Ilustrasi empat warga Indonesia lintas usia di teras rumah modern memegang tensimeter digital dan air minum sambil tersenyum ceria',
    },
    {
      id: 'check' as const,
      label: 'Cek Tensi',
      caption: 'Pemantauan tekanan darah mandiri di rumah bersama keluarga',
      imageUrl: hero3dBpCheckHomeImg,
      imageAlt:
        'Ilustrasi seorang ayah lansia memeriksa tekanan darah di rumah didampingi putrinya yang mencatat di buku kesehatan',
    },
    {
      id: 'active' as const,
      label: 'Hidup Aktif',
      caption: 'Kebiasaan jalan pagi rutin untuk menjaga aliran darah tetap sehat',
      imageUrl: hero3dMorningWalkImg,
      imageAlt:
        'Ilustrasi tiga warga Indonesia lintas usia berjalan santai di taman pagi yang cerah dengan penuh semangat',
    },
  ];

  const activeHeroScene = heroScenes.find((s) => s.id === heroSceneId) ?? heroScenes[0];
  const chatLocked = !respondent || !respondent.consented;

  const primaryShortcuts = [
    {
      index: '01',
      title: 'Edukasi Hipertensi',
      meta: '6 modul · Audio tersedia',
      description: 'Pahami penyebab, tanda bahaya, cara ukur tensi, dan pola hidup sehat.',
      actionLabel: 'Buka Modul',
      icon: <BookOpen className="w-5 h-5" aria-hidden="true" />,
      locked: false,
      onClick: () => onNavigate('education'),
    },
    {
      index: '02',
      title: 'Katalog Obat',
      meta: '9 monografi · Cara kerja obat',
      description: 'Kenali golongan obat, cara kerja, efek samping, dan aturan lupa dosis.',
      actionLabel: 'Lihat Obat',
      icon: <Pill className="w-5 h-5" aria-hidden="true" />,
      locked: false,
      onClick: () => onNavigate('medications'),
    },
    {
      index: '03',
      title: 'Tanya AI',
      meta: chatLocked ? 'Asisten edukasi · Perlu masuk' : 'Asisten edukasi · Terpandu',
      description: 'Tanyakan informasi obat dan hipertensi berdasarkan pedoman klinis resmi.',
      actionLabel: chatLocked ? 'Masuk & Tanya' : 'Mulai Tanya',
      icon: <Bot className="w-5 h-5" aria-hidden="true" />,
      locked: chatLocked,
      onClick: () => onNavigate('chat'),
    },
  ];

  const pillars = [
    {
      index: '01',
      title: 'Edukasi',
      subtitle: 'Modul Hipertensi',
      description: 'Materi terstruktur mengenai tekanan darah & pengendalian risiko.',
      imageUrl: educationBloodVesselImg,
      imageAlt: 'Ilustrasi pembuluh darah dan aliran sehat pada modul hipertensi',
      icon: <BookOpen className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
      fallbackIcon: <BookOpen className="w-7 h-7 text-white" aria-hidden="true" />,
      onClick: () => onNavigate('education'),
    },
    {
      index: '02',
      title: 'Kenali Obat',
      subtitle: 'Panduan Obat',
      description: 'Golongan obat, cara kerja obat, serta aturan minum aman.',
      imageUrl: tabletCatalogBannerImg,
      imageAlt: 'Ilustrasi sediaan tablet antihipertensi dan kotak pengingat minum obat',
      icon: <Pill className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
      fallbackIcon: <Pill className="w-7 h-7 text-white" aria-hidden="true" />,
      onClick: () => onNavigate('medications'),
    },
    {
      index: '03',
      title: 'Pantau',
      subtitle: 'Tensi & Alarm Obat',
      description: 'Catat tensi harian (HBPM) & atur pengingat jadwal minum obat.',
      imageUrl: bpMonitorEditorialImg,
      imageAlt: 'Alat tensimeter digital editorial untuk pemantauan tekanan darah mandiri',
      icon: <BellRing className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
      fallbackIcon: <BellRing className="w-7 h-7 text-white" aria-hidden="true" />,
      onClick: () => onNavigate('tracker'),
    },
    {
      index: '04',
      title: 'Tanya AI',
      subtitle: 'Asisten Edukasi',
      description: 'Tanya jawab edukatif interaktif berlandaskan sumber klinis.',
      imageUrl: patientElderlyYoungImg,
      imageAlt: 'Pasien dan keluarga berkonsultasi mengenai pengelolaan hipertensi',
      icon: <Bot className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
      fallbackIcon: <Bot className="w-7 h-7 text-white" aria-hidden="true" />,
      onClick: () => onNavigate('chat'),
    },
  ];

  const tCareProcess = [
    {
      step: '01',
      title: 'Berbasis Pedoman Resmi',
      detail: 'Disusun dari pedoman Kemenkes RI, PERHI/InaSH, WHO, dan BPOM.',
      icon: <ShieldCheck className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
    },
    {
      step: '02',
      title: 'Bahasa Ramah Semua Usia',
      detail: 'Tampilan bersih & pengaturan ukuran teks agar nyaman dibaca siapa saja.',
      icon: <Eye className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
    },
    {
      step: '03',
      title: 'Satu Portal Terpadu',
      detail: 'Akses modul edukasi, katalog obat, pantau tensi, dan Tanya AI di satu tempat.',
      icon: <HeartPulse className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
    },
  ];

  const safeTips = dailyTips.length > 0 ? dailyTips : FALLBACK_DAILY_TIPS;

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg-[#F5F6F3] dark:bg-[#0E1420] overflow-x-clip transition-colors">
        {/* 1. Architectural Deep-Navy Hero with 3D Arterial Pulse Wave Banner & Lively 3D Patients */}
        <section
          aria-label="Pengantar TensiCare"
          className="relative overflow-hidden bg-gradient-to-br from-[#192236] via-[#28344E] to-[#3B4C6D] text-[#F5F6F3] pt-6 pb-7 md:pt-8 md:pb-9 border-b border-[#DCE6F7]/15"
        >
          {/* Layer 1: Minimalist 3D Glass Arterial Pulse Backdrop */}
          {!heroBgFailed && (
            <img
              src={hero3dArterialBgImg}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setHeroBgFailed(true)}
              className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-60"
            />
          )}

          {/* Layer 2: Contrast Scrim preserving left typography legibility while keeping 3D vessel ribbon luminous */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#192236]/90 via-[#232E47]/62 to-[#232E47]/35"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#192236]/75 to-transparent"
          />

          {/* Layer 3: Subtle Animated Arterial Pulse Streams & Current Orbs */}
          <HeroBloodstreamBackdrop className="opacity-70" />

          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 relative z-10 space-y-6">
            {/* Two-Column Hero Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              {/* Left Column: Brand Crest, Headline, Description & Primary CTA */}
              <motion.div
                initial={{ opacity: 0.01, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, ease: EASE_EDITORIAL }}
                className="lg:col-span-5 flex flex-col justify-center items-center lg:items-start text-center lg:text-left space-y-3.5 min-w-0"
              >
                <div className="inline-flex items-center gap-2 sm:gap-2.5 max-w-full">
                  <div
                    aria-hidden="true"
                    className="relative w-[74px] h-[74px] sm:w-[104px] sm:h-[104px] shrink-0"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-3 rounded-full bg-[radial-gradient(circle,rgba(141,165,209,0.28)_0%,rgba(92,107,138,0.1)_45%,transparent_72%)] blur-sm"
                    />
                    {mountLogo3D ? (
                      <Suspense
                        fallback={
                          <div className="relative z-10 w-full h-full flex items-center justify-center">
                            <HeartPulse className="w-10 h-10 text-[#DCE6F7]/85" aria-hidden="true" />
                          </div>
                        }
                      >
                        <TensiCareLogo3D
                          finish="titanium"
                          layout="emblem"
                          playing
                          transparent
                          className="relative z-10 w-full h-full pointer-events-none drop-shadow-[0_10px_22px_rgba(6,12,24,0.55)]"
                        />
                      </Suspense>
                    ) : (
                      <div className="relative z-10 w-full h-full flex items-center justify-center">
                        <HeartPulse className="w-10 h-10 text-[#DCE6F7]/85" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-start text-left min-w-0">
                    <p className="font-display text-[1.75rem] sm:text-[2.125rem] font-bold tracking-[-0.01em] text-[#F5F6F3] leading-[1.05] drop-shadow-[0_4px_18px_rgba(8,14,28,0.5)]">
                      Tensi
                      <span className="italic font-semibold text-[#DCE6F7]">Care</span>
                    </p>
                    <p className="mt-1 text-[0.6875rem] sm:text-[0.75rem] font-medium tracking-[0.03em] sm:tracking-[0.06em] text-[#C7D6EE] leading-snug lg:whitespace-nowrap">
                      Pahami · Kendalikan · Hidup Lebih Sehat
                    </p>
                  </div>
                </div>

                <h1 className="font-display text-[2rem] sm:text-[2.5rem] lg:text-[2.8125rem] font-semibold leading-[1.11] tracking-[-0.02em] text-[#F5F6F3] max-w-[16ch] lg:max-w-none drop-shadow-[0_2px_12px_rgba(12,18,32,0.35)]">
                  Kelola Tekanan Darah,
                  <br className="hidden lg:block" />{' '}
                  <span className="italic font-medium text-[#DCE6F7]">Hidup Lebih Sehat</span>
                </h1>

                <ArterialPulseAccent tone="light" className="mx-auto lg:mx-0" />

                <p className="text-[0.90625rem] sm:text-[0.96875rem] leading-[1.65] text-[#E4EBF6]/92 max-w-[46ch]">
                  Media edukasi hipertensi berbahasa Indonesia untuk dewasa hingga lansia—pelajari
                  modul klinis, kenali obat antihipertensi dengan panduan visual yang mudah
                  dipahami, dan tanyakan seputar terapi bersama asisten AI.
                </p>

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 pt-1 max-w-full">
                  <button
                    type="button"
                    onClick={() => onNavigate('education')}
                    className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 min-h-[46px] rounded-full bg-[#F5F6F3] hover:bg-[#E7E2DE] text-[#232D44] text-sm font-semibold shadow-[0_12px_26px_-10px_rgba(8,14,28,0.6)] transition-colors sm:whitespace-nowrap max-w-full cursor-pointer"
                  >
                    <BookOpenCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Mulai Edukasi</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection('media-edukasi')}
                    className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 min-h-[46px] rounded-full border border-[#DCE6F7]/35 bg-white/10 hover:bg-white/18 text-[#F5F6F3] text-sm font-semibold backdrop-blur-xs transition-colors sm:whitespace-nowrap max-w-full cursor-pointer"
                  >
                    <span>Kenali Hipertensi</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1.5 pt-0.5 text-xs text-[#C7D6EE]">
                  {!respondent && (
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="inline-flex items-center gap-1.5 font-medium text-[#E4EBF6] hover:text-white underline underline-offset-4 decoration-[#DCE6F7]/45 hover:decoration-white transition-colors cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Masuk / Scan QR</span>
                    </button>
                  )}
                  <span className="opacity-80">Kemenkes RI · PERHI · WHO · BPOM</span>
                </div>
              </motion.div>

              {/* Right Column: Luminous Sculptural Frame with Lively 3D Indonesian Patient Scenes */}
              <motion.div
                initial={{ opacity: 0.01, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.44, delay: 0.06, ease: EASE_EDITORIAL }}
                className="lg:col-span-7 min-w-0"
              >
                <div className="rounded-[26px] p-2 bg-gradient-to-b from-[#DCE6F7]/24 via-[#8DA5D1]/16 to-[#192236]/45 border border-[#DCE6F7]/28 shadow-[0_26px_64px_-22px_rgba(6,12,24,0.72)] backdrop-blur-xs">
                  <div className="rounded-[20px] overflow-hidden bg-[#192236]">
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#232D44]">
                      {heroImgFailed[activeHeroScene.id] ? (
                        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#232D44] via-[#3A4D70] to-[#5C6B8A] text-[#F5F6F3]">
                          <HeartPulse className="w-12 h-12 mb-3 opacity-90" aria-hidden="true" />
                          <p className="font-display text-xl font-semibold">
                            Kelola Tekanan Darah, Hidup Lebih Sehat
                          </p>
                          <p className="text-sm text-[#DCE6F7] mt-1">{activeHeroScene.caption}</p>
                        </div>
                      ) : (
                        <motion.img
                          key={activeHeroScene.id}
                          src={activeHeroScene.imageUrl}
                          alt={activeHeroScene.imageAlt}
                          referrerPolicy="no-referrer"
                          initial={{ opacity: 0.2, scale: 1.02 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
                          onError={() =>
                            setHeroImgFailed((prev) => ({ ...prev, [activeHeroScene.id]: true }))
                          }
                          className="w-full h-full object-cover object-center"
                        />
                      )}

                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#192236]/55 via-[#192236]/12 to-transparent"
                      />
                    </div>

                    {/* Glass Scene Bar: 3D Scene Tabs + Caption + Intro Videos */}
                    <div className="px-3 py-3 sm:px-4 sm:py-3.5 bg-[#1B253A]/92 border-t border-[#DCE6F7]/15 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5">
                      <div className="w-full sm:w-auto min-w-0">
                        <div
                          role="tablist"
                          aria-label="Pilih ilustrasi pasien"
                          className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-lg bg-white/10 border border-[#DCE6F7]/15"
                        >
                          {heroScenes.map((scene) => {
                            const isActive = scene.id === heroSceneId;
                            return (
                              <button
                                key={scene.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setHeroSceneId(scene.id)}
                                className={`px-1.5 sm:px-3 py-1 min-h-[34px] rounded-md text-[0.6875rem] sm:text-xs font-semibold leading-tight text-center sm:whitespace-nowrap transition-colors cursor-pointer ${
                                  isActive
                                    ? 'bg-[#F5F6F3] text-[#1B253A]'
                                    : 'text-[#DCE6F7] hover:text-white hover:bg-white/10'
                                }`}
                              >
                                {scene.label}
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-xs text-[#C7D6EE] mt-1.5 hidden sm:block">
                          {activeHeroScene.caption}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openVideoModal('overview')}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[40px] rounded-full bg-white/12 hover:bg-[#F5F6F3] text-[#F5F6F3] hover:text-[#1B253A] border border-[#DCE6F7]/25 text-xs font-semibold sm:whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                        <span>Video Panduan</span>
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Full-Width Primary Shortcuts Strip: Education, Medication, AI Chatbot */}
            <motion.div
              initial={{ opacity: 0.01, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.1, ease: EASE_EDITORIAL }}
              className="grid grid-cols-1 md:grid-cols-3 gap-3.5"
              aria-label="Pintasan utama TensiCare"
            >
              {primaryShortcuts.map((item) => (
                <button
                  key={item.index}
                  type="button"
                  onClick={item.onClick}
                  className="group text-left rounded-2xl bg-[#F5F6F3] dark:bg-[#161E2E] hover:bg-white dark:hover:bg-[#1E293D] border border-[#DCE6F7]/35 dark:border-[#8DA5D1]/25 hover:border-white dark:hover:border-[#8DA5D1]/60 px-5 py-4 flex flex-col justify-between gap-3 shadow-[0_14px_30px_-18px_rgba(6,12,24,0.65)] transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="w-9 h-9 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420] flex items-center justify-center shrink-0">
                        {item.icon}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums inline-flex items-center gap-1.5">
                        {item.locked && (
                          <Lock className="w-3.5 h-3.5 shrink-0" aria-label="Perlu masuk" />
                        )}
                        <span>{item.index}</span>
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      <h2 className="font-display text-[1.1875rem] sm:text-[1.25rem] font-semibold leading-snug text-[#232D44] dark:text-[#EBF0F7]">
                        {item.title}
                      </h2>
                      <p className="text-[0.71875rem] font-medium text-[#5C6B8A] dark:text-[#8DA5D1]">
                        {item.meta}
                      </p>
                      <p className="text-[0.8125rem] leading-snug text-[#4E5663] dark:text-[#B4C0D2] pt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#2F3A55]/12 dark:border-white/10 text-[0.78125rem] font-semibold text-[#232D44] dark:text-[#DCE6F7]">
                    <span>{item.actionLabel}</span>
                    <ArrowRight
                      className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Quiet Jump Links & Senior Accessibility Utility Strip */}
        <nav
          aria-label="Navigasi bagian dan aksesibilitas beranda"
          className="bg-white dark:bg-[#131A29] border-b border-[#2F3A55]/10 dark:border-white/10"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[0.8125rem]">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[#5C6B8A] dark:text-[#A6B2C7]">
              <button
                type="button"
                onClick={() => scrollToSection('pilar-edukasi')}
                className="hover:text-[#2F3A55] dark:hover:text-white hover:underline underline-offset-4 inline-flex items-center gap-1.5 min-h-[36px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Semua Layanan</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMediaTab('poster');
                  scrollToSection('media-edukasi');
                }}
                className="hover:text-[#2F3A55] dark:hover:text-white hover:underline underline-offset-4 inline-flex items-center gap-1.5 min-h-[36px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Poster Edukasi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMediaTab('artikel');
                  scrollToSection('media-edukasi');
                }}
                className="hover:text-[#2F3A55] dark:hover:text-white hover:underline underline-offset-4 inline-flex items-center gap-1.5 min-h-[36px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Newspaper className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Artikel Kesehatan</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('tips-motivasi')}
                className="hover:text-[#2F3A55] dark:hover:text-white hover:underline underline-offset-4 inline-flex items-center gap-1.5 min-h-[36px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Tips Sehat</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              {onToggleElderlyMode && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={elderlyMode}
                  onClick={() => onToggleElderlyMode(!elderlyMode)}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    elderlyMode
                      ? 'text-[#2F3A55] dark:text-[#DCE6F7] underline underline-offset-4'
                      : 'text-[#5C6B8A] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{elderlyMode ? 'Mode Lansia: Aktif' : 'Mode Ringkas Lansia'}</span>
                </button>
              )}

              {speechSupported && (
                <button
                  type="button"
                  onClick={() => toggleIndonesianSpeech('home-guide', homeGuidanceSpeechText)}
                  className="inline-flex items-center gap-1.5 min-h-[36px] font-semibold text-[#5C6B8A] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {activeSpeechId === 'home-guide' ? (
                    <Square className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{activeSpeechId === 'home-guide' ? 'Hentikan Suara' : 'Bacakan Beranda'}</span>
                </button>
              )}
            </div>
          </div>
        </nav>

        {elderlyMode && (
          <section
            aria-label="Mode Ringkas Ramah Lansia"
            className="py-5 sm:py-6 bg-[#E7E2DE]/65 dark:bg-[#131B2B] border-b border-[#2F3A55]/15 dark:border-[#8DA5D1]/20"
          >
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold tracking-[0.14em] text-[#5C6B8A] dark:text-[#8DA5D1] uppercase flex items-center gap-1.5">
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>Mode Ringkas Ramah Lansia Aktif</span>
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                    Pilih Menu Besar di Bawah Ini
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => toggleIndonesianSpeech('home-guide', homeGuidanceSpeechText)}
                      className={`inline-flex items-center gap-2 px-4 min-h-[44px] rounded-2xl text-sm font-bold cursor-pointer transition-colors ${
                        activeSpeechId === 'home-guide'
                          ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                          : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] border border-[#2F3A55]/20 dark:border-[#8DA5D1]/30'
                      }`}
                    >
                      {activeSpeechId === 'home-guide' ? (
                        <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                      ) : (
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>
                        {activeSpeechId === 'home-guide' ? 'Hentikan Suara' : 'Bacakan Panduan'}
                      </span>
                    </button>
                  )}

                  {onToggleElderlyMode && (
                    <button
                      type="button"
                      onClick={() => onToggleElderlyMode(false)}
                      className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-2xl bg-white/85 dark:bg-[#1E293D] border border-[#2F3A55]/15 text-xs sm:text-sm font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] cursor-pointer"
                    >
                      Tampilan Standar
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    route: 'tracker' as PatientRoute,
                    title: '1. Obat Pagi · Siang · Malam & Tensi',
                    desc: 'Tandai obat sudah diminum, catat tensi & kabari keluarga via WhatsApp.',
                    icon: <BellRing className="w-6 h-6" aria-hidden="true" />,
                  },
                  {
                    route: 'medications' as PatientRoute,
                    title: '2. Obat & Panduan Lupa Dosis',
                    desc: 'Cek cara minum obat yang benar dan langkah aman bila lupa dosis.',
                    icon: <Pill className="w-6 h-6" aria-hidden="true" />,
                  },
                  {
                    route: 'education' as PatientRoute,
                    title: '3. Edukasi Hipertensi (Audio)',
                    desc: 'Baca atau dengarkan 6 materi singkat seputar tekanan darah tinggi.',
                    icon: <BookOpen className="w-6 h-6" aria-hidden="true" />,
                  },
                  {
                    route: 'chat' as PatientRoute,
                    title: '4. Tanya Asisten Edukasi',
                    desc: 'Tanyakan hal seputar tensi, diet rendah garam, atau obat rutin.',
                    icon: <Bot className="w-6 h-6" aria-hidden="true" />,
                  },
                ].map((tile) => (
                  <button
                    key={tile.route}
                    type="button"
                    onClick={() => onNavigate(tile.route)}
                    className="text-left rounded-2xl bg-white dark:bg-[#161E2E] hover:bg-[#2F3A55] dark:hover:bg-[#8DA5D1] text-[#2F3A55] dark:text-[#EBF0F7] hover:text-white dark:hover:text-[#0E1420] border-2 border-[#2F3A55]/18 dark:border-[#8DA5D1]/25 p-4 sm:p-5 flex items-start gap-3.5 shadow-sm transition-colors group cursor-pointer"
                  >
                    <span className="w-12 h-12 rounded-2xl bg-[#2F3A55] dark:bg-[#8DA5D1] group-hover:bg-white text-white dark:text-[#0E1420] group-hover:text-[#2F3A55] flex items-center justify-center shrink-0 transition-colors">
                      {tile.icon}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <p className="text-base font-bold leading-snug">{tile.title}</p>
                      <p className="text-xs sm:text-sm opacity-80 leading-snug">{tile.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                  Tampilan beranda diringkas agar tombol utama langsung terjangkau tanpa banyak gulir.
                </p>
                <button
                  type="button"
                  onClick={() => setShowFullElderlyHome((prev) => !prev)}
                  className="text-xs font-bold text-[#2F3A55] dark:text-[#8DA5D1] underline underline-offset-4 cursor-pointer"
                >
                  {showFullElderlyHome
                    ? 'Sembunyikan Poster & Tips Tambahan'
                    : 'Lihat Poster & Tips Sehat Lainnya'}
                </button>
              </div>
            </div>
          </section>
        )}

        {(!elderlyMode || showFullElderlyHome) && (
          <>
        {/* 2. Pilar Layanan Edukasi (Compact 4-Column Row on Tablet md+ & Desktop) */}
        <section
          id="pilar-edukasi"
          aria-labelledby="pilar-edukasi-heading"
          className="py-6 md:py-8 bg-[#F5F6F3] dark:bg-[#0E1420]"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-4">
            <motion.div
              initial={{ opacity: 0.01, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.38, ease: EASE_EDITORIAL }}
              className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5"
            >
              <div className="space-y-0.5">
                <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-[#5C6B8A] dark:text-[#8DA5D1] uppercase flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                  <span>Pilar Layanan Edukasi</span>
                </p>
                <h2
                  id="pilar-edukasi-heading"
                  className="font-display text-[1.5rem] sm:text-[1.875rem] font-semibold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight"
                >
                  Navigasi Kesehatan{' '}
                  <span className="italic font-normal text-[#5C6B8A] dark:text-[#8DA5D1]">Terpadu</span>
                </h2>
              </div>

              <p className="text-xs sm:text-sm text-[#6E6F73] dark:text-[#A6B2C7] max-w-md leading-snug">
                Dirancang agar pasien &amp; keluarga memahami hipertensi secara terarah dan berbasis klinis.
              </p>
            </motion.div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              {pillars.map((pillar, idx) => (
                <motion.button
                  key={pillar.title}
                  type="button"
                  onClick={pillar.onClick}
                  initial={{ opacity: 0.01, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.3, delay: idx * 0.05, ease: EASE_EDITORIAL }}
                  className="group text-left rounded-t-[100px] rounded-b-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-white/12 hover:border-[#5C6B8A]/50 dark:hover:border-[#8DA5D1]/60 p-2 sm:p-2.5 shadow-[0_6px_20px_-10px_rgba(47,58,85,0.12)] hover:shadow-[0_14px_30px_-12px_rgba(47,58,85,0.2)] transition-all flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="relative rounded-t-[92px] rounded-b-xl overflow-hidden bg-[#E7E2DE]/60 dark:bg-[#1E293D] aspect-[16/10]">
                      {pillarImgFailed[pillar.title] ? (
                        <div className="w-full h-full bg-gradient-to-br from-[#2F3A55] to-[#5C6B8A] flex items-center justify-center text-white">
                          {pillar.fallbackIcon}
                        </div>
                      ) : (
                        <img
                          src={pillar.imageUrl}
                          alt={pillar.imageAlt}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setPillarImgFailed((prev) => ({ ...prev, [pillar.title]: true }))
                          }
                          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#2F3A55]/65 via-transparent to-transparent"
                      />
                      <span className="absolute bottom-2 left-2.5 font-mono text-[0.625rem] font-semibold text-[#F5F6F3] tabular-nums">
                        {pillar.index}
                      </span>
                      <span
                        aria-hidden="true"
                        className="absolute bottom-2 right-2.5 w-7 h-7 rounded-lg bg-white/92 dark:bg-[#161E2E]/95 backdrop-blur-xs border border-[#2F3A55]/12 dark:border-white/15 flex items-center justify-center shadow-xs"
                      >
                        {pillar.icon}
                      </span>
                    </div>

                    <div className="px-1 pt-2.5 pb-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <h3 className="font-display text-[1rem] sm:text-[1.125rem] font-semibold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug">
                          {pillar.title}
                        </h3>
                        <span className="w-7 h-7 rounded-full bg-[#E7E2DE]/70 dark:bg-[#1E293D] group-hover:bg-[#2F3A55] dark:group-hover:bg-[#8DA5D1] text-[#2F3A55] dark:text-[#DCE6F7] group-hover:text-white dark:group-hover:text-[#0E1420] flex items-center justify-center shrink-0 transition-colors">
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </span>
                      </div>
                      <p className="text-[0.6875rem] font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                        {pillar.subtitle}
                      </p>
                      <p className="text-[0.71875rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-snug line-clamp-2 hidden sm:block">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Unified Compact Dual Deck Band: Poster Edukasi & Artikel Kesehatan (One-Click Card Decks) */}
        <section
          id="media-edukasi"
          aria-label="Poster Edukasi dan Artikel Kesehatan"
          className="py-6 md:py-8 bg-[#E7E2DE]/42 dark:bg-[#131A29] border-y border-[#2F3A55]/10 dark:border-white/10"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-4">
            {/* Mobile Switcher between Poster & Artikel to halve vertical scroll */}
            <div
              role="tablist"
              aria-label="Pilih Media Edukasi"
              className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-white/85 dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-white/12 lg:hidden"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mediaTab === 'poster'}
                onClick={() => setMediaTab('poster')}
                className={`min-h-[42px] px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  mediaTab === 'poster'
                    ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                    : 'text-[#2F3A55] dark:text-[#EBF0F7]'
                }`}
              >
                Poster Edukasi ({CAMPAIGN_POSTERS.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mediaTab === 'artikel'}
                onClick={() => setMediaTab('artikel')}
                className={`min-h-[42px] px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  mediaTab === 'artikel'
                    ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                    : 'text-[#2F3A55] dark:text-[#EBF0F7]'
                }`}
              >
                Artikel Kesehatan ({articles.length})
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
              <div className={`lg:col-span-6 ${mediaTab === 'poster' ? 'block' : 'hidden lg:block'}`}>
                <HealthPosterSection posters={CAMPAIGN_POSTERS} embedded />
              </div>
              <div className={`lg:col-span-6 ${mediaTab === 'artikel' ? 'block' : 'hidden lg:block'}`}>
                <HealthArticlesSection
                  articles={articles}
                  onStartModules={() => onNavigate('education')}
                  embedded
                />
              </div>
            </div>
          </div>
        </section>

        {/* 4. Compact Alur Edukasi & Video Pengenalan (Side-by-side at Tablet md+ & Desktop) */}
        <section
          id="kenapa-tensicare"
          aria-labelledby="kenapa-tensicare-heading"
          className="py-6 md:py-7 bg-[#F5F6F3] dark:bg-[#0E1420]"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-7 items-center">
            {/* Left 5 cols: Compact Architectural Intro Video Frame */}
            <motion.div
              initial={{ opacity: 0.01, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
              className="md:col-span-5"
            >
              <IntroVideoCard
                selectedVideoId={selectedVideoId}
                onSelectVideo={setSelectedVideoId}
                onNavigate={onNavigate}
                onOpenTheater={openVideoModal}
              />
            </motion.div>

            {/* Right 7 cols: Compact Vertical 01-03 Steps Linked by Blue Flow Line */}
            <motion.div
              initial={{ opacity: 0.01, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: 0.05, ease: EASE_EDITORIAL }}
              className="md:col-span-7 space-y-4"
            >
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-[#5C6B8A] dark:text-[#8DA5D1] uppercase flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                    <span>Alur Edukasi Terstruktur</span>
                  </p>
                  <h2
                    id="kenapa-tensicare-heading"
                    className="font-display text-[1.5rem] sm:text-[1.75rem] font-semibold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight"
                  >
                    Kenapa TensiCare?
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={onOpenAbout}
                  className="inline-flex items-center gap-1.5 px-4 min-h-[38px] rounded-full border border-[#2F3A55]/25 dark:border-white/20 bg-white dark:bg-[#161E2E] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>Tentang TensiCare</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="relative pl-6 space-y-2.5">
                {/* Vertical flowing blue vessel line */}
                <div
                  aria-hidden="true"
                  className="absolute left-[17px] top-3 bottom-3 w-[2px] bg-gradient-to-b from-[#2F3A55]/45 via-[#5C6B8A]/55 to-[#2F3A55]/15 dark:from-[#8DA5D1]/55 dark:via-[#8DA5D1]/35 dark:to-[#8DA5D1]/10"
                />

                {tCareProcess.map((item, idx) => (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0.01, x: -6 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.3, delay: idx * 0.06, ease: EASE_EDITORIAL }}
                    className="relative flex items-start gap-3"
                  >
                    <span
                      aria-hidden="true"
                      className="relative z-10 -ml-6 w-9 h-9 rounded-full bg-white dark:bg-[#161E2E] border border-[#5C6B8A]/35 dark:border-[#8DA5D1]/40 shadow-2xs flex items-center justify-center shrink-0 mt-1"
                    >
                      {item.icon}
                    </span>

                    <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-white/10 px-3.5 py-2.5 sm:px-4 sm:py-3 flex-1 shadow-[0_4px_14px_-8px_rgba(47,58,85,0.08)]">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-xs font-bold text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
                          {item.step}
                        </span>
                        <h3 className="text-sm sm:text-[0.9375rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-xs sm:text-[0.8125rem] leading-snug text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5">
                        {item.detail}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        <BloodstreamDivider className="bg-[#F5F6F3] dark:bg-[#0E1420]" />

        {/* 6. Compact Band: Tips Sehat Hari Ini (Icon-Led 2x2 Grid) + Motivational Quote */}
        <section
          id="tips-motivasi"
          aria-labelledby="tips-sehat-heading"
          className="py-6 md:py-8 bg-white dark:bg-[#161E2E] border-y border-[#2F3A55]/10 dark:border-white/10"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            {/* Left 8 cols: Scannable 2x2 Icon-Anchored Daily Tips */}
            <div className="md:col-span-8 rounded-3xl bg-[#F5F6F3] dark:bg-[#1E293D]/80 border border-[#2F3A55]/12 dark:border-white/10 p-4 sm:p-5 flex flex-col justify-between gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-[#5C6B8A] dark:text-[#8DA5D1] uppercase">
                    Praktik Harian Terkontrol
                  </p>
                  <h2
                    id="tips-sehat-heading"
                    className="font-display text-[1.375rem] sm:text-[1.625rem] font-semibold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2"
                  >
                    <Sun className="w-5 h-5 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
                    <span>Tips Sehat Hari Ini</span>
                  </h2>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{safeTips.length} Kebiasaan Kunci</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {safeTips.map((tip, idx) => {
                  const isExpanded = expandedTipId === tip.id;
                  return (
                    <motion.button
                      key={tip.id}
                      type="button"
                      onClick={() => setExpandedTipId(isExpanded ? null : tip.id)}
                      aria-expanded={isExpanded}
                      initial={{ opacity: 0.01, y: 8 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.28, delay: idx * 0.04, ease: EASE_EDITORIAL }}
                      className={`text-left rounded-2xl border p-3.5 flex items-start gap-3 transition-all cursor-pointer ${
                        isExpanded
                          ? 'bg-white dark:bg-[#161E2E] border-[#2F3A55]/30 dark:border-[#8DA5D1]/50 shadow-[0_8px_20px_-10px_rgba(47,58,85,0.18)]'
                          : 'bg-white/90 dark:bg-[#161E2E]/85 hover:bg-white dark:hover:bg-[#161E2E] border-[#2F3A55]/10 dark:border-white/10'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-9 h-9 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420] flex items-center justify-center shrink-0 mt-0.5"
                      >
                        {getTipVisualIcon(tip)}
                      </span>

                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 text-[0.65625rem] font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                          <span className="tabular-nums">0{idx + 1}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{tip.category}</span>
                        </div>
                        <h3 className="text-xs sm:text-[0.84375rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug">
                          {tip.title}
                        </h3>
                        <p
                          className={`text-xs text-[#6E6F73] dark:text-[#A6B2C7] leading-snug ${
                            isExpanded ? '' : 'line-clamp-2'
                          }`}
                        >
                          {tip.description}
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Right 4 cols: Compact Editorial Motivational Quote Card (desktop & tablet; trimmed on narrow mobile to reduce scroll) */}
            <div className="hidden md:flex md:col-span-4 rounded-3xl bg-[#E7E2DE]/55 dark:bg-[#1E293D] border border-[#2F3A55]/12 dark:border-white/10 p-5 sm:p-6 flex-col justify-center text-center space-y-3">
              <div className="flex justify-center">
                <span className="w-10 h-10 rounded-full bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-white/12 flex items-center justify-center text-[#5C6B8A] dark:text-[#8DA5D1]">
                  <Quote className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>

              <blockquote className="border-y border-[#2F3A55]/15 dark:border-white/12 py-4 px-1">
                <p className="font-display italic text-[1.0625rem] sm:text-[1.1875rem] font-medium leading-[1.45] text-[#2F3A55] dark:text-[#EBF0F7]">
                  “Mulailah dari langkah kecil hari ini. Pilihan sehat yang dilakukan secara
                  konsisten menjadi investasi berharga bagi masa depan.”
                </p>
              </blockquote>

              <p className="text-[0.65625rem] font-semibold tracking-[0.16em] text-[#5C6B8A] dark:text-[#8DA5D1] uppercase">
                Motivasi Hidup Sehat · TensiCare
              </p>
            </div>
          </div>
        </section>
          </>
        )}

        <PWAInstallCard />

        {/* 7. Blue Architectural Closing Band */}
        <section
          aria-label="Ajakan Mulai Edukasi TensiCare"
          className="py-5 md:py-8 bg-[#F5F6F3] dark:bg-[#0E1420]"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
            {/* Compact Architectural Blue Closing Band with Flowing Bloodstream Ribbon */}
            <motion.div
              initial={{ opacity: 0.01, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
              className="relative overflow-hidden rounded-tl-[48px] rounded-tr-3xl rounded-bl-3xl rounded-br-[48px] bg-gradient-to-br from-[#232D44] via-[#2F3A55] to-[#4A5B7F] text-[#F5F6F3] px-5 py-6 sm:px-8 sm:py-7 border border-[#DCE6F7]/20 shadow-[0_18px_42px_-18px_rgba(47,58,85,0.4)]"
            >
              <ClosingBloodstreamWave />

              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-2 max-w-2xl">
                  <p className="text-[0.65625rem] font-semibold tracking-[0.18em] text-[#C7D6EE] uppercase">
                    Mulai Perjalanan Edukasi Anda
                  </p>
                  <h2 className="font-display text-[1.5rem] sm:text-[1.875rem] font-semibold leading-tight text-[#F5F6F3]">
                    Siap Mengenal Hipertensi{' '}
                    <span className="italic font-normal text-[#DCE6F7]">Lebih Dekat?</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#E7E2DE]/90 leading-relaxed">
                    Pelajari materi singkat, kenali sediaan tablet secara bijak, dan konsultasikan
                    pertanyaan edukatif Anda kapan saja bersama asisten TensiCare.
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 text-xs text-[#DCE6F7]">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpenCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Materi Terarah</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Pill className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Katalog Obat</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Pantau Tensi &amp; Alarm</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Bot className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Tanya AI Terpandu</span>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('education')}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 sm:px-5 min-h-[44px] rounded-full bg-[#F5F6F3] hover:bg-[#E7E2DE] text-[#2F3A55] text-xs sm:text-sm font-semibold shadow-md transition-colors sm:whitespace-nowrap cursor-pointer"
                  >
                    <span>Mulai Edukasi Sekarang</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openVideoModal('patient')}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-full border border-[#DCE6F7]/30 bg-white/10 hover:bg-white/20 text-[#F5F6F3] text-xs sm:text-sm font-semibold transition-colors sm:whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                    <span>Video Panduan</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <IntroVideoModal
          open={introModalOpen}
          selectedVideoId={selectedVideoId}
          onSelectVideo={setSelectedVideoId}
          onClose={() => setIntroModalOpen(false)}
          onNavigate={onNavigate}
        />
      </div>
    </MotionConfig>
  );
};
