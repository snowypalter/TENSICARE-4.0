import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  BookOpenCheck,
  Download,
  Film,
  Layers,
  Pill,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import logo3dPosterImg from '../assets/images/logo_3d_poster.jpg';
import heroLifestyleImg from '../assets/images/hero_healthy_lifestyle_1796488069318.jpg';
import bpMonitorEditorialImg from '../assets/images/bp_monitor_editorial_1796460486871.jpg';
import tabletCatalogBannerImg from '../assets/images/tablet_catalog_banner_1796707913837.jpg';
import type { PatientRoute } from './PatientLayout';

export type IntroVideoId = 'logo3d' | 'overview' | 'patient' | 'pharmacy';

export interface IntroVideoTrack {
  id: IntroVideoId;
  shortLabel: string;
  audienceTag: string;
  title: string;
  description: string;
  durationLabel: string;
  mp4Url: string;
  downloadFilename: string;
  posterUrl: string;
  targetRoute: PatientRoute;
  ctaLabel: string;
  icon: React.ReactNode;
}

export const INTRO_VIDEO_TRACKS: IntroVideoTrack[] = [
  {
    id: 'overview',
    shortLabel: 'Pengantar',
    audienceTag: 'Panduan Fitur · Bahasa Indonesia',
    title: 'Mengenal Portal TensiCare',
    description:
      'Ringkasan navigasi utama, mode tampilan ramah lansia, poster edukasi, dan artikel kesehatan.',
    durationLabel: '0:45',
    mp4Url: '/video/tensicare-intro.mp4',
    downloadFilename: 'tensicare-tur-portal.mp4',
    posterUrl: heroLifestyleImg,
    targetRoute: 'education',
    ctaLabel: 'Mulai Edukasi',
    icon: <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'patient',
    shortLabel: 'Pasien',
    audienceTag: 'Panduan Harian · Bahasa Indonesia',
    title: 'Catat Tensi, Alarm Obat & Postur Ukur',
    description:
      'Panduan checklist obat pagi/siang/malam, pengingat jadwal minum obat, langkah ukur tensi benar, dan berbagi ke keluarga.',
    durationLabel: '0:43',
    mp4Url: '/video/tensicare-panduan-pasien.mp4',
    downloadFilename: 'tensicare-panduan-pasien.mp4',
    posterUrl: bpMonitorEditorialImg,
    targetRoute: 'tracker',
    ctaLabel: 'Buka Pantau & Alarm',
    icon: <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'pharmacy',
    shortLabel: 'Obat & AI',
    audienceTag: 'Panduan Obat · Bahasa Indonesia',
    title: 'Katalog Obat, Lupa Dosis & Tanya AI',
    description:
      'Panduan obat hipertensi, cara mencegah dosis ganda, cek interaksi obat/jamu, dan tanda darurat 119.',
    durationLabel: '0:42',
    mp4Url: '/video/tensicare-obat-ai.mp4',
    downloadFilename: 'tensicare-keamanan-obat-ai.mp4',
    posterUrl: tabletCatalogBannerImg,
    targetRoute: 'medications',
    ctaLabel: 'Buka Katalog Obat',
    icon: <Pill className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'logo3d',
    shortLabel: 'Profil',
    audienceTag: 'Pengenal Singkat · TensiCare',
    title: 'Video Pengantar TensiCare',
    description:
      'Video singkat pengenalan identitas visual TensiCare dengan iringan audio yang tenang.',
    durationLabel: '0:08',
    mp4Url: '/video/tensicare-logo-3d.mp4',
    downloadFilename: 'tensicare-pengantar.mp4',
    posterUrl: logo3dPosterImg,
    targetRoute: 'education',
    ctaLabel: 'Mulai Edukasi',
    icon: <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
];

interface IntroVideoCardProps {
  selectedVideoId: IntroVideoId;
  onSelectVideo: (id: IntroVideoId) => void;
  onNavigate: (route: PatientRoute) => void;
  onOpenTheater: (id: IntroVideoId) => void;
}

export const IntroVideoCard: React.FC<IntroVideoCardProps> = ({
  selectedVideoId,
  onSelectVideo,
  onNavigate,
  onOpenTheater,
}) => {
  const activeTrack =
    INTRO_VIDEO_TRACKS.find((track) => track.id === selectedVideoId) || INTRO_VIDEO_TRACKS[0];

  return (
    <div className="rounded-3xl overflow-hidden bg-[#2F3A55] dark:bg-[#161E2E] text-[#F5F6F3] border border-[#2F3A55]/15 dark:border-white/12 shadow-[0_18px_40px_-16px_rgba(47,58,85,0.28)]">
      {/* 3-Video Selector Header Tabs */}
      <div
        role="tablist"
        aria-label="Pilih video panduan TensiCare"
        className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1.5 bg-[#232D44] dark:bg-[#0E1420] border-b border-white/10"
      >
        {INTRO_VIDEO_TRACKS.map((track) => {
          const active = track.id === activeTrack.id;
          return (
            <button
              key={track.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectVideo(track.id)}
              className={`inline-flex items-center justify-center gap-1.5 px-2 py-1 min-h-[38px] rounded-xl text-[0.6875rem] font-semibold leading-tight text-center transition-colors sm:whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-white text-[#2F3A55] shadow-xs'
                  : 'text-[#DCE6F7]/80 hover:text-white hover:bg-white/10'
              }`}
              title={track.title}
            >
              <span className="shrink-0">{track.icon}</span>
              <span>{track.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Video Stage */}
      <div className="relative aspect-video bg-[#1E273B]">
        <video
          key={activeTrack.id}
          src={activeTrack.mp4Url}
          poster={activeTrack.posterUrl}
          preload="none"
          muted
          loop
          playsInline
          onClick={() => onOpenTheater(activeTrack.id)}
          className="w-full h-full object-cover cursor-pointer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#2F3A55]/90 via-transparent to-transparent pointer-events-none" />
        <button
          type="button"
          onClick={() => onOpenTheater(activeTrack.id)}
          className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-2 px-4 min-h-[44px] rounded-full bg-white text-[#2F3A55] hover:bg-[#E7E2DE] text-xs font-semibold shadow-md transition-colors cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-[#2F3A55]" aria-hidden="true" />
          <span>Putar Bersuara · {activeTrack.durationLabel}</span>
        </button>
      </div>

      {/* Metadata & Contextual Actions */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-[0.6875rem] text-[#E7E2DE]/85">
          <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider truncate">
            <Film className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{activeTrack.audienceTag}</span>
          </span>
          <span className="tabular-nums shrink-0">{activeTrack.durationLabel}</span>
        </div>

        <h3 className="text-sm sm:text-[0.9375rem] font-bold text-[#F5F6F3] leading-snug">
          {activeTrack.title}
        </h3>

        <p className="text-xs sm:text-[0.8125rem] text-[#E7E2DE]/90 leading-snug line-clamp-2">
          {activeTrack.description}
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => onNavigate(activeTrack.targetRoute)}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl bg-white text-[#2F3A55] hover:bg-[#E7E2DE] text-xs font-semibold transition-colors cursor-pointer"
          >
            <span>{activeTrack.ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <a
            href={activeTrack.mp4Url}
            download={activeTrack.downloadFilename}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-white/12 hover:bg-white/22 text-[#F5F6F3] text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Unduh MP4</span>
          </a>
        </div>
      </div>
    </div>
  );
};

interface IntroVideoModalProps {
  open: boolean;
  selectedVideoId: IntroVideoId;
  onSelectVideo: (id: IntroVideoId) => void;
  onClose: () => void;
  onNavigate: (route: PatientRoute) => void;
}

export const IntroVideoModal: React.FC<IntroVideoModalProps> = ({
  open,
  selectedVideoId,
  onSelectVideo,
  onClose,
  onNavigate,
}) => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const activeTrack =
    INTRO_VIDEO_TRACKS.find((track) => track.id === selectedVideoId) || INTRO_VIDEO_TRACKS[0];

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-video-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white dark:bg-[#161E2E] rounded-3xl overflow-hidden shadow-[0_28px_70px_-15px_rgba(15,23,42,0.5)] border border-[#2F3A55]/15 dark:border-white/15"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#2F3A55]/10 dark:border-white/10 space-y-3 bg-[#F5F6F3] dark:bg-[#1E293D]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[#5C6B8A] dark:text-[#8DA5D1]">
                {activeTrack.audienceTag} · {activeTrack.durationLabel}
              </p>
              <h2
                id="intro-video-modal-title"
                className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]"
              >
                {activeTrack.title}
              </h2>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5">
                {activeTrack.description}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pemutar video"
              className="w-11 h-11 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-white/12 hover:bg-[#E7E2DE] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 3-Video Switcher Pills inside Modal */}
          <div
            role="tablist"
            aria-label="Ganti seri video panduan"
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-2xl bg-[#E7E2DE]/75 dark:bg-[#0E1420]/70 border border-[#2F3A55]/10 dark:border-white/10"
          >
            {INTRO_VIDEO_TRACKS.map((track) => {
              const active = track.id === activeTrack.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectVideo(track.id)}
                  className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 min-h-[40px] rounded-xl text-xs font-semibold leading-tight text-center transition-colors sm:whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420] shadow-xs'
                      : 'text-[#2F3A55] dark:text-[#DCE6F7] hover:bg-white/60 dark:hover:bg-white/10'
                  }`}
                >
                  {track.icon}
                  <span>{track.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-[#1E273B] aspect-video w-full">
          <video
            key={activeTrack.id}
            src={activeTrack.mp4Url}
            poster={activeTrack.posterUrl}
            controls
            playsInline
            autoPlay={!prefersReducedMotion}
            loop={!prefersReducedMotion}
            className="w-full h-full object-contain"
          />
        </div>

        <div className="px-5 py-4 bg-white dark:bg-[#161E2E] flex flex-wrap items-center justify-between gap-3">
          <a
            href={activeTrack.mp4Url}
            download={activeTrack.downloadFilename}
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl border border-[#2F3A55]/20 dark:border-white/15 bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#25334C] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Unduh {activeTrack.shortLabel} (MP4)</span>
          </a>

          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate(activeTrack.targetRoute);
            }}
            className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] hover:bg-[#5C6B8A] text-[#F5F6F3] dark:text-[#0E1420] text-sm font-semibold transition-colors cursor-pointer"
          >
            <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
            <span>{activeTrack.ctaLabel}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
