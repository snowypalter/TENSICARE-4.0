import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Gauge,
  HeartPulse,
  Newspaper,
  Pill,
  ShieldCheck,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import type { HealthArticle } from '../types';

interface HealthArticlesSectionProps {
  articles: HealthArticle[];
  onStartModules: () => void;
  embedded?: boolean;
}

const CATEGORIES = [
  'Semua',
  'Dasar Hipertensi',
  'Gaya Hidup',
  'Kepatuhan Obat',
  'Pengukuran Tensi',
] as const;

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

function getCategoryIcon(category: string): React.ReactNode {
  switch (category) {
    case 'Dasar Hipertensi':
      return <HeartPulse className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case 'Gaya Hidup':
      return <Utensils className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case 'Kepatuhan Obat':
      return <Pill className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case 'Pengukuran Tensi':
      return <Gauge className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    default:
      return <Newspaper className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
}

export const HealthArticlesSection: React.FC<HealthArticlesSectionProps> = ({
  articles,
  onStartModules,
  embedded = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [deckIndex, setDeckIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [activeArticle, setActiveArticle] = useState<HealthArticle | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const lastFocusRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (activeArticle) {
      lastFocusRef.current = document.activeElement as HTMLElement | null;
      setTimeout(() => closeBtnRef.current?.focus(), 0);
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setActiveArticle(null);
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    } else if (lastFocusRef.current) {
      lastFocusRef.current.focus();
      lastFocusRef.current = null;
    }
  }, [activeArticle]);

  const visibleArticles = useMemo(() => {
    if (selectedCategory === 'Semua') return articles;
    return articles.filter((a) => a.category === selectedCategory);
  }, [articles, selectedCategory]);

  useEffect(() => {
    setDeckIndex(0);
  }, [selectedCategory, articles.length]);

  const safeIdx = visibleArticles.length > 0 ? deckIndex % visibleArticles.length : 0;
  const currentCard = visibleArticles[safeIdx] || null;
  const nextCard =
    visibleArticles.length > 1
      ? visibleArticles[(safeIdx + 1) % visibleArticles.length]
      : null;

  const handleNext = () => {
    if (visibleArticles.length <= 1) return;
    setDirection(1);
    setDeckIndex((prev) => (prev + 1) % visibleArticles.length);
  };

  const handlePrev = () => {
    if (visibleArticles.length <= 1) return;
    setDirection(-1);
    setDeckIndex((prev) => (prev - 1 + visibleArticles.length) % visibleArticles.length);
  };

  const renderThumb = (article: HealthArticle, sizeClass: string) => {
    if (failedImages[article.id] || !article.imageUrl) {
      return (
        <div
          className={`${sizeClass} w-full bg-gradient-to-br from-[#2F3A55] to-[#5C6B8A] flex items-center justify-center p-3 text-white`}
        >
          <HeartPulse className="w-7 h-7 opacity-85" aria-hidden="true" />
        </div>
      );
    }

    return (
      <img
        src={article.imageUrl}
        alt={article.imageAlt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailedImages((prev) => ({ ...prev, [article.id]: true }))}
        className={`${sizeClass} w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]`}
      />
    );
  };

  const content = (
    <div id={embedded ? 'artikel-kesehatan' : undefined} className="space-y-3.5">
      {/* Compact Header + Prev/Next */}
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-[#5C6B8A] dark:text-[#8DA5D1] uppercase flex items-center gap-1.5">
            <Newspaper className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Bacaan Klinis</span>
          </p>
          <h2
            id="artikel-kesehatan-heading"
            className="font-display text-[1.5rem] sm:text-[1.75rem] font-semibold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight"
          >
            Artikel Kesehatan
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {visibleArticles.length > 0 && (
            <span className="text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums mr-1">
              {safeIdx + 1} / {visibleArticles.length}
            </span>
          )}
          <button
            type="button"
            onClick={handlePrev}
            disabled={visibleArticles.length <= 1}
            aria-label="Artikel sebelumnya"
            className="w-9 h-9 rounded-full bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-white/15 hover:bg-[#E7E2DE]/70 dark:hover:bg-[#1E293D] disabled:opacity-40 text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={visibleArticles.length <= 1}
            aria-label="Artikel berikutnya"
            className="w-9 h-9 rounded-full bg-[#2F3A55] dark:bg-[#8DA5D1] hover:bg-[#5C6B8A] dark:hover:bg-[#A6BAE0] disabled:opacity-40 text-[#F5F6F3] dark:text-[#0E1420] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Compact Single-Line Category Tabs */}
      <div
        role="tablist"
        aria-label="Filter kategori artikel"
        className="flex items-center gap-1 p-1 rounded-2xl bg-[#E7E2DE]/70 dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-white/12 overflow-x-auto max-w-full"
      >
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          const shortLabel =
            cat === 'Dasar Hipertensi'
              ? 'Dasar'
              : cat === 'Kepatuhan Obat'
                ? 'Obat'
                : cat === 'Pengukuran Tensi'
                  ? 'Tensi'
                  : cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[34px] rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420]'
                  : 'text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-white/80 dark:hover:bg-[#1E293D]'
              }`}
            >
              {getCategoryIcon(cat)}
              <span>{shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Stacked Interactive Article Card Deck */}
      {!currentCard ? (
        <div className="rounded-3xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-white/12 p-6 text-center space-y-2">
          <BookOpen className="w-7 h-7 text-[#5C6B8A] dark:text-[#8DA5D1] mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
            Belum ada artikel pada kategori ini.
          </p>
          <button
            type="button"
            onClick={() => setSelectedCategory('Semua')}
            className="inline-flex items-center px-4 min-h-[38px] rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] text-xs font-semibold cursor-pointer"
          >
            Tampilkan Semua
          </button>
        </div>
      ) : (
        <div className="relative mx-auto max-w-[430px] pt-2 pb-4 px-3">
          {/* Layered Background Cards */}
          {visibleArticles.length > 2 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-1.5 bottom-5 rounded-[28px] bg-[#E7E2DE] dark:bg-[#1E293D] border border-[#2F3A55]/12 dark:border-white/10 -rotate-4 scale-[0.94]"
            />
          )}

          {nextCard && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-2 bottom-4 rounded-[28px] bg-white/90 dark:bg-[#1C273B] border border-[#2F3A55]/14 dark:border-white/12 rotate-4 scale-[0.97] shadow-md overflow-hidden"
            >
              <p className="px-5 pt-3.5 text-[0.6875rem] font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] truncate">
                Selanjutnya · {nextCard.title}
              </p>
            </div>
          )}

          {/* Active Interactive Front Article Card */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.article
              key={`${selectedCategory}-${currentCard.id}`}
              initial={{ opacity: 0.01, x: direction * 26, rotate: direction * 2.5, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
              exit={{ opacity: 0.01, x: direction * -26, rotate: direction * -2.5, scale: 0.96 }}
              transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
              aria-label={currentCard.title}
              className="relative z-10 rounded-[28px] bg-white dark:bg-[#161E2E] p-4 sm:p-5 border border-[#2F3A55]/14 dark:border-white/15 shadow-[0_22px_48px_-18px_rgba(47,58,85,0.22)] space-y-3.5"
            >
              {/* Top Row: Category Icon + Unboxed Metadata & Top-Right Read Button */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/12 dark:border-white/15 text-[#2F3A55] dark:text-[#DCE6F7] flex items-center justify-center shrink-0">
                    {getCategoryIcon(currentCard.category)}
                  </span>
                  <div className="text-[0.6875rem] text-[#5C6B8A] dark:text-[#8DA5D1] font-semibold truncate">
                    <span>{currentCard.category}</span>
                    <span aria-hidden="true" className="mx-1.5 text-[#6E6F73]">
                      ·
                    </span>
                    <span className="font-normal text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums">
                      {currentCard.readTimeMinutes} mnt
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveArticle(currentCard)}
                  aria-label={`Baca artikel lengkap ${currentCard.title}`}
                  className="w-8 h-8 rounded-full bg-[#2F3A55] dark:bg-[#8DA5D1] hover:bg-[#5C6B8A] text-[#F5F6F3] dark:text-[#0E1420] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Article Headline */}
              <h3 className="font-display text-[1.3125rem] sm:text-[1.4375rem] font-semibold leading-[1.18] text-center text-[#2F3A55] dark:text-[#EBF0F7] px-1 line-clamp-2 min-h-[52px] flex items-center justify-center">
                {currentCard.title}
              </h3>

              {/* Clickable Artwork Frame -> Advances Deck on Tap */}
              <button
                type="button"
                onClick={handleNext}
                aria-label={`Ganti ke artikel berikutnya (${nextCard?.title || currentCard.title})`}
                className="group relative block w-full rounded-2xl overflow-hidden border border-[#2F3A55]/10 dark:border-white/12 bg-[#E7E2DE]/40 dark:bg-[#1E293D] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5C6B8A]"
              >
                {renderThumb(currentCard, 'h-[195px] sm:h-[220px]')}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#192235]/80 via-[#192235]/25 to-transparent"
                />
                {currentCard.keyPoints[0] && (
                  <div className="absolute bottom-2.5 inset-x-3 flex justify-center">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#192235]/82 backdrop-blur-xs border border-white/15 text-[0.6875rem] font-medium text-[#F5F6F3] max-w-full truncate">
                      <CheckCircle2 className="w-3 h-3 text-[#DCE6F7] shrink-0" aria-hidden="true" />
                      <span className="truncate">{currentCard.keyPoints[0]}</span>
                    </span>
                  </div>
                )}
              </button>

              {/* Concise 2-line Summary */}
              <p className="text-xs leading-relaxed text-[#6E6F73] dark:text-[#A6B2C7] text-center line-clamp-2 px-1">
                {currentCard.summary}
              </p>

              {/* Bottom Deck Dots + Primary Read Button */}
              <div className="pt-1 border-t border-[#2F3A55]/10 dark:border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {visibleArticles.map((art, idx) => (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => {
                        setDirection(idx >= safeIdx ? 1 : -1);
                        setDeckIndex(idx);
                      }}
                      aria-label={`Pilih artikel ${idx + 1}: ${art.title}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === safeIdx
                          ? 'w-5 bg-[#2F3A55] dark:bg-[#8DA5D1]'
                          : 'w-2 bg-[#2F3A55]/20 dark:bg-white/25 hover:bg-[#5C6B8A]'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden sm:inline-flex items-center gap-1 text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7] max-w-[130px] truncate">
                    <ShieldCheck className="w-3 h-3 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {currentCard.references[0]?.institutionOrAuthor.split('(')[0].trim() ||
                        'Klinis'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveArticle(currentCard)}
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] hover:bg-[#5C6B8A] dark:hover:bg-[#A6BAE0] text-[#F5F6F3] dark:text-[#0E1420] text-xs font-semibold cursor-pointer"
                  >
                    <span>Baca Artikel</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.article>
          </AnimatePresence>
        </div>
      )}
    </div>
  );

  return (
    <>
      {embedded ? (
        content
      ) : (
        <section
          id="artikel-kesehatan"
          aria-labelledby="artikel-kesehatan-heading"
          className="py-6 md:py-8 bg-[#F5F6F3] dark:bg-[#0E1420]"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6">{content}</div>
        </section>
      )}

      {/* Comfortable Long-Form Article Reader Modal */}
      {activeArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="article-reader-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/55 dark:bg-black/75 backdrop-blur-xs"
          onClick={() => setActiveArticle(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#161E2E] rounded-3xl shadow-[0_24px_64px_-18px_rgba(47,58,85,0.34)] border border-[#2F3A55]/12 dark:border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#161E2E]/95 backdrop-blur-xs border-b border-[#2F3A55]/10 dark:border-white/10 px-6 sm:px-8 py-4 flex items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C6B8A] dark:text-[#8DA5D1] font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  {getCategoryIcon(activeArticle.category)}
                  <span>{activeArticle.category}</span>
                </span>
                <span aria-hidden="true" className="text-[#6E6F73] dark:text-[#A6B2C7]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-[#6E6F73] dark:text-[#A6B2C7] font-normal tabular-nums">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Estimasi {activeArticle.readTimeMinutes} menit baca</span>
                </span>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => setActiveArticle(null)}
                className="w-11 h-11 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Tutup jendela artikel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 sm:px-8 pt-6">
              <div className="rounded-2xl overflow-hidden border border-[#2F3A55]/10 dark:border-white/10 bg-[#E7E2DE]/40 dark:bg-[#0E1420]">
                {renderThumb(activeArticle, 'h-[200px] sm:h-[260px]')}
              </div>
            </div>

            <div className="px-6 sm:px-8 py-6 max-w-prose mx-auto space-y-6">
              <div className="space-y-3 border-b border-[#2F3A55]/10 dark:border-white/10 pb-5">
                <h3
                  id="article-reader-title"
                  className="font-display text-2xl sm:text-[1.875rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug"
                >
                  {activeArticle.title}
                </h3>
                <p className="text-[1rem] text-[#5C6B8A] dark:text-[#8DA5D1] leading-relaxed font-medium">
                  {activeArticle.summary}
                </p>
              </div>

              <div className="space-y-3">
                {activeArticle.content.map((para, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#F5F6F3]/85 dark:bg-[#1E293D]/80 border border-[#2F3A55]/10 dark:border-white/10 p-4 flex items-start gap-3"
                  >
                    <span
                      aria-hidden="true"
                      className="w-7 h-7 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-white/10 text-[#2F3A55] dark:text-[#DCE6F7] flex items-center justify-center shrink-0 mt-0.5"
                    >
                      {idx === 0 ? (
                        <BookOpenCheck className="w-4 h-4" />
                      ) : (
                        getCategoryIcon(activeArticle.category)
                      )}
                    </span>
                    <p className="text-[0.96875rem] sm:text-[1.03125rem] leading-[1.7] text-[#2F3A55] dark:text-[#EBF0F7]">
                      {para}
                    </p>
                  </div>
                ))}
              </div>

              {activeArticle.keyPoints.length > 0 && (
                <div className="rounded-2xl bg-[#E7E2DE]/45 dark:bg-[#1E293D] p-5 border border-[#2F3A55]/10 dark:border-white/10 space-y-3">
                  <h4 className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#2F3A55] dark:text-[#8DA5D1]" aria-hidden="true" />
                    <span>Poin Penting untuk Diingat</span>
                  </h4>
                  <ul className="space-y-2">
                    {activeArticle.keyPoints.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-sm text-[#2F3A55]/85 dark:text-[#DCE6F7]">
                        <CheckCircle2
                          className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeArticle.references.length > 0 && (
                <div className="border-t border-[#2F3A55]/10 dark:border-white/10 pt-5 space-y-2.5">
                  <h4 className="text-xs font-bold text-[#5C6B8A] dark:text-[#8DA5D1] uppercase tracking-wider">
                    Sumber Bacaan &amp; Referensi Resmi
                  </h4>
                  <ul className="space-y-2">
                    {activeArticle.references.map((ref) => (
                      <li
                        key={ref.id}
                        className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] flex flex-wrap items-center gap-1.5"
                      >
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
                            <span>Sumber</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#2F3A55]/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setActiveArticle(null);
                    onStartModules();
                  }}
                  className="inline-flex items-center gap-2 px-5 min-h-[48px] rounded-2xl bg-[#2F3A55] dark:bg-[#8DA5D1] hover:bg-[#5C6B8A] text-white dark:text-[#0E1420] text-sm font-semibold cursor-pointer"
                >
                  <span>Lanjut ke Modul Edukasi</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="px-5 min-h-[48px] rounded-2xl border border-[#2F3A55]/20 dark:border-white/15 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#F5F6F3] dark:hover:bg-[#1E293D] text-sm font-semibold cursor-pointer"
                >
                  Tutup Artikel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
