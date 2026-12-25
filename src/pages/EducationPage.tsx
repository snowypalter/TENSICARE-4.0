import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  BookOpen,
  HeartPulse,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Stethoscope,
  Check,
  ExternalLink,
  Download,
  FileText,
  Eye,
  X,
  Search,
  Activity,
  Gauge,
  Utensils,
  Pill,
  Clock,
  BookOpenCheck,
  BookMarked,
  Siren,
  Square,
  Volume2,
  Star,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  ScrollText,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';
import type { EducationModule, ReferenceBookChunk } from '../types';
import { ArterialPulseAccent } from '../components/VascularMotionArt';
import {
  getModuleBookEnrichment,
  type IllustratedFigure,
} from '../data/educationBookEnrichment';
import {
  isSpeechSupported,
  stopSpeech,
  subscribeSpeechStatus,
  toggleIndonesianSpeech,
} from '../utils/speechReader';

interface ReferenceBookMeta {
  id: string;
  title: string;
  authorOrPublisher: string;
  year: number;
  category: string;
  description: string;
  fileName: string;
  pageCount: number;
  activeForAi: boolean;
  showAsReference: boolean;
  usedAsModuleBasis?: boolean;
}

interface ReferenceBookReaderData extends ReferenceBookMeta {
  chunks: ReferenceBookChunk[];
}

interface QuizScoreSummary {
  score: number;
  total: number;
  passed: boolean;
  answeredAt: string;
}

interface QuizQuestionResult {
  questionId: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

interface EducationPageProps {
  token: string | null;
  onOpenLogin?: () => void;
  onOpenSurvey?: () => void;
}

const GUEST_EDU_PROGRESS_KEY = 'tensicare_guest_edu_progress';

function readGuestEduProgress(): {
  completedModules: string[];
  moduleQuizScores: Record<string, QuizScoreSummary>;
} {
  try {
    const raw = localStorage.getItem(GUEST_EDU_PROGRESS_KEY);
    if (!raw) return { completedModules: [], moduleQuizScores: {} };
    const parsed = JSON.parse(raw);
    return {
      completedModules: Array.isArray(parsed?.completedModules) ? parsed.completedModules : [],
      moduleQuizScores:
        parsed?.moduleQuizScores && typeof parsed.moduleQuizScores === 'object'
          ? parsed.moduleQuizScores
          : {},
    };
  } catch {
    return { completedModules: [], moduleQuizScores: {} };
  }
}

function writeGuestEduProgress(
  completedModules: string[],
  moduleQuizScores: Record<string, QuizScoreSummary>
): void {
  try {
    localStorage.setItem(
      GUEST_EDU_PROGRESS_KEY,
      JSON.stringify({ completedModules, moduleQuizScores })
    );
  } catch {
    // Ignore storage error
  }
}

const EASE_BOOK: [number, number, number, number] = [0.22, 1, 0.36, 1];

const MODULE_ICONS = [
  <HeartPulse className="w-4 h-4 shrink-0" />,
  <Activity className="w-4 h-4 shrink-0" />,
  <AlertTriangle className="w-4 h-4 shrink-0" />,
  <Gauge className="w-4 h-4 shrink-0" />,
  <Utensils className="w-4 h-4 shrink-0" />,
  <Pill className="w-4 h-4 shrink-0" />,
  <Clock className="w-4 h-4 shrink-0" />,
  <ShieldCheck className="w-4 h-4 shrink-0" />,
];

function getParagraphTopic(paragraph: string, idx: number): {
  icon: React.ReactNode;
  topicHint: string;
} {
  const lower = paragraph.toLowerCase();

  if (
    lower.includes('igd') ||
    lower.includes('darurat') ||
    lower.includes('angioedema') ||
    lower.includes('stroke') ||
    lower.includes('nyeri dada')
  ) {
    return {
      icon: <Siren className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
      topicHint: 'Kewaspadaan Medis',
    };
  }
  if (lower.includes('obat') || lower.includes('dosis') || lower.includes('apoteker') || lower.includes('oains')) {
    return {
      icon: <Pill className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
      topicHint: 'Keamanan Terapi Obat',
    };
  }
  if (lower.includes('garam') || lower.includes('sayur') || lower.includes('dash') || lower.includes('cerdik')) {
    return {
      icon: <Utensils className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />,
      topicHint: 'Pola Makan & Gaya Hidup',
    };
  }
  if (lower.includes('manset') || lower.includes('menit') || lower.includes('posisi') || lower.includes('kafein')) {
    return {
      icon: <Clock className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />,
      topicHint: 'Prosedur & Waktu Ukur',
    };
  }
  if (lower.includes('sistolik') || lower.includes('diastolik') || lower.includes('mmhg') || lower.includes('jantung')) {
    return {
      icon: <HeartPulse className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
      topicHint: 'Fisiologi & Klasifikasi',
    };
  }
  if (lower.includes('risiko') || lower.includes('usia') || lower.includes('merokok') || lower.includes('keluarga')) {
    return {
      icon: <Activity className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />,
      topicHint: 'Faktor Risiko',
    };
  }

  return {
    icon: <BookOpenCheck className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
    topicHint: `Bagian ${String(idx + 1).padStart(2, '0')}`,
  };
}

interface IllustratedMediaFrameProps {
  figure: IllustratedFigure;
  failedImages: Record<string, boolean>;
  onImageError: (url: string) => void;
  onZoom: (figure: IllustratedFigure) => void;
  aspectClass?: string;
}

const IllustratedMediaFrame: React.FC<IllustratedMediaFrameProps> = ({
  figure,
  failedImages,
  onImageError,
  onZoom,
  aspectClass = 'aspect-[4/3]',
}) => {
  const isBroken = Boolean(failedImages[figure.imageUrl]);
  return (
    <figure className="space-y-2.5">
      <button
        type="button"
        onClick={() => !isBroken && onZoom(figure)}
        disabled={isBroken}
        aria-label={`Perbesar ${figure.figureCode}: ${figure.imageAlt}`}
        className={`group relative w-full ${aspectClass} rounded-2xl overflow-hidden bg-gradient-to-br from-[#E7E2DE] via-[#F5F6F3] to-[#DCE6F7]/60 dark:from-[#1E293D] dark:via-[#161E2E] dark:to-[#24324B] border border-[#2F3A55]/12 dark:border-white/12 text-left block ${
          isBroken ? 'cursor-default' : 'cursor-zoom-in'
        }`}
      >
        {isBroken ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-2 text-[#5C6B8A] dark:text-[#8DA5D1]">
            <BookOpen className="w-8 h-8" aria-hidden="true" />
            <span className="text-xs font-medium">{figure.figureCode}</span>
          </div>
        ) : (
          <>
            <img
              src={figure.imageUrl}
              alt={figure.imageAlt}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => onImageError(figure.imageUrl)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <span className="absolute bottom-3 right-3 px-2.5 py-1.5 rounded-lg bg-[#192236]/75 text-white text-[0.6875rem] font-medium inline-flex items-center gap-1.5 backdrop-blur-xs opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Perbesar</span>
            </span>
          </>
        )}
      </button>
      <figcaption className="space-y-0.5 px-0.5">
        <p className="text-xs leading-relaxed text-[#2F3A55]/85 dark:text-[#DCE6F7]/90">
          <strong className="font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
            {figure.figureCode}.
          </strong>{' '}
          {figure.caption}
        </p>
        <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">
          Sumber ilustrasi &amp; acuan: {figure.sourceBook}
        </p>
      </figcaption>
    </figure>
  );
};

export const EducationPage: React.FC<EducationPageProps> = ({
  token,
  onOpenLogin,
  onOpenSurvey,
}) => {
  const isGuest = !token;
  const [modules, setModules] = useState<EducationModule[]>([]);
  const [completedModules, setCompletedModules] = useState<string[]>([]);
  const [moduleQuizScores, setModuleQuizScores] = useState<Record<string, QuizScoreSummary>>({});
  const [referenceBooks, setReferenceBooks] = useState<ReferenceBookMeta[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activePage, setActivePage] = useState(0); // 0 = Cover, 1..N = Content, N+1 = Summary/Sources/Quiz
  const [flipDirection, setFlipDirection] = useState<1 | -1>(1);
  const [readingMode, setReadingMode] = useState<'book' | 'scroll'>('book');
  const [loading, setLoading] = useState(true);
  const [markingComplete, setMarkingComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [readerBook, setReaderBook] = useState<ReferenceBookReaderData | null>(null);
  const [readerSearch, setReaderSearch] = useState('');
  const [loadingReader, setLoadingReader] = useState(false);
  const [zoomedFigure, setZoomedFigure] = useState<IllustratedFigure | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Module Quiz Interactive State
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<{
    moduleId: string;
    score: number;
    total: number;
    passed: boolean;
    results: QuizQuestionResult[];
  } | null>(null);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const speechSupported = isSpeechSupported();

  const handleImageError = useCallback((url: string) => {
    setFailedImages((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  }, []);

  useEffect(() => {
    const unsub = subscribeSpeechStatus(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadModules() {
      setLoading(true);
      setError(null);
      try {
        const eduUrl = token ? '/api/education?autoTrack=1' : '/api/public/education';
        const booksUrl = token ? '/api/books' : '/api/public/books';
        const headers: Record<string, string> =
          token && token !== 'cookie-session' ? { Authorization: `Bearer ${token}` } : {};

        const [res, booksRes] = await Promise.all([
          fetch(eduUrl, { credentials: 'include', headers }),
          fetch(booksUrl, { credentials: 'include', headers }).catch(() => null),
        ]);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Gagal memuat materi edukasi.');
        }
        const booksData = booksRes && booksRes.ok ? await booksRes.json().catch(() => null) : null;
        if (!cancelled) {
          setModules(data.modules || []);
          if (token) {
            setCompletedModules(data.completedModules || []);
            setModuleQuizScores(data.moduleQuizScores || {});
          } else {
            const guestState = readGuestEduProgress();
            setCompletedModules(guestState.completedModules);
            setModuleQuizScores(guestState.moduleQuizScores);
          }
          if (booksData && Array.isArray(booksData.books)) {
            setReferenceBooks(
              booksData.books.filter(
                (b: ReferenceBookMeta) => b.showAsReference || b.usedAsModuleBasis
              )
            );
          }
          setActiveIndex(0);
          setActivePage(0);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Gagal memuat materi edukasi.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadModules();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const activeModule = modules[activeIndex];
  const totalPagesInModule = activeModule ? activeModule.content.length + 2 : 1; // Cover + N spreads + Closing

  const enrichment = useMemo(() => {
    if (!activeModule) {
      return {
        getFigureForParagraph: () => ({
          imageUrl: '',
          imageAlt: '',
          figureCode: 'Gambar',
          caption: '',
          sourceBook: '',
        }),
        bookExcerpts: [],
      };
    }
    return getModuleBookEnrichment(activeModule.id, activeModule.order || activeIndex + 1);
  }, [activeModule, activeIndex]);

  const trackModuleVisit = useCallback(
    (mod: EducationModule | undefined) => {
      if (!mod || !token) return;
      const headers: Record<string, string> = { 'X-Requested-With': 'TENSI-CARE' };
      if (token !== 'cookie-session') headers.Authorization = `Bearer ${token}`;
      fetch(`/api/education/${mod.id}/track`, {
        method: 'POST',
        credentials: 'include',
        headers,
      }).catch(() => {});
    },
    [token]
  );

  const handleSelectModule = useCallback(
    (idx: number, startPage = 0) => {
      if (idx < 0 || idx >= modules.length) return;
      stopSpeech();
      setFlipDirection(idx >= activeIndex ? 1 : -1);
      setActiveIndex(idx);
      setActivePage(startPage);
      setQuizError(null);
      trackModuleVisit(modules[idx]);
    },
    [activeIndex, modules, trackModuleVisit]
  );

  const handleTurnPage = useCallback(
    (nextPage: number) => {
      if (!activeModule) return;
      if (nextPage < 0) {
        if (activeIndex > 0) {
          const prevMod = modules[activeIndex - 1];
          handleSelectModule(activeIndex - 1, prevMod.content.length + 1);
        }
        return;
      }
      if (nextPage >= totalPagesInModule) {
        if (activeIndex < modules.length - 1) {
          handleSelectModule(activeIndex + 1, 0);
        }
        return;
      }
      stopSpeech();
      setFlipDirection(nextPage >= activePage ? 1 : -1);
      setActivePage(nextPage);
    },
    [activeIndex, activeModule, activePage, handleSelectModule, modules, totalPagesInModule]
  );

  // Keyboard arrow navigation for Book Mode
  useEffect(() => {
    if (readingMode !== 'book' || readerBook || zoomedFigure) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight') {
        handleTurnPage(activePage + 1);
      } else if (e.key === 'ArrowLeft') {
        handleTurnPage(activePage - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePage, handleTurnPage, readerBook, readingMode, zoomedFigure]);

  const handleOpenBookReader = async (book: ReferenceBookMeta) => {
    setLoadingReader(true);
    setReaderSearch('');
    try {
      const headers: Record<string, string> =
        token && token !== 'cookie-session' ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(
        token ? `/api/books/${book.id}/sections` : `/api/public/books/${book.id}/sections`,
        { credentials: 'include', headers }
      );
      const data = await res.json();
      if (res.ok && data.book) {
        setReaderBook(data.book);
      }
    } catch {
      // Non-blocking
    } finally {
      setLoadingReader(false);
    }
  };

  const handleDownloadReferenceBook = async (book: ReferenceBookMeta) => {
    try {
      const headers: Record<string, string> =
        token && token !== 'cookie-session' ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(
        token
          ? `/api/books/${book.id}/download?download=1`
          : `/api/public/books/${book.id}/download?download=1`,
        { credentials: 'include', headers }
      );
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = book.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      // Non-blocking
    }
  };

  const handleMarkComplete = async () => {
    if (!activeModule || markingComplete) return;
    if (!token) {
      const nextCompleted = completedModules.includes(activeModule.id)
        ? completedModules
        : [...completedModules, activeModule.id];
      setCompletedModules(nextCompleted);
      writeGuestEduProgress(nextCompleted, moduleQuizScores);
      return;
    }
    setMarkingComplete(true);
    try {
      const headers: Record<string, string> = { 'X-Requested-With': 'TENSI-CARE' };
      if (token !== 'cookie-session') headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`/api/education/${activeModule.id}/complete`, {
        method: 'POST',
        credentials: 'include',
        headers,
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.completedModules)) {
        setCompletedModules(data.completedModules);
      }
    } catch {
      // Non-blocking
    } finally {
      setMarkingComplete(false);
    }
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModule || !activeModule.quizQuestions || submittingQuiz) return;

    const answersArray = activeModule.quizQuestions.map((q) => quizAnswers[q.id]);
    if (answersArray.some((a) => typeof a !== 'number')) {
      setQuizError('Silakan pilih jawaban untuk semua pertanyaan kuis sebelum memeriksa.');
      return;
    }

    if (!token) {
      let correctCount = 0;
      const results: QuizQuestionResult[] = activeModule.quizQuestions.map((q, idx) => {
        const selectedIndex = answersArray[idx];
        const isCorrect = selectedIndex === q.correctIndex;
        if (isCorrect) correctCount += 1;
        return {
          questionId: q.id,
          selectedIndex,
          correctIndex: q.correctIndex,
          isCorrect,
          explanation: q.explanation,
        };
      });
      const total = activeModule.quizQuestions.length;
      const passed = correctCount / total >= 0.5;
      const nextScores = {
        ...moduleQuizScores,
        [activeModule.id]: {
          score: correctCount,
          total,
          passed,
          answeredAt: new Date().toISOString(),
        },
      };
      const nextCompleted =
        passed && !completedModules.includes(activeModule.id)
          ? [...completedModules, activeModule.id]
          : completedModules;
      setQuizFeedback({
        moduleId: activeModule.id,
        score: correctCount,
        total,
        passed,
        results,
      });
      setModuleQuizScores(nextScores);
      setCompletedModules(nextCompleted);
      writeGuestEduProgress(nextCompleted, nextScores);
      return;
    }

    setSubmittingQuiz(true);
    setQuizError(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'TENSI-CARE',
      };
      if (token !== 'cookie-session') headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`/api/education/${activeModule.id}/quiz`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({ answers: answersArray }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuizError(data.error || 'Gagal memeriksa kuis modul.');
        return;
      }
      setQuizFeedback({
        moduleId: activeModule.id,
        score: data.score,
        total: data.total,
        passed: Boolean(data.passed),
        results: data.results || [],
      });
      if (Array.isArray(data.completedModules)) {
        setCompletedModules(data.completedModules);
      }
      if (data.moduleQuizScores) {
        setModuleQuizScores(data.moduleQuizScores);
      }
    } catch {
      setQuizError('Gagal mengirim jawaban kuis.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white dark:bg-[#161E2E] rounded-3xl p-8 border border-[#2F3A55]/10 dark:border-white/12 space-y-4">
          <div className="h-7 w-64 bg-[#E7E2DE] dark:bg-[#1E293D] rounded-lg animate-pulse" />
          <div className="h-80 bg-[#E7E2DE]/60 dark:bg-[#1E293D] rounded-2xl animate-pulse" />
          <div className="h-5 w-4/5 bg-[#E7E2DE]/70 dark:bg-[#1E293D] rounded-lg animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-[800px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white dark:bg-[#161E2E] rounded-3xl p-8 border border-[#2F3A55]/15 dark:border-white/12 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-[#2F3A55] dark:text-[#DCE6F7] mx-auto" />
          <h1 className="text-xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Materi Tidak Dapat Dimuat
          </h1>
          <p className="text-[1rem] text-[#6E6F73] dark:text-[#A6B2C7]">{error}</p>
        </div>
      </div>
    );
  }

  if (modules.length === 0 || !activeModule) {
    return (
      <div className="max-w-[800px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white dark:bg-[#161E2E] rounded-3xl p-8 border border-[#2F3A55]/10 dark:border-white/12 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-[#5C6B8A] dark:text-[#8DA5D1] mx-auto" />
          <h1 className="text-xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Belum Ada Materi Tervalidasi
          </h1>
          <p className="text-[1rem] text-[#6E6F73] dark:text-[#A6B2C7]">
            Materi edukasi akan ditampilkan setelah ditinjau oleh tenaga kesehatan peneliti.
          </p>
        </div>
      </div>
    );
  }

  const completedCount = modules.filter((m) => completedModules.includes(m.id)).length;
  const progressPct = modules.length > 0 ? Math.round((completedCount / modules.length) * 100) : 0;
  const isCurrentCompleted = completedModules.includes(activeModule.id);
  const savedQuizScore = moduleQuizScores[activeModule.id];
  const activeQuizFeedback =
    quizFeedback && quizFeedback.moduleId === activeModule.id ? quizFeedback : null;
  const primaryBasisBook =
    referenceBooks.find((b) => b.usedAsModuleBasis) || referenceBooks[0] || null;
  const totalSourcesCount =
    (activeModule.references?.length || 0) + enrichment.bookExcerpts.length;

  const bpTiers = [
    {
      label: 'Optimal',
      range: '< 120 dan < 80',
      note: 'Pertahankan pola makan sehat & aktivitas fisik rutin',
      tone: 'bg-white dark:bg-[#161E2E] border-[#2F3A55]/12 dark:border-white/10',
      icon: <ShieldCheck className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />,
    },
    {
      label: 'Normal',
      range: '120–129 dan/atau 80–84',
      note: 'Lanjutkan gaya hidup sehat & cek tekanan darah berkala',
      tone: 'bg-white dark:bg-[#161E2E] border-[#2F3A55]/12 dark:border-white/10',
      icon: <HeartPulse className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />,
    },
    {
      label: 'Normal-Tinggi',
      range: '130–139 dan/atau 85–89',
      note: 'Perketat batasan garam, kelola berat badan & stres',
      tone: 'bg-[#E7E2DE]/55 dark:bg-[#1E293D] border-[#5C6B8A]/20 dark:border-white/12',
      icon: <Activity className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
    },
    {
      label: 'Hipertensi Derajat 1',
      range: '140–159 dan/atau 90–99',
      note: 'Konsultasikan ke dokter untuk evaluasi & rencana terapi',
      tone: 'bg-[#5C6B8A]/15 dark:bg-[#23324D] border-[#5C6B8A]/35 dark:border-[#8DA5D1]/30',
      icon: <Gauge className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
    },
    {
      label: 'Hipertensi Derajat 2–3',
      range: '≥ 160 dan/atau ≥ 100',
      note: 'Perlu evaluasi medis & terapi antihipertensi teratur',
      tone: 'bg-[#5C6B8A]/25 dark:bg-[#283956] border-[#2F3A55]/30 dark:border-[#8DA5D1]/40',
      icon: <AlertTriangle className="w-4 h-4 text-[#2F3A55] dark:text-[#DCE6F7]" aria-hidden="true" />,
    },
    {
      label: 'Krisis Hipertensi',
      range: '≥ 180 dan/atau ≥ 120',
      note: 'Waspadai nyeri dada/sesak/stroke — segera ke IGD atau 119',
      tone: 'bg-[#2F3A55] dark:bg-[#0E1420] text-[#F5F6F3] border-[#2F3A55] dark:border-[#8DA5D1]/50',
      icon: <Siren className="w-4 h-4 text-[#DCE6F7]" aria-hidden="true" />,
    },
  ];

  const handleToggleSpeech = () => {
    const fullText = [
      activeModule.title,
      activeModule.summary,
      activeModule.subtitle,
      ...activeModule.content,
      'Poin penting untuk diingat:',
      ...activeModule.keyTakeaways,
    ].join('. ');
    toggleIndonesianSpeech(`edu-${activeModule.id}`, fullText);
  };

  const renderClosingContent = () => (
    <div className="space-y-6">
      {/* PERHI / InaSH Classification Grid for Module 1 */}
      {activeIndex === 0 && (
        <section className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D]/60 p-5 border border-[#2F3A55]/10 dark:border-white/10 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <h3 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
              <Gauge className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
              <span>Klasifikasi Tekanan Darah Klinik (mmHg)</span>
            </h3>
            <span className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
              Acuan: Konsensus PERHI / InaSH (2021)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {bpTiers.map((tier) => {
              const isDark = tier.label === 'Krisis Hipertensi';
              return (
                <div key={tier.label} className={`rounded-xl p-3.5 border ${tier.tone} space-y-1`}>
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-xs font-semibold ${
                        isDark ? 'text-[#E7E2DE]' : 'text-[#5C6B8A] dark:text-[#8DA5D1]'
                      }`}
                    >
                      {tier.label}
                    </p>
                    {tier.icon}
                  </div>
                  <p
                    className={`text-sm sm:text-base font-bold tabular-nums ${
                      isDark ? 'text-white' : 'text-[#2F3A55] dark:text-[#EBF0F7]'
                    }`}
                  >
                    {tier.range}
                  </p>
                  <p
                    className={`text-xs leading-snug ${
                      isDark ? 'text-[#E7E2DE]/90' : 'text-[#6E6F73] dark:text-[#A6B2C7]'
                    }`}
                  >
                    {tier.note}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Key Takeaways */}
      <section className="space-y-3">
        <h3 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
          <span>Poin Penting untuk Diingat</span>
        </h3>
        <ul className="space-y-2">
          {activeModule.keyTakeaways.map((point, idx) => (
            <li
              key={idx}
              className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D]/70 border border-[#2F3A55]/10 dark:border-white/10 p-3.5 flex items-start gap-3"
            >
              <CheckCircle2
                className="w-4 h-4 text-[#2F3A55] dark:text-[#8DA5D1] shrink-0 mt-1"
                aria-hidden="true"
              />
              <span className="text-[0.9375rem] leading-relaxed text-[#2F3A55] dark:text-[#EBF0F7]">
                {point}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Authoritative Medical Book Excerpts */}
      {enrichment.bookExcerpts.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
              <BookMarked className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
              <span>Intisari dari Buku &amp; Pedoman Klinis</span>
            </h3>
            <span className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums">
              {enrichment.bookExcerpts.length} sumber buku
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {enrichment.bookExcerpts.map((book) => (
              <div
                key={book.title}
                className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D]/65 border border-[#2F3A55]/12 dark:border-white/10 p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] font-medium">
                    {book.publisherYear} · {book.chapterNote}
                  </p>
                  <h4 className="font-display text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug">
                    {book.title}
                  </h4>
                  <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">{book.author}</p>
                  <p className="text-sm leading-relaxed text-[#2F3A55]/90 dark:text-[#DCE6F7] pt-1">
                    {book.summary}
                  </p>
                </div>
                <div className="pt-2.5 border-t border-[#2F3A55]/10 dark:border-white/10 space-y-1.5">
                  <p className="text-xs leading-relaxed text-[#2F3A55] dark:text-[#EBF0F7]">
                    <strong>Fakta kunci:</strong> {book.keyFact}
                  </p>
                  {book.url && (
                    <a
                      href={book.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] hover:text-[#2F3A55] dark:hover:text-white underline underline-offset-2"
                    >
                      <span>Buka publikasi resmi</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Optional Interactive Mini Quiz */}
      {activeModule.quizQuestions && activeModule.quizQuestions.length > 0 && (
        <section className="rounded-2xl bg-[#DCE6F7]/35 dark:bg-[#1E293D]/80 border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#2F3A55] dark:text-[#8DA5D1]" aria-hidden="true" />
              <span>Uji Pemahaman Singkat</span>
            </h3>
            {savedQuizScore && (
              <span className="text-xs font-semibold text-[#2F3A55] dark:text-[#DCE6F7] tabular-nums">
                Skor terakhir: {savedQuizScore.score}/{savedQuizScore.total}
              </span>
            )}
          </div>
          <form onSubmit={handleSubmitQuiz} className="space-y-4">
            {activeModule.quizQuestions.map((q, qIdx) => {
              const feedbackItem = activeQuizFeedback?.results.find((r) => r.questionId === q.id);
              return (
                <div
                  key={q.id}
                  className="rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-white/10 p-4 space-y-2.5"
                >
                  <p className="text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => {
                      const selected = quizAnswers[q.id] === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => {
                            setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                            if (quizError) setQuizError(null);
                          }}
                          className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#2F3A55] text-white border-[#2F3A55] dark:bg-[#8DA5D1] dark:text-[#0E1420] dark:border-[#8DA5D1] font-semibold'
                              : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#DCE6F7] border-[#2F3A55]/12 dark:border-white/10 hover:border-[#2F3A55]/40'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {feedbackItem && (
                    <p
                      className={`text-xs leading-relaxed pt-1 ${
                        feedbackItem.isCorrect
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      <strong>{feedbackItem.isCorrect ? 'Benar — ' : 'Perlu diingat — '}</strong>
                      {feedbackItem.explanation}
                    </p>
                  )}
                </div>
              );
            })}
            {quizError && (
              <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-300">
                {quizError}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={submittingQuiz}
                className="min-h-[42px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BAE0] text-white dark:text-[#0E1420] text-sm font-semibold cursor-pointer"
              >
                {submittingQuiz ? 'Memeriksa...' : 'Periksa Jawaban'}
              </button>
              {activeQuizFeedback && (
                <button
                  type="button"
                  onClick={() => {
                    setQuizAnswers({});
                    setQuizFeedback(null);
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-white/15 text-[#2F3A55] dark:text-[#DCE6F7] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ulangi</span>
                </button>
              )}
              {activeQuizFeedback && (
                <span className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                  Hasil: {activeQuizFeedback.score}/{activeQuizFeedback.total}{' '}
                  {activeQuizFeedback.passed ? '(Lulus)' : '(Coba lagi)'}
                </span>
              )}
            </div>
          </form>
        </section>
      )}

      {/* Scientific References List */}
      {activeModule.references && activeModule.references.length > 0 && (
        <section className="pt-4 border-t border-[#2F3A55]/10 dark:border-white/10 space-y-2">
          <h3 className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Daftar Pustaka Pedoman Modul
          </h3>
          <ul className="space-y-1.5 text-xs sm:text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
            {activeModule.references.map((ref) => (
              <li key={ref.id} className="flex flex-wrap items-baseline gap-1.5">
                <span>
                  <strong className="text-[#2F3A55] dark:text-[#EBF0F7] font-medium">
                    {ref.title}
                  </strong>{' '}
                  — {ref.institutionOrAuthor} ({ref.year})
                </span>
                {ref.urlOrDoi && ref.urlOrDoi.startsWith('https://') && (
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
        </section>
      )}

      {/* Uploaded Official Reference Books */}
      {referenceBooks.length > 0 && (
        <section className="space-y-2.5 pt-2">
          <h3 className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
            <span>Dokumen Buku Acuan Resmi ({referenceBooks.length})</span>
          </h3>
          <div className="space-y-2">
            {referenceBooks.map((book) => (
              <div
                key={book.id}
                className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug">
                    {book.title}
                  </p>
                  <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                    {book.authorOrPublisher} ({book.year}) · {book.pageCount} halaman
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={loadingReader}
                    onClick={() => handleOpenBookReader(book)}
                    className="min-h-[38px] px-3 rounded-lg bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Baca</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadReferenceBook(book)}
                    className="min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-white/15 text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Unduh</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-5">
        {isGuest && (
          <div className="rounded-2xl bg-[#E7E2DE]/60 dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-white/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#2F3A55] dark:text-[#EBF0F7]">
            <p className="leading-snug">
              <strong>Mode Jelajah Terbuka:</strong> Seluruh bab buku edukasi hipertensi dapat dibaca bebas; progres baca tersimpan di perangkat ini.
            </p>
            {onOpenLogin && (
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-xs font-semibold text-[#2F3A55] dark:text-[#8DA5D1] underline underline-offset-4 whitespace-nowrap cursor-pointer"
              >
                Masuk Kode Responden
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Chapter Index Sidebar */}
          <aside className="lg:col-span-4 xl:col-span-3 bg-white dark:bg-[#161E2E] rounded-3xl p-4 sm:p-5 border border-[#2F3A55]/10 dark:border-white/12 shadow-[0_8px_24px_-12px_rgba(47,58,85,0.10)] lg:sticky lg:top-24 space-y-4">
            <div className="flex items-center gap-2.5 px-1">
              <span className="w-9 h-9 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight">
                  Buku Edukasi
                </h2>
                <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">
                  Panduan Bergambar TensiCare
                </p>
              </div>
            </div>

            <div className="px-1 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums">
                <span>Progres Baca</span>
                <span className="font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                  {completedCount}/{modules.length} bab ({progressPct}%)
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#E7E2DE] dark:bg-[#1E293D] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#2F3A55] dark:bg-[#8DA5D1] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <nav
              aria-label="Daftar Bab Buku Edukasi"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5"
            >
              {modules.map((mod, idx) => {
                const isActive = idx === activeIndex;
                const done = completedModules.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleSelectModule(idx, 0)}
                    className={`w-full text-left px-3 py-2.5 min-h-[46px] rounded-xl flex items-center justify-between gap-2 text-[0.84375rem] transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420] font-semibold'
                        : 'text-[#6E6F73] dark:text-[#A6B2C7] hover:bg-[#F5F6F3] dark:hover:bg-[#1E293D] hover:text-[#2F3A55] dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`font-mono text-[0.6875rem] tabular-nums shrink-0 ${
                          isActive
                            ? 'text-[#DCE6F7] dark:text-[#0E1420]/75'
                            : 'text-[#5C6B8A] dark:text-[#8DA5D1]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="leading-snug line-clamp-2">{mod.title}</span>
                    </span>
                    {done && (
                      <Check
                        className={`w-4 h-4 shrink-0 stroke-[2.5] ${
                          isActive
                            ? 'text-[#DCE6F7] dark:text-[#0E1420]'
                            : 'text-[#2F3A55] dark:text-[#8DA5D1]'
                        }`}
                        aria-label="Sudah dipelajari"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {primaryBasisBook && (
              <div className="pt-3 border-t border-[#2F3A55]/10 dark:border-white/10 space-y-2 px-1">
                <p className="text-[0.6875rem] font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                  Buku Acuan Utama
                </p>
                <p className="text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug">
                  {primaryBasisBook.title}
                </p>
                <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">
                  {primaryBasisBook.authorOrPublisher} ({primaryBasisBook.year})
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={loadingReader}
                    onClick={() => handleOpenBookReader(primaryBasisBook)}
                    className="flex-1 min-h-[36px] px-2.5 rounded-lg bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#26344D] text-[#2F3A55] dark:text-[#DCE6F7] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Baca</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadReferenceBook(primaryBasisBook)}
                    className="min-h-[36px] px-2.5 rounded-lg border border-[#2F3A55]/15 dark:border-white/15 hover:bg-[#F5F6F3] dark:hover:bg-[#1E293D] text-[#2F3A55] dark:text-[#DCE6F7] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    aria-label="Unduh buku acuan utama"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </aside>

          {/* Main Interactive Book Stage */}
          <article className="lg:col-span-8 xl:col-span-9 space-y-4">
            {/* Compact Single-Line Book Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="text-xs sm:text-sm text-[#6E6F73] dark:text-[#A6B2C7] flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                  Bab {activeIndex + 1} dari {modules.length}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[260px] sm:max-w-none">
                  {activeModule.validationStatus === 'validated'
                    ? `Tervalidasi: ${activeModule.validatedBy}`
                    : activeModule.validatedBy}
                </span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline tabular-nums">{totalSourcesCount} sumber buku</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div
                  role="tablist"
                  aria-label="Mode membaca buku"
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#E7E2DE]/75 dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-white/10 max-w-full"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={readingMode === 'book'}
                    onClick={() => setReadingMode('book')}
                    className={`min-h-[36px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-tight text-center sm:whitespace-nowrap cursor-pointer transition-colors ${
                      readingMode === 'book'
                        ? 'bg-white dark:bg-[#23324D] text-[#2F3A55] dark:text-[#EBF0F7] shadow-2xs'
                        : 'text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-white'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Mode Buku</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={readingMode === 'scroll'}
                    onClick={() => setReadingMode('scroll')}
                    className={`min-h-[36px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-tight text-center sm:whitespace-nowrap cursor-pointer transition-colors ${
                      readingMode === 'scroll'
                        ? 'bg-white dark:bg-[#23324D] text-[#2F3A55] dark:text-[#EBF0F7] shadow-2xs'
                        : 'text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-white'
                    }`}
                  >
                    <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Mode Gulir</span>
                  </button>
                </div>

                {speechSupported && (
                  <button
                    type="button"
                    onClick={handleToggleSpeech}
                    className={`min-h-[40px] px-3 sm:px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 sm:whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      activeSpeechId === `edu-${activeModule.id}`
                        ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] border-[#2F3A55] text-white dark:text-[#0E1420]'
                        : 'bg-white dark:bg-[#161E2E] border-[#2F3A55]/15 dark:border-white/15 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#F5F6F3] dark:hover:bg-[#1E293D]'
                    }`}
                  >
                    {activeSpeechId === `edu-${activeModule.id}` ? (
                      <Square className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">
                      {activeSpeechId === `edu-${activeModule.id}` ? 'Hentikan' : 'Bacakan'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {readingMode === 'book' ? (
              /* Interactive 3D Flip-Book Container with Stacked Page Edges */
              <div className="relative">
                {/* Stacked paper layers underneath for tactile book depth */}
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute inset-x-3 -bottom-2 h-4 rounded-b-3xl bg-[#E7E2DE]/90 dark:bg-[#121927] border border-[#2F3A55]/10 dark:border-white/8"
                />
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute inset-x-1.5 -bottom-1 h-4 rounded-b-3xl bg-[#F5F6F3] dark:bg-[#141C2B] border border-[#2F3A55]/12 dark:border-white/10"
                />

                <div className="relative bg-white dark:bg-[#161E2E] rounded-3xl border border-[#2F3A55]/12 dark:border-white/12 shadow-[0_18px_45px_-22px_rgba(25,34,54,0.22)] overflow-hidden [perspective:1500px]">
                  {/* Subtle center book-spine fold line on desktop spreads */}
                  {activePage <= activeModule.content.length && (
                    <div
                      aria-hidden="true"
                      className="hidden md:block pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-10 bg-gradient-to-r from-transparent via-[#2F3A55]/[0.045] dark:via-black/25 to-transparent z-10"
                    />
                  )}

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${activeModule.id}-p${activePage}`}
                      initial={{
                        opacity: 0.25,
                        rotateY: flipDirection > 0 ? 11 : -11,
                        x: flipDirection > 0 ? 22 : -22,
                        scale: 0.99,
                      }}
                      animate={{
                        opacity: 1,
                        rotateY: 0,
                        x: 0,
                        scale: 1,
                      }}
                      exit={{
                        opacity: 0.15,
                        rotateY: flipDirection > 0 ? -13 : 13,
                        x: flipDirection > 0 ? -22 : 22,
                        scale: 0.99,
                      }}
                      transition={{ duration: 0.34, ease: EASE_BOOK }}
                      className="p-5 sm:p-8 lg:p-10 [transform-style:preserve-3d] min-h-[460px] flex flex-col justify-between"
                    >
                      {/* PAGE 0: CHAPTER COVER SPREAD */}
                      {activePage === 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-center my-auto">
                          <div>
                            <IllustratedMediaFrame
                              figure={{
                                imageUrl: activeModule.imageUrl,
                                imageAlt: activeModule.imageAlt,
                                figureCode: `Sampul Bab ${activeIndex + 1}`,
                                caption: activeModule.subtitle,
                                sourceBook: 'Koleksi Edukasi Bergambar TensiCare',
                              }}
                              failedImages={failedImages}
                              onImageError={handleImageError}
                              onZoom={setZoomedFigure}
                              aspectClass="aspect-[4/3]"
                            />
                          </div>

                          <div className="space-y-4">
                            <p className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] inline-flex items-center gap-1.5">
                              {MODULE_ICONS[activeIndex % MODULE_ICONS.length]}
                              <span>
                                Bab {activeIndex + 1} · {activeModule.content.length} halaman bergambar
                              </span>
                            </p>

                            <h1 className="font-display text-[1.625rem] sm:text-[2rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight [text-wrap:balance]">
                              {activeModule.title}
                            </h1>

                            <ArterialPulseAccent />

                            <p className="text-[0.96875rem] sm:text-[1.03125rem] leading-relaxed text-[#6E6F73] dark:text-[#A6B2C7]">
                              {activeModule.summary}
                            </p>

                            <div className="pt-2 flex flex-wrap items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => handleTurnPage(1)}
                                className="min-h-[46px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BAE0] text-white dark:text-[#0E1420] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
                              >
                                <span>Mulai Baca Bab</span>
                                <ChevronRight className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={handleMarkComplete}
                                disabled={markingComplete || isCurrentCompleted}
                                className={`min-h-[46px] px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                                  isCurrentCompleted
                                    ? 'bg-[#E7E2DE]/70 dark:bg-[#1E293D] border-[#2F3A55]/15 dark:border-white/15 text-[#2F3A55] dark:text-[#DCE6F7] cursor-default'
                                    : 'bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE]/80 dark:hover:bg-[#26344D] border-[#2F3A55]/15 dark:border-white/15 text-[#2F3A55] dark:text-[#EBF0F7] cursor-pointer'
                                }`}
                              >
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                <span>
                                  {isCurrentCompleted
                                    ? 'Selesai Dibaca'
                                    : markingComplete
                                      ? 'Menyimpan...'
                                      : 'Tandai Selesai'}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* PAGES 1..N: ILLUSTRATED EXPLANATION SPREADS */}
                      {activePage >= 1 && activePage <= activeModule.content.length && (() => {
                        const paraIdx = activePage - 1;
                        const para = activeModule.content[paraIdx];
                        const topic = getParagraphTopic(para, paraIdx);
                        const figure = enrichment.getFigureForParagraph(paraIdx);
                        const excerpt = enrichment.bookExcerpts[paraIdx];

                        return (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-center my-auto">
                            <div>
                              <IllustratedMediaFrame
                                figure={figure}
                                failedImages={failedImages}
                                onImageError={handleImageError}
                                onZoom={setZoomedFigure}
                                aspectClass="aspect-[4/3]"
                              />
                            </div>

                            <div className="space-y-4">
                              <div className="flex items-center gap-2 text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                                {topic.icon}
                                <span>{topic.topicHint}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  Bagian {String(paraIdx + 1).padStart(2, '0')}/
                                  {String(activeModule.content.length).padStart(2, '0')}
                                </span>
                              </div>

                              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug [text-wrap:balance]">
                                {activeModule.subtitle}
                              </h2>

                              <p className="text-[1rem] sm:text-[1.09375rem] leading-[1.78] text-[#2F3A55]/92 dark:text-[#EBF0F7]">
                                {para}
                              </p>

                              {excerpt && (
                                <div className="pt-3 border-t border-[#2F3A55]/10 dark:border-white/10 space-y-1">
                                  <p className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                                    Catatan Buku: {excerpt.title}
                                  </p>
                                  <p className="text-xs sm:text-[0.84375rem] leading-relaxed text-[#6E6F73] dark:text-[#A6B2C7]">
                                    {excerpt.keyFact}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {/* LAST PAGE: KEY TAKEAWAYS, SOURCES, QUIZ & PDF BOOKS */}
                      {activePage === activeModule.content.length + 1 && (
                        <div className="space-y-5">
                          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#2F3A55]/10 dark:border-white/10">
                            <div>
                              <p className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                                Penutup Bab {activeIndex + 1}
                              </p>
                              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                                Ringkasan, Pustaka &amp; Catatan Klinis
                              </h2>
                            </div>
                            <button
                              type="button"
                              onClick={handleMarkComplete}
                              disabled={markingComplete || isCurrentCompleted}
                              className={`min-h-[42px] px-4 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                                isCurrentCompleted
                                  ? 'bg-[#E7E2DE]/70 dark:bg-[#1E293D] border-[#2F3A55]/15 dark:border-white/15 text-[#2F3A55] dark:text-[#DCE6F7] cursor-default'
                                  : 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-transparent cursor-pointer'
                              }`}
                            >
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              <span>
                                {isCurrentCompleted ? 'Bab Selesai Dibaca' : 'Tandai Bab Selesai'}
                              </span>
                            </button>
                          </div>

                          {renderClosingContent()}
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>

                  {/* Book Pagination / Page Flip Bar */}
                  <div className="px-5 sm:px-8 py-4 bg-[#F5F6F3]/85 dark:bg-[#121927] border-t border-[#2F3A55]/10 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={activeIndex === 0 && activePage === 0}
                      onClick={() => handleTurnPage(activePage - 1)}
                      className="w-full sm:w-auto min-h-[42px] px-4 py-1.5 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-white/15 hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] disabled:opacity-40 disabled:cursor-not-allowed text-[#2F3A55] dark:text-[#EBF0F7] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 leading-tight text-center cursor-pointer transition-colors sm:whitespace-nowrap"
                    >
                      <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {activePage === 0 && activeIndex > 0 ? 'Bab Sebelumnya' : 'Halaman Sebelumnya'}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 flex-wrap justify-center">
                      {Array.from({ length: totalPagesInModule }).map((_, pIdx) => {
                        const isCurrent = pIdx === activePage;
                        const label =
                          pIdx === 0
                            ? 'Sampul'
                            : pIdx === totalPagesInModule - 1
                              ? 'Ringkasan'
                              : `Hal ${pIdx}`;
                        return (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => handleTurnPage(pIdx)}
                            title={label}
                            aria-label={`Buka ${label}`}
                            aria-current={isCurrent ? 'page' : undefined}
                            className={`h-8 min-w-[32px] px-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                              isCurrent
                                ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                                : 'text-[#6E6F73] dark:text-[#A6B2C7] hover:bg-[#E7E2DE] dark:hover:bg-[#1E293D]'
                            }`}
                          >
                            {pIdx === 0 ? 'S' : pIdx === totalPagesInModule - 1 ? 'R' : pIdx}
                          </button>
                        );
                      })}
                      <span className="ml-1.5 text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums hidden md:inline">
                        {activePage + 1}/{totalPagesInModule}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={activeIndex === modules.length - 1 && activePage === totalPagesInModule - 1}
                      onClick={() => handleTurnPage(activePage + 1)}
                      className="w-full sm:w-auto min-h-[42px] px-4 py-1.5 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BAE0] disabled:opacity-40 disabled:cursor-not-allowed text-white dark:text-[#0E1420] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 leading-tight text-center cursor-pointer transition-colors sm:whitespace-nowrap"
                    >
                      <span>
                        {activePage === totalPagesInModule - 1 && activeIndex < modules.length - 1
                          ? 'Bab Berikutnya'
                          : 'Halaman Berikutnya'}
                      </span>
                      <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Continuous Illustrated Scroll Mode */
              <motion.div
                key={`${activeModule.id}-scroll`}
                initial={{ opacity: 0.01, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: EASE_BOOK }}
                className="bg-white dark:bg-[#161E2E] rounded-3xl p-5 sm:p-8 lg:p-10 border border-[#2F3A55]/10 dark:border-white/12 shadow-[0_12px_32px_-16px_rgba(47,58,85,0.12)] space-y-8"
              >
                {/* Chapter Hero */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  <div className="md:col-span-5">
                    <IllustratedMediaFrame
                      figure={{
                        imageUrl: activeModule.imageUrl,
                        imageAlt: activeModule.imageAlt,
                        figureCode: `Bab ${activeIndex + 1}`,
                        caption: activeModule.subtitle,
                        sourceBook: 'Koleksi Edukasi Bergambar TensiCare',
                      }}
                      failedImages={failedImages}
                      onImageError={handleImageError}
                      onZoom={setZoomedFigure}
                    />
                  </div>
                  <div className="md:col-span-7 space-y-3.5">
                    <h1 className="font-display text-[1.625rem] sm:text-[2rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight [text-wrap:balance]">
                      {activeModule.title}
                    </h1>
                    <ArterialPulseAccent />
                    <p className="text-[1rem] leading-relaxed text-[#6E6F73] dark:text-[#A6B2C7]">
                      {activeModule.summary}
                    </p>
                    <button
                      type="button"
                      onClick={handleMarkComplete}
                      disabled={markingComplete || isCurrentCompleted}
                      className={`min-h-[44px] px-5 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                        isCurrentCompleted
                          ? 'bg-[#E7E2DE]/70 dark:bg-[#1E293D] border-[#2F3A55]/15 dark:border-white/15 text-[#2F3A55] dark:text-[#DCE6F7] cursor-default'
                          : 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-transparent cursor-pointer'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>{isCurrentCompleted ? 'Sudah Dipelajari' : 'Tandai Sudah Dipelajari'}</span>
                    </button>
                  </div>
                </div>

                <hr className="border-[#2F3A55]/10 dark:border-white/10" />

                {/* Illustrated Alternating Explanation Spreads */}
                <div className="space-y-8">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                    {activeModule.subtitle}
                  </h2>

                  {activeModule.content.map((para, i) => {
                    const topic = getParagraphTopic(para, i);
                    const figure = enrichment.getFigureForParagraph(i);
                    const reverse = i % 2 === 1;
                    return (
                      <div
                        key={i}
                        className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pb-8 border-b border-[#2F3A55]/8 dark:border-white/8 last:border-b-0 last:pb-0"
                      >
                        <div className={`md:col-span-5 ${reverse ? 'md:order-2' : ''}`}>
                          <IllustratedMediaFrame
                            figure={figure}
                            failedImages={failedImages}
                            onImageError={handleImageError}
                            onZoom={setZoomedFigure}
                          />
                        </div>
                        <div className={`md:col-span-7 space-y-2.5 ${reverse ? 'md:order-1' : ''}`}>
                          <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                            {topic.icon}
                            <span>{topic.topicHint}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                          </p>
                          <p className="text-[1rem] sm:text-[1.0625rem] leading-[1.78] text-[#2F3A55]/92 dark:text-[#EBF0F7]">
                            {para}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <hr className="border-[#2F3A55]/10 dark:border-white/10" />

                {renderClosingContent()}

                {/* Chapter Prev / Next */}
                <div className="pt-4 border-t border-[#2F3A55]/10 dark:border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={() => handleSelectModule(activeIndex - 1, 0)}
                    className="min-h-[46px] px-5 rounded-xl border border-[#2F3A55]/15 dark:border-white/15 bg-[#F5F6F3] dark:bg-[#1E293D] disabled:opacity-40 text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Bab Sebelumnya</span>
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex === modules.length - 1}
                    onClick={() => handleSelectModule(activeIndex + 1, 0)}
                    className="min-h-[46px] px-5 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] disabled:opacity-40 text-white dark:text-[#0E1420] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Bab Berikutnya</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Satisfaction Survey CTA */}
            {(onOpenSurvey || onOpenLogin) && (
              <div className="rounded-2xl bg-[#E7E2DE]/60 dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] flex items-center justify-center shrink-0">
                    <Star className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-0.5">
                    <h3 className="text-sm sm:text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                      Bagaimana Pengalaman Membaca Buku Edukasi TensiCare?
                    </h3>
                    <p className="text-xs sm:text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
                      {token
                        ? 'Masukan Anda membantu tim peneliti menyempurnakan materi edukasi agar makin ramah pasien dan lansia.'
                        : 'Masuk dengan kode responden untuk mengisi survei kepuasan penelitian dan membuka Tanya AI.'}
                    </p>
                  </div>
                </div>
                {token && onOpenSurvey ? (
                  <button
                    type="button"
                    onClick={onOpenSurvey}
                    className="w-full sm:w-auto min-h-[42px] px-5 py-1.5 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] text-sm font-semibold inline-flex items-center justify-center gap-2 text-center shrink-0 cursor-pointer sm:whitespace-nowrap"
                  >
                    <Star className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Isi Survei Kepuasan</span>
                  </button>
                ) : onOpenLogin ? (
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="w-full sm:w-auto min-h-[42px] px-5 py-1.5 rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] text-sm font-semibold inline-flex items-center justify-center gap-2 text-center shrink-0 cursor-pointer sm:whitespace-nowrap"
                  >
                    <span>Masuk Kode Responden</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            )}
          </article>
        </div>

        {/* Fullscreen Illustration Lightbox */}
        <AnimatePresence>
          {zoomedFigure && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`${zoomedFigure.figureCode}: ${zoomedFigure.imageAlt}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-50 bg-[#0E1420]/85 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setZoomedFigure(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.2, ease: EASE_BOOK }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-4xl bg-white dark:bg-[#161E2E] rounded-3xl overflow-hidden border border-white/15 shadow-2xl"
              >
                <div className="relative bg-[#F5F6F3] dark:bg-[#0E1420] flex items-center justify-center max-h-[72vh] overflow-hidden">
                  <img
                    src={zoomedFigure.imageUrl}
                    alt={zoomedFigure.imageAlt}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[72vh] object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setZoomedFigure(null)}
                    aria-label="Tutup tampilan gambar"
                    className="absolute top-3 right-3 w-10 h-10 rounded-full bg-[#192236]/80 hover:bg-[#192236] text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-5 space-y-1">
                  <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                    {zoomedFigure.figureCode}
                  </p>
                  <p className="text-sm text-[#2F3A55]/90 dark:text-[#DCE6F7] leading-relaxed">
                    {zoomedFigure.caption}
                  </p>
                  <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                    Acuan: {zoomedFigure.sourceBook}
                  </p>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reference Book Section Reader Modal */}
        {readerBook && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edu-book-reader-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/60 dark:bg-black/70 backdrop-blur-xs"
            onClick={() => setReaderBook(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-white dark:bg-[#161E2E] rounded-3xl overflow-hidden border border-[#2F3A55]/15 dark:border-white/15 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 bg-[#F5F6F3] dark:bg-[#1E293D] border-b border-[#2F3A55]/10 dark:border-white/10 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                    {readerBook.authorOrPublisher} ({readerBook.year}) · {readerBook.pageCount} halaman
                  </p>
                  <h2 id="edu-book-reader-title" className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                    {readerBook.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReaderBook(null)}
                  aria-label="Tutup bacaan buku acuan"
                  className="w-10 h-10 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-white/12 text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="px-6 py-3 bg-white dark:bg-[#161E2E] border-b border-[#2F3A55]/10 dark:border-white/10 flex items-center gap-2">
                <Search className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  value={readerSearch}
                  onChange={(e) => setReaderSearch(e.target.value)}
                  placeholder="Cari kata kunci di dalam buku acuan (cth: garam, tensi, amlodipine)..."
                  className="flex-1 min-h-[38px] text-sm bg-transparent text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73] dark:placeholder:text-[#A6B2C7] focus:outline-none"
                />
              </div>

              <div className="p-6 overflow-y-auto space-y-4">
                {readerBook.chunks
                  .filter(
                    (c) =>
                      !readerSearch.trim() ||
                      c.text.toLowerCase().includes(readerSearch.trim().toLowerCase()) ||
                      c.label.toLowerCase().includes(readerSearch.trim().toLowerCase())
                  )
                  .map((sec) => (
                    <div
                      key={sec.id}
                      className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-white/10 p-4 space-y-1.5"
                    >
                      <p className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                        {sec.label}
                      </p>
                      <p className="text-[0.9375rem] text-[#2F3A55] dark:text-[#EBF0F7] leading-relaxed whitespace-pre-line">
                        {sec.text}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
};
