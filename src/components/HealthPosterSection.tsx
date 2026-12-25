import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  BookOpenText,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  ExternalLink,
  HeartPulse,
  Image as ImageIcon,
  Loader2,
  Pill,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Utensils,
  X,
  Gauge,
  Clock,
  Footprints,
  Activity,
  AlertTriangle,
  Smartphone,
  ShieldAlert,
} from 'lucide-react';
import type { CampaignPosterItem } from '../data/homeCampaignPosters';
import { exportPosterAsPng } from '../utils/posterPngExporter';

interface HealthPosterSectionProps {
  posters: CampaignPosterItem[];
  embedded?: boolean;
}

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

function getHighlightIcon(heading: string, idx: number): React.ReactNode {
  const lower = heading.toLowerCase();
  if (lower.includes('garam') || lower.includes('makan') || lower.includes('gizi')) {
    return <Utensils className="w-3.5 h-3.5" aria-hidden="true" />;
  }
  if (lower.includes('aktivitas') || lower.includes('gerak') || lower.includes('olahraga')) {
    return <Footprints className="w-3.5 h-3.5" aria-hidden="true" />;
  }
  if (lower.includes('obat') || lower.includes('dosis')) {
    return <Pill className="w-3.5 h-3.5" aria-hidden="true" />;
  }
  if (lower.includes('persiapan') || lower.includes('ulangi') || lower.includes('jam')) {
    return <Clock className="w-3.5 h-3.5" aria-hidden="true" />;
  }
  if (lower.includes('manset') || lower.includes('posisi') || lower.includes('tensi')) {
    return <Gauge className="w-3.5 h-3.5" aria-hidden="true" />;
  }
  if (lower.includes('risiko') || lower.includes('rokok') || lower.includes('efek')) {
    return <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />;
  }
  if (lower.includes('konsultasi') || lower.includes('periksa') || lower.includes('petunjuk')) {
    return <Stethoscope className="w-3.5 h-3.5" aria-hidden="true" />;
  }
  const defaults = [
    <HeartPulse className="w-3.5 h-3.5" aria-hidden="true" />,
    <Activity className="w-3.5 h-3.5" aria-hidden="true" />,
    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />,
    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />,
  ];
  return defaults[idx % defaults.length];
}

function getPosterTopicIcon(variant: CampaignPosterItem['layoutVariant']): React.ReactNode {
  switch (variant) {
    case 'threshold':
      return <HeartPulse className="w-4 h-4" aria-hidden="true" />;
    case 'five-steps':
      return <Utensils className="w-4 h-4" aria-hidden="true" />;
    case 'medication-guard':
      return <Pill className="w-4 h-4" aria-hidden="true" />;
    case 'measurement-guide':
      return <Gauge className="w-4 h-4" aria-hidden="true" />;
    case 'onboarding-guide':
      return <Smartphone className="w-4 h-4" aria-hidden="true" />;
    case 'emergency-signs':
      return <ShieldAlert className="w-4 h-4" aria-hidden="true" />;
  }
}

export const HealthPosterSection: React.FC<HealthPosterSectionProps> = ({
  posters,
  embedded = false,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [previewPoster, setPreviewPoster] = useState<CampaignPosterItem | null>(null);
  const [detailPoster, setDetailPoster] = useState<CampaignPosterItem | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const lastFocusRef = useRef<HTMLElement | null>(null);
  const modalCloseBtnRef = useRef<HTMLButtonElement | null>(null);

  const activePoster = posters[activeIndex] || posters[0];
  const nextPoster = posters[(activeIndex + 1) % posters.length];
  const prevPoster = posters[(activeIndex - 1 + posters.length) % posters.length];
  const isModalOpen = Boolean(previewPoster || detailPoster);

  useEffect(() => {
    if (isModalOpen) {
      lastFocusRef.current = document.activeElement as HTMLElement | null;
      setTimeout(() => modalCloseBtnRef.current?.focus(), 0);
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setPreviewPoster(null);
          setDetailPoster(null);
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    } else if (lastFocusRef.current) {
      lastFocusRef.current.focus();
      lastFocusRef.current = null;
    }
  }, [isModalOpen]);

  const handleNext = () => {
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % posters.length);
  };

  const handlePrev = () => {
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + posters.length) % posters.length);
  };

  const handleDownload = async (poster: CampaignPosterItem) => {
    setDownloadingId(poster.id);
    setDownloadMsg(null);
    try {
      await exportPosterAsPng(poster);
      setDownloadMsg(`Poster "${poster.title}" berhasil diunduh.`);
    } catch {
      setDownloadMsg('Gagal membuat berkas PNG poster. Silakan coba kembali.');
    } finally {
      setDownloadingId(null);
      setTimeout(() => {
        setDownloadMsg((prev) => (prev && prev.includes(poster.title) ? null : prev));
      }, 4500);
    }
  };

  const renderArtwork = (poster: CampaignPosterItem, heightClass: string) => {
    if (failedImages[poster.id]) {
      return (
        <div
          className={`${heightClass} w-full bg-gradient-to-br from-[#2F3A55] via-[#5C6B8A] to-[#2F3A55] flex flex-col items-center justify-center p-6 text-center text-[#F5F6F3]`}
        >
          <HeartPulse className="w-10 h-10 mb-2 opacity-85" aria-hidden="true" />
          <p className="text-sm font-semibold">{poster.title}</p>
        </div>
      );
    }

    return (
      <img
        src={poster.imageUrl}
        alt={poster.imageAlt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailedImages((prev) => ({ ...prev, [poster.id]: true }))}
        className={`${heightClass} w-full object-cover object-center`}
      />
    );
  };

  const renderFullLightboxSheet = (poster: CampaignPosterItem) => {
    const isNavyHeader =
      poster.layoutVariant === 'threshold' ||
      poster.layoutVariant === 'medication-guard' ||
      poster.layoutVariant === 'emergency-signs';

    return (
      <article className="flex flex-col rounded-3xl overflow-hidden border border-[#2F3A55]/14 dark:border-white/15 bg-white dark:bg-[#161E2E] shadow-[0_28px_70px_-20px_rgba(47,58,85,0.45)]">
        <div
          className={`px-6 pt-5 pb-4 border-b border-[#2F3A55]/10 dark:border-white/10 ${
            isNavyHeader
              ? 'bg-[#2F3A55] dark:bg-[#0E1420] text-[#F5F6F3]'
              : 'bg-[#E7E2DE]/85 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7]'
          }`}
        >
          <p
            className={`text-xs font-medium ${
              isNavyHeader
                ? 'text-[#E7E2DE]/85'
                : 'text-[#5C6B8A] dark:text-[#8DA5D1]'
            }`}
          >
            {poster.editionLabel}
          </p>
          <h3 className="mt-1 text-2xl font-bold leading-snug">{poster.title}</h3>
          <p
            className={`mt-1 text-sm ${
              isNavyHeader
                ? 'text-[#E7E2DE]/90'
                : 'text-[#6E6F73] dark:text-[#A6B2C7]'
            }`}
          >
            {poster.subtitle}
          </p>
        </div>

        <div className="p-5 bg-[#F5F6F3] dark:bg-[#1E293D]/60 space-y-3.5">
          <div className="rounded-2xl overflow-hidden border border-[#2F3A55]/10 dark:border-white/10 bg-[#E7E2DE]/40 dark:bg-[#0E1420]">
            {renderArtwork(poster, 'h-[280px] sm:h-[360px]')}
          </div>
          <div className="grid grid-cols-1 min-[400px]:grid-cols-3 gap-2">
            {poster.diagramMetrics.map((m, idx) => {
              const highlightCell =
                (poster.layoutVariant === 'threshold' && idx === poster.diagramMetrics.length - 1) ||
                (poster.layoutVariant === 'emergency-signs' && idx === 0);
              return (
                <div
                  key={m.label}
                  className={`rounded-xl px-2.5 py-2 border text-center min-w-0 ${
                    highlightCell
                      ? 'bg-[#2F3A55] dark:bg-[#0E1420] text-[#F5F6F3] border-[#2F3A55] dark:border-[#8DA5D1]/40'
                      : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] border-[#2F3A55]/10 dark:border-white/10'
                  }`}
                >
                  <p
                    className={`text-[0.6875rem] leading-tight break-words ${
                      highlightCell
                        ? 'text-[#E7E2DE]/85'
                        : 'text-[#6E6F73] dark:text-[#A6B2C7]'
                    }`}
                  >
                    {m.label}
                  </p>
                  <p className="text-sm font-bold tabular-nums leading-tight break-words mt-0.5">{m.value}</p>
                  <p
                    className={`text-[0.6875rem] leading-tight break-words mt-0.5 ${
                      highlightCell
                        ? 'text-[#E7E2DE]/80'
                        : 'text-[#5C6B8A] dark:text-[#8DA5D1]'
                    }`}
                  >
                    {m.caption}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-4 bg-white dark:bg-[#161E2E] space-y-2.5">
          {poster.highlights.map((item, idx) => (
            <div
              key={item.heading}
              className={`flex items-start gap-3 ${
                idx < poster.highlights.length - 1
                  ? 'pb-2.5 border-b border-[#2F3A55]/8 dark:border-white/10'
                  : ''
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-7 h-7 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                  idx % 2 === 0
                    ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                    : 'bg-[#5C6B8A] text-white'
                }`}
              >
                {getHighlightIcon(item.heading, idx)}
              </span>
              <div>
                <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                  {item.heading}
                </p>
                <p className="text-xs sm:text-[0.8125rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed">
                  {item.text}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="px-6 py-3.5 bg-[#E7E2DE]/50 dark:bg-[#1E293D] border-t border-[#2F3A55]/10 dark:border-white/10">
          <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">
            Sumber:{' '}
            {poster.references
              .map((r) => `${r.institutionOrAuthor.split('(')[0].trim()} (${r.year})`)
              .join(' · ')}
          </p>
        </div>
      </article>
    );
  };

  if (!activePoster) return null;

  const content = (
    <div id={embedded ? 'poster-edukasi' : undefined} className="space-y-4">
      {/* Compact Header */}
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-[#5C6B8A] dark:text-[#8DA5D1] uppercase flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Kampanye Visual</span>
          </p>
          <h2
            id="poster-edukasi-heading"
            className="font-display text-[1.5rem] sm:text-[1.75rem] font-semibold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight"
          >
            Poster Edukasi
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums mr-1">
            {activeIndex + 1} / {posters.length}
          </span>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Poster sebelumnya"
            className="w-9 h-9 rounded-full bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-white/15 hover:bg-[#E7E2DE]/70 dark:hover:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Poster berikutnya"
            className="w-9 h-9 rounded-full bg-[#2F3A55] dark:bg-[#8DA5D1] hover:bg-[#5C6B8A] dark:hover:bg-[#A6BAE0] text-[#F5F6F3] dark:text-[#0E1420] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {downloadMsg && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-[#2F3A55] dark:bg-[#161E2E] text-[#F5F6F3] px-3.5 py-2 text-xs font-medium flex items-center justify-between gap-3 border border-white/10"
        >
          <span>{downloadMsg}</span>
          <button
            type="button"
            onClick={() => setDownloadMsg(null)}
            className="text-[#E7E2DE] hover:text-white min-h-[28px] px-1 cursor-pointer"
            aria-label="Tutup pemberitahuan"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Interactive Stacked Card Deck (One-Click Shuffle, Inspired by Attached Deck Motion) */}
      <div className="relative mx-auto max-w-[430px] pt-3 pb-4 px-3">
        {/* Back Card Layer 2 (Left tilt) */}
        {prevPoster && posters.length > 2 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-2 bottom-5 rounded-[28px] bg-[#5C6B8A]/35 dark:bg-[#1E293D]/80 border border-[#2F3A55]/12 dark:border-white/10 -rotate-5 scale-[0.94] blur-[0.4px] transition-transform duration-300"
          />
        )}

        {/* Back Card Layer 1 (Right tilt) */}
        {nextPoster && posters.length > 1 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-2.5 bottom-4 rounded-[28px] bg-[#2F3A55]/55 dark:bg-[#24324A] border border-[#2F3A55]/18 dark:border-white/12 rotate-4 scale-[0.97] transition-transform duration-300 overflow-hidden shadow-lg"
          >
            <p className="px-5 pt-4 text-[0.6875rem] font-semibold uppercase tracking-wider text-white/60 truncate">
              Berikutnya · {nextPoster.title}
            </p>
          </div>
        )}

        {/* Front Interactive Card */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.article
            key={activePoster.id}
            initial={{ opacity: 0.01, x: direction * 26, rotate: direction * 2.5, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
            exit={{ opacity: 0.01, x: direction * -26, rotate: direction * -2.5, scale: 0.96 }}
            transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
            aria-label={activePoster.title}
            className="relative z-10 rounded-[28px] bg-gradient-to-b from-[#232D44] via-[#2A3652] to-[#1D2538] dark:from-[#161E2E] dark:to-[#111827] text-[#F5F6F3] p-4 sm:p-5 border border-[#DCE6F7]/20 shadow-[0_24px_50px_-18px_rgba(20,29,48,0.55)] space-y-3.5"
          >
            {/* Top Utility Row: Icon left + Expand circular button right */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-full bg-white/12 border border-white/15 flex items-center justify-center text-[#DCE6F7] shrink-0">
                  {getPosterTopicIcon(activePoster.layoutVariant)}
                </span>
                <span className="text-[0.6875rem] font-medium text-[#C7D6EE] truncate">
                  {activePoster.editionLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setPreviewPoster(activePoster)}
                aria-label={`Buka pratinjau penuh ${activePoster.title}`}
                className="w-8 h-8 rounded-full bg-[#DCE6F7] hover:bg-white text-[#232D44] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Card Title */}
            <h3 className="font-display text-[1.375rem] sm:text-[1.5rem] font-semibold leading-[1.15] text-center text-white px-2">
              {activePoster.title}
            </h3>

            {/* Clickable Editorial Illustration Frame -> Click advances deck cleanly */}
            <button
              type="button"
              onClick={handleNext}
              aria-label={`Ganti ke poster berikutnya (${nextPoster?.title || ''})`}
              className="group relative block w-full rounded-2xl overflow-hidden border border-white/14 bg-[#E7E2DE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DCE6F7] cursor-pointer"
            >
              {renderArtwork(activePoster, 'h-[210px] sm:h-[235px]')}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#192235]/88 via-[#192235]/35 to-transparent"
              />

              {/* Single Clean Metric Callout Centered at Bottom of Visual */}
              {activePoster.diagramMetrics[0] && (
                <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-center">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#192235]/85 backdrop-blur-xs border border-white/18 text-[0.6875rem] font-semibold text-[#F5F6F3] tabular-nums">
                    <span>{activePoster.diagramMetrics[activePoster.diagramMetrics.length - 1].label}:</span>
                    <span className="text-[#DCE6F7]">
                      {activePoster.diagramMetrics[activePoster.diagramMetrics.length - 1].value}{' '}
                      {activePoster.diagramMetrics[activePoster.diagramMetrics.length - 1].caption}
                    </span>
                  </span>
                </div>
              )}
            </button>

            {/* Concise 2-Line Summary */}
            <p className="text-xs leading-relaxed text-[#E7E2DE]/90 text-center line-clamp-2 px-1">
              {activePoster.subtitle}
            </p>

            {/* Compact Single-Row Controls */}
            <div className="pt-1 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {posters.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setDirection(idx >= activeIndex ? 1 : -1);
                      setActiveIndex(idx);
                    }}
                    aria-label={`Pilih poster ${idx + 1}: ${p.title}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activeIndex
                        ? 'w-5 bg-[#DCE6F7]'
                        : 'w-2 bg-white/30 hover:bg-white/55'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewPoster(activePoster)}
                  className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-xl bg-white/10 hover:bg-white/20 text-[#F5F6F3] text-xs font-semibold cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Lihat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetailPoster(activePoster)}
                  className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-xl bg-white/10 hover:bg-white/20 text-[#F5F6F3] text-xs font-semibold cursor-pointer"
                >
                  <BookOpenText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Detail</span>
                </button>
                <button
                  type="button"
                  disabled={downloadingId === activePoster.id}
                  onClick={() => handleDownload(activePoster)}
                  aria-label={`Unduh ${activePoster.title} sebagai PNG`}
                  className="inline-flex items-center gap-1 px-3 min-h-[34px] rounded-xl bg-[#F5F6F3] hover:bg-white text-[#232D44] text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {downloadingId === activePoster.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>PNG</span>
                </button>
              </div>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>
    </div>
  );

  return (
    <>
      {embedded ? (
        content
      ) : (
        <section
          id="poster-edukasi"
          aria-labelledby="poster-edukasi-heading"
          className="py-6 md:py-8 bg-[#E7E2DE]/45 dark:bg-[#131A29] border-y border-[#2F3A55]/10 dark:border-white/10"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6">{content}</div>
        </section>
      )}

      {/* Modal 1: Poster Lightbox Preview */}
      {previewPoster && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="poster-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#2F3A55]/60 dark:bg-black/75 backdrop-blur-xs overflow-y-auto"
          onClick={() => setPreviewPoster(null)}
        >
          <div
            className="w-full max-w-2xl my-auto space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-white dark:bg-[#161E2E] px-4 py-3 border border-[#2F3A55]/15 dark:border-white/15">
              <div className="min-w-0">
                <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] font-medium truncate">
                  {previewPoster.editionLabel}
                </p>
                <h3 id="poster-preview-title" className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                  Pratinjau Poster Kampanye
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                <button
                  type="button"
                  disabled={downloadingId === previewPoster.id}
                  onClick={() => handleDownload(previewPoster)}
                  className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] hover:bg-[#5C6B8A] text-white dark:text-[#0E1420] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Unduh PNG</span>
                </button>
                <button
                  ref={modalCloseBtnRef}
                  type="button"
                  onClick={() => setPreviewPoster(null)}
                  className="w-11 h-11 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center cursor-pointer"
                  aria-label="Tutup pratinjau poster"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="max-h-[82vh] overflow-y-auto rounded-3xl">
              {renderFullLightboxSheet(previewPoster)}
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Full Clinical Information & References */}
      {detailPoster && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="poster-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/55 dark:bg-black/75 backdrop-blur-xs"
          onClick={() => setDetailPoster(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-white dark:bg-[#161E2E] rounded-3xl p-6 sm:p-8 shadow-[0_24px_60px_-15px_rgba(47,58,85,0.3)] border border-[#2F3A55]/12 dark:border-white/15 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#2F3A55]/10 dark:border-white/10 pb-4">
              <div>
                <p className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                  {detailPoster.editionLabel}
                </p>
                <h3
                  id="poster-detail-title"
                  className="text-xl sm:text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] mt-1"
                >
                  {detailPoster.title}
                </h3>
              </div>
              <button
                ref={modalCloseBtnRef}
                type="button"
                onClick={() => setDetailPoster(null)}
                className="w-11 h-11 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Tutup informasi lengkap poster"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {detailPoster.fullExplanation.map((paragraph, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-[#F5F6F3]/85 dark:bg-[#1E293D]/80 border border-[#2F3A55]/10 dark:border-white/10 p-4 flex items-start gap-3"
                >
                  <span
                    aria-hidden="true"
                    className="w-7 h-7 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-white/10 text-[#2F3A55] dark:text-[#DCE6F7] flex items-center justify-center shrink-0 mt-0.5"
                  >
                    {getHighlightIcon(detailPoster.title, i)}
                  </span>
                  <p className="text-[0.96875rem] leading-relaxed text-[#2F3A55] dark:text-[#EBF0F7]">
                    {paragraph}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-[#E7E2DE]/40 dark:bg-[#1E293D] p-5 border border-[#2F3A55]/10 dark:border-white/10 space-y-3">
              <h4 className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2F3A55] dark:text-[#8DA5D1]" aria-hidden="true" />
                <span>Langkah Praktis yang Disarankan</span>
              </h4>
              <ul className="space-y-2.5">
                {detailPoster.practicalChecklist.map((step) => (
                  <li key={step} className="flex items-start gap-2.5 text-sm text-[#2F3A55]/85 dark:text-[#DCE6F7]">
                    <CheckCircle2
                      className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#2F3A55]/10 dark:border-white/10 pt-4 space-y-2">
              <h4 className="text-xs font-bold text-[#5C6B8A] dark:text-[#8DA5D1] uppercase tracking-wide">
                Sumber Referensi Kesehatan
              </h4>
              <ul className="space-y-2">
                {detailPoster.references.map((ref) => (
                  <li key={ref.id} className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                      {ref.institutionOrAuthor}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {ref.title} ({ref.year})
                    </span>
                    {ref.urlOrDoi && (
                      <a
                        href={ref.urlOrDoi}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#5C6B8A] dark:text-[#8DA5D1] hover:text-[#2F3A55] dark:hover:text-white underline underline-offset-2"
                      >
                        <span>Tautan</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleDownload(detailPoster)}
                className="inline-flex items-center gap-2 px-5 min-h-[48px] rounded-2xl border border-[#2F3A55]/25 dark:border-white/15 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#F5F6F3] dark:hover:bg-[#1E293D] text-sm font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Unduh Poster PNG</span>
              </button>
              <button
                type="button"
                onClick={() => setDetailPoster(null)}
                className="px-6 min-h-[48px] rounded-2xl bg-[#2F3A55] dark:bg-[#8DA5D1] hover:bg-[#5C6B8A] text-white dark:text-[#0E1420] text-sm font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
