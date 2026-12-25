import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  Search,
  Pill,
  ArrowLeft,
  ArrowRight,
  Stethoscope,
  AlertTriangle,
  Info,
  CheckCircle2,
  ShieldAlert,
  ExternalLink,
  Target,
  Activity,
  Clock,
  HeartHandshake,
  FlaskConical,
  ClipboardList,
  Siren,
  BookMarked,
  Tablets,
  Sparkles,
  Layers,
  BellRing,
  HelpCircle,
  ShieldCheck,
  Square,
  Volume2,
  Box,
  Check,
  Copy,
  Bookmark,
  GitCompareArrows,
} from 'lucide-react';
import type { MedicationCategory, MedicationMonograph } from '../types';
import {
  MEDICATION_CATALOG_BANNER_URL,
  MedicationVisual,
  getMedicationPhotoInfo,
} from '../components/MedicationVisual';
import { resolveMedicationMechanism3D } from '../data/medicationMechanism3d';
import { ArterialPulseAccent } from '../components/VascularMotionArt';
import {
  DRUG_GROUP_MISSED_DOSE_GUIDES,
  buildMissedDoseDecisionSteps,
  findMissedDoseGuideForDrug,
  type DrugGroupMissedDoseGuide,
  type MissedDoseTimingScenario,
} from '../data/missedDoseGuidance';
import {
  isSpeechSupported,
  stopSpeech,
  subscribeSpeechStatus,
  toggleIndonesianSpeech,
} from '../utils/speechReader';
import { copyTextToClipboard } from '../utils/whatsappHelper';
import { MissedDoseVisualDiagram } from '../components/PatientVisualGuides';
import { lazyWithRetry } from '../utils/lazyWithRetry';

const MedicationMechanism3D = lazyWithRetry(() =>
  import('../components/MedicationMechanism3D').then((m) => ({
    default: m.MedicationMechanism3D,
  }))
);

class Mechanism3DSafetyBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-3xl p-5 bg-[#EFF3FA] dark:bg-[#131B2B] border border-[#2F3A55]/12 dark:border-white/12 text-sm text-[#5C6B8A] dark:text-[#A6B2C7]">
          Ilustrasi cara kerja obat sementara tidak dapat dimuat pada sesi ini. Ringkasan mekanisme obat tetap tersedia di bawah.
        </div>
      );
    }
    return this.props.children;
  }
}

interface MedicationCatalogPageProps {
  token: string | null;
  onOpenAlarmForMed?: (medName: string) => void;
  elderlyMode?: boolean;
}

const CATEGORIES: ('Semua Obat' | MedicationCategory)[] = [
  'Semua Obat',
  'ACE Inhibitor',
  'ARB',
  'Beta Blocker',
  'Diuretik',
  'CCB',
  'Kombinasi (FDC)',
];

const CATEGORY_ICON: Record<'Semua Obat' | MedicationCategory, React.ReactNode> = {
  'Semua Obat': <Tablets className="w-4 h-4 shrink-0" aria-hidden="true" />,
  'ACE Inhibitor': <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />,
  ARB: <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />,
  'Beta Blocker': <Stethoscope className="w-4 h-4 shrink-0" aria-hidden="true" />,
  Diuretik: <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />,
  CCB: <Pill className="w-4 h-4 shrink-0" aria-hidden="true" />,
  'Kombinasi (FDC)': <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />,
};

type CheckerDrugGroup = 'ACEi_ARB' | 'CCB' | 'BETA_BLOCKER' | 'DIURETIC';
type CheckerCompanionId =
  | 'oains'
  | 'dekongestan'
  | 'kalium'
  | 'antasida'
  | 'jamu'
  | 'simvastatin'
  | 'paracetamol';

interface InteractionAdvice {
  level: 'Hindari / Waspada Tinggi' | 'Perlu Jarak Waktu / Pemantauan' | 'Relatif Lebih Aman';
  headline: string;
  detail: string;
  recommendation: string;
}

const CHECKER_DRUG_GROUPS: { id: CheckerDrugGroup; label: string }[] = [
  { id: 'ACEi_ARB', label: 'ACEi / ARB (Captopril, Lisinopril, Valsartan, Candesartan)' },
  { id: 'CCB', label: 'CCB (Amlodipine, Nifedipine OROS)' },
  { id: 'BETA_BLOCKER', label: 'Beta Blocker (Bisoprolol)' },
  { id: 'DIURETIC', label: 'Diuretik Thiazide (HCT)' },
];

const CHECKER_COMPANIONS: { id: CheckerCompanionId; label: string }[] = [
  { id: 'oains', label: 'Obat Nyeri OAINS (Ibuprofen, Asam Mefenamat, Natrium Diklofenak)' },
  { id: 'dekongestan', label: 'Obat Flu / Hidung Tersumbat (Pseudoephedrine, Phenylephrine)' },
  { id: 'kalium', label: 'Suplemen Kalium / Garam Diet KCl' },
  { id: 'antasida', label: 'Antasida / Obat Maag Alumunium-Magnesium' },
  { id: 'jamu', label: 'Jamu Pegal Linu / Suplemen Herbal Tidak Berizin BPOM' },
  { id: 'simvastatin', label: 'Simvastatin (>20 mg/hari) atau Jus Grapefruit' },
  { id: 'paracetamol', label: 'Paracetamol (Pereda Demam / Nyeri Ringan)' },
];

function evaluateQuickInteraction(
  group: CheckerDrugGroup,
  companion: CheckerCompanionId
): InteractionAdvice {
  if (companion === 'jamu') {
    return {
      level: 'Hindari / Waspada Tinggi',
      headline: 'Risiko Bahan Kimia Obat (BKO) tersembunyi & lonjakan tensi',
      detail:
        'Jamu pegal linu yang tidak terdaftar resmi berisiko mengandung kortikosteroid atau NSAID tersembunyi yang menyebabkan retensi cairan, lonjakan tekanan darah, hingga gangguan ginjal.',
      recommendation:
        'Hindari jamu tanpa nomor izin edar BPOM. Pastikan setiap produk herbal dikonsultasikan terlebih dahulu ke apoteker.',
    };
  }

  if (companion === 'dekongestan') {
    return {
      level: 'Hindari / Waspada Tinggi',
      headline: 'Menyempitkan pembuluh darah & melawan kerja obat hipertensi',
      detail:
        'Pseudoephedrine atau phenylephrine pada obat flu bebas memicu vasokonstriksi dan dapat menaikkan tekanan darah maupun denyut nadi pada semua golongan obat hipertensi.',
      recommendation:
        'Pilih alternatif semprot hidung NaCl steril atau konsultasikan obat pilek non-dekongestan kepada apoteker.',
    };
  }

  if (companion === 'oains') {
    if (group === 'ACEi_ARB' || group === 'DIURETIC') {
      return {
        level: 'Hindari / Waspada Tinggi',
        headline: 'Risiko penurunan efektivitas obat & gangguan fungsi ginjal ("Triple Whammy")',
        detail:
          'OAINS menurunkan aliran darah ginjal dan menahan natrium-air. Bila digabung dengan ACEi/ARB dan/atau diuretik, risiko gagal ginjal akut meningkat bermakna.',
        recommendation:
          'Hindari pemakaian OAINS rutin tanpa izin dokter. Untuk nyeri ringan sementara, konsultasikan penggunaan Paracetamol.',
      };
    }
    return {
      level: 'Perlu Jarak Waktu / Pemantauan',
      headline: 'OAINS dapat menaikkan tekanan darah secara bertahap',
      detail:
        'Penggunaan Ibuprofen atau Asam Mefenamat berulang dapat mengurangi efek penurunan tekanan darah dari CCB maupun Beta Blocker.',
      recommendation:
        'Gunakan hanya atas anjuran dokter dengan durasi sesingkat mungkin sambil memantau tekanan darah.',
    };
  }

  if (companion === 'kalium') {
    if (group === 'ACEi_ARB') {
      return {
        level: 'Hindari / Waspada Tinggi',
        headline: 'Risiko hiperkalemia (kalium darah terlalu tinggi)',
        detail:
          'Golongan ACE Inhibitor dan ARB sudah menahan pengeluaran kalium oleh ginjal. Penambahan suplemen kalium atau garam diet KCl dapat memicu gangguan irama jantung.',
        recommendation:
          'Jangan konsumsi suplemen kalium atau garam KCl tanpa pemantauan kadar elektrolit laboratorium oleh dokter.',
      };
    }
    return {
      level: 'Perlu Jarak Waktu / Pemantauan',
      headline: 'Evaluasi kebutuhan elektrolit bersama dokter/apoteker',
      detail:
        'Pada pengguna diuretik, kalium kadang perlu dipantau melalui pemeriksaan darah; suplemen tidak boleh diminum sembarangan tanpa hasil lab.',
      recommendation:
        'Konsultasikan hasil cek elektrolit dan konsumsi sumber kalium alami (pisang/sayur) secukupnya.',
    };
  }

  if (companion === 'antasida') {
    if (group === 'ACEi_ARB') {
      return {
        level: 'Perlu Jarak Waktu / Pemantauan',
        headline: 'Antasida dapat menurunkan penyerapan Captopril',
        detail:
          'Minum Antasida bersamaan dengan Captopril (atau sebagian Beta Blocker) dapat mengurangi jumlah obat hipertensi yang terserap saluran cerna.',
        recommendation:
          'Beri jeda minimal 2 jam antara waktu minum Captopril dan konsumsi obat maag antasida.',
      };
    }
    return {
      level: 'Perlu Jarak Waktu / Pemantauan',
      headline: 'Beri jeda waktu konsumsi untuk memastikan penyerapan optimal',
      detail:
        'Meski bukan interaksi berat, memberi jeda 1–2 jam antara antasida dan obat rutin membantu kestabilan penyerapan obat.',
      recommendation:
        'Catat jadwal di fitur Pantau & Alarm agar antasida tidak diminum bersamaan dengan tablet pagi.',
    };
  }

  if (companion === 'simvastatin') {
    if (group === 'CCB') {
      return {
        level: 'Hindari / Waspada Tinggi',
        headline: 'Amlodipine & Nifedipine meningkatkan kadar Simvastatin',
        detail:
          'Amlodipine dan Jus Grapefruit menghambat metabolisme hati (CYP3A4), sehingga bila Simvastatin diminum > 20 mg/hari risiko nyeri otot (miopati) meningkat.',
        recommendation:
          'Pastikan dokter mengetahui Anda memakai statin; dosis Simvastatin umumnya dibatasi maksimal 20 mg/hari bila bersama Amlodipine, atau gunakan statin lain (Atorvastatin/Rosuvastatin).',
      };
    }
    return {
      level: 'Relatif Lebih Aman',
      headline: 'Tidak ada batasan dosis khusus CYP3A4 dengan golongan ini',
      detail:
        'Golongan non-CCB pada umumnya tidak meningkatkan kadar Simvastatin secara langsung, namun Jus Grapefruit tetap sebaiknya dibatasi.',
      recommendation:
        'Tetap informasikan seluruh daftar obat kolesterol dan obat harian Anda kepada apoteker saat menebus resep.',
    };
  }

  return {
    level: 'Relatif Lebih Aman',
    headline: 'Umumnya pilihan pereda nyeri yang lebih ramah untuk pasien hipertensi',
    detail:
      'Paracetamol tidak menyebabkan retensi natrium seperti OAINS jika digunakan sesuai dosis lazim (maksimal 3–4 g/hari untuk dewasa sehat tanpa gangguan hati).',
    recommendation:
      'Gunakan dosis efektif terendah bila demam/nyeri, dan hindari produk kombinasi flu yang sudah dicampur dekongestan.',
  };
}

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const MedicationCatalogPage: React.FC<MedicationCatalogPageProps> = ({
  token,
  onOpenAlarmForMed,
  elderlyMode = false,
}) => {
  const [medications, setMedications] = useState<MedicationMonograph[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'Semua Obat' | MedicationCategory>(
    'Semua Obat'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMed, setSelectedMed] = useState<MedicationMonograph | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);
  const [failedCardImages, setFailedCardImages] = useState<Record<string, boolean>>({});

  // Quick Drug Interaction Checker state
  const [checkerGroup, setCheckerGroup] = useState<CheckerDrugGroup>('ACEi_ARB');
  const [checkerCompanion, setCheckerCompanion] = useState<CheckerCompanionId>('oains');
  const interactionAdvice = useMemo(
    () => evaluateQuickInteraction(checkerGroup, checkerCompanion),
    [checkerGroup, checkerCompanion]
  );

  // Interactive Missed-Dose Decision Guide state
  const [missedGroupId, setMissedGroupId] = useState<DrugGroupMissedDoseGuide['id']>('ccb');
  const [missedScenario, setMissedScenario] = useState<MissedDoseTimingScenario>('still-far');
  const [copiedMissedGuide, setCopiedMissedGuide] = useState(false);
  const [catalogViewTab, setCatalogViewTab] = useState<'list' | 'compare' | 'interaction' | 'missed'>('list');
  const [detailTab, setDetailTab] = useState<'overview' | 'missed' | 'effects' | 'interactions'>('overview');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('tensicare_fav_meds');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      // Ignore storage failure
    }
    return [];
  });
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [compareIdA, setCompareIdA] = useState<string>('');
  const [compareIdB, setCompareIdB] = useState<string>('');

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('tensicare_fav_meds', JSON.stringify(next));
      } catch {
        // Ignore storage failure
      }
      return next;
    });
  };

  const missedDecision = useMemo(
    () => buildMissedDoseDecisionSteps(missedGroupId, missedScenario),
    [missedGroupId, missedScenario]
  );

  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const speechSupported = isSpeechSupported();

  const handleCopyMissedDecision = async () => {
    const ok = await copyTextToClipboard(missedDecision.whatsappText);
    if (ok) {
      setCopiedMissedGuide(true);
      setTimeout(() => setCopiedMissedGuide(false), 2600);
    }
  };

  useEffect(() => {
    const unsub = subscribeSpeechStatus(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadMeds() {
      setLoading(true);
      setError(null);
      try {
        const url = token ? '/api/medications' : '/api/public/medications';
        const headers: Record<string, string> =
          token && token !== 'cookie-session' ? { Authorization: `Bearer ${token}` } : {};
        const res = await fetch(url, {
          credentials: 'include',
          headers,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Gagal memuat katalog obat.');
        }
        if (!cancelled) {
          setMedications(data.medications || []);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Gagal memuat katalog obat.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadMeds();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const filteredMeds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return medications.filter((m) => {
      const catOk = selectedCategory === 'Semua Obat' || m.category === selectedCategory;
      const favOk = !onlyFavorites || favoriteIds.includes(m.id);
      const searchOk =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.shortSummary.toLowerCase().includes(q);
      return catOk && favOk && searchOk;
    });
  }, [medications, selectedCategory, searchQuery, onlyFavorites, favoriteIds]);

  const compareMedA = useMemo(
    () => medications.find((m) => m.id === compareIdA) || medications[0] || null,
    [medications, compareIdA]
  );
  const compareMedB = useMemo(
    () =>
      medications.find((m) => m.id === compareIdB) ||
      medications[1] ||
      medications[0] ||
      null,
    [medications, compareIdB]
  );

  const handleOpenDetail = (med: MedicationMonograph) => {
    stopSpeech();
    setSelectedMed(med);
    setDetailTab('overview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (token) {
      const headers: Record<string, string> = { 'X-Requested-With': 'TENSI-CARE' };
      if (token !== 'cookie-session') headers.Authorization = `Bearer ${token}`;
      fetch(`/api/medications/${med.id}/track`, {
        method: 'POST',
        credentials: 'include',
        headers,
      }).catch(() => {});
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white dark:bg-[#161E2E] rounded-3xl p-8 border border-[#2F3A55]/10 dark:border-white/12 space-y-5">
          <div className="h-7 w-56 bg-[#E7E2DE] dark:bg-[#1E293D] rounded-lg" />
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-56 bg-[#E7E2DE]/55 dark:bg-[#1E293D] rounded-2xl" />
            ))}
          </div>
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
            Katalog Obat Tidak Dapat Dimuat
          </h1>
          <p className="text-[1rem] text-[#6E6F73] dark:text-[#A6B2C7]">{error}</p>
        </div>
      </div>
    );
  }

  const selectedPhotoInfo = selectedMed ? getMedicationPhotoInfo(selectedMed) : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Category Sidebar */}
          <aside className="lg:col-span-4 xl:col-span-3 bg-white dark:bg-[#161E2E] rounded-3xl p-4 sm:p-5 border border-[#2F3A55]/10 dark:border-white/12 shadow-[0_8px_24px_-10px_rgba(47,58,85,0.08)] lg:sticky lg:top-24 space-y-3">
            <div className="flex items-center gap-2.5 px-1.5">
              <span className="w-8 h-8 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420] flex items-center justify-center shrink-0">
                <Tablets className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight">
                  Katalog Obat
                </h2>
                <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">
                  Golongan Antihipertensi
                </p>
              </div>
            </div>

            <nav
              aria-label="Kategori Obat Antihipertensi"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5"
            >
              {CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setSelectedMed(null);
                    }}
                    className={`w-full text-left px-3 py-2.5 min-h-[44px] rounded-2xl flex items-center gap-2.5 text-sm transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420] font-semibold shadow-[0_6px_16px_-8px_rgba(47,58,85,0.4)]'
                        : 'bg-[#F5F6F3]/65 dark:bg-[#1E293D]/80 text-[#6E6F73] dark:text-[#A6B2C7] hover:bg-[#E7E2DE]/65 dark:hover:bg-[#1E293D] hover:text-[#2F3A55] dark:hover:text-white'
                    }`}
                  >
                    <span
                      className={
                        isActive
                          ? 'text-[#DCE6F7] dark:text-[#0E1420]'
                          : 'text-[#5C6B8A] dark:text-[#8DA5D1]'
                      }
                    >
                      {CATEGORY_ICON[cat]}
                    </span>
                    <span className="truncate">{cat}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Medication Catalog or Detail View */}
          <section className="lg:col-span-8 xl:col-span-9 bg-white dark:bg-[#161E2E] rounded-3xl p-5 sm:p-7 lg:p-8 border border-[#2F3A55]/10 dark:border-white/12 shadow-[0_10px_30px_-12px_rgba(47,58,85,0.10)] space-y-6">
            <AnimatePresence mode="wait">
              {selectedMed && selectedPhotoInfo ? (
                <motion.div
                  key={selectedMed.id}
                  initial={{ opacity: 0.01, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0.01, y: -6 }}
                  transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
                  className="space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeech();
                        setSelectedMed(null);
                      }}
                      className="inline-flex items-center gap-2 px-4 min-h-[46px] rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE]/70 dark:hover:bg-[#26334B] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Kembali ke Katalog</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {speechSupported && (
                        <button
                          type="button"
                          onClick={() => {
                            const guide = findMissedDoseGuideForDrug(
                              selectedMed.name,
                              selectedMed.category
                            );
                            const fullText = [
                              `${selectedMed.name}, golongan ${selectedMed.category}`,
                              selectedMed.shortSummary,
                              `Cara kerja obat: ${selectedMed.mechanism}`,
                              `Penggunaan umum: ${selectedMed.generalUsage}`,
                              `Jika lupa minum obat: ${guide.missedDoseRule}`,
                              `Efek samping ringan: ${selectedMed.commonSideEffects.join(', ')}`,
                            ].join('. ');
                            toggleIndonesianSpeech(`med-${selectedMed.id}`, fullText);
                          }}
                          className={`inline-flex items-center gap-2 px-4 min-h-[44px] rounded-2xl border text-sm font-semibold transition-colors cursor-pointer ${
                            activeSpeechId === `med-${selectedMed.id}`
                              ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] border-[#2F3A55] text-white dark:text-[#0E1420]'
                              : 'bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border-[#2F3A55]/15 dark:border-white/15 text-[#2F3A55] dark:text-[#EBF0F7]'
                          }`}
                        >
                          {activeSpeechId === `med-${selectedMed.id}` ? (
                            <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          ) : (
                            <Volume2 className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>
                            {activeSpeechId === `med-${selectedMed.id}`
                              ? 'Hentikan Suara'
                              : 'Bacakan Obat'}
                          </span>
                        </button>
                      )}

                      {onOpenAlarmForMed && (
                        <button
                          type="button"
                          onClick={() => onOpenAlarmForMed(selectedMed.name)}
                          className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-2xl bg-[#2F3A55] dark:bg-[#8DA5D1] hover:bg-[#5C6B8A] dark:hover:bg-[#A6BAE0] text-[#F5F6F3] dark:text-[#0E1420] text-sm font-semibold transition-colors cursor-pointer"
                        >
                          <BellRing className="w-4 h-4" aria-hidden="true" />
                          <span>Atur Alarm Obat Ini</span>
                        </button>
                      )}

                      <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#5C6B8A] dark:text-[#8DA5D1]">
                        <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Edukasi Farmasi (Baca Saja)</span>
                      </span>
                    </div>
                  </div>

                  {/* Detail Header with Photo + Tablet Morphology Visual */}
                  <div className="rounded-3xl bg-[#F5F6F3] dark:bg-[#1E293D]/80 p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center border border-[#2F3A55]/10 dark:border-white/10">
                    <div className="md:col-span-5 space-y-3">
                      <div className="relative rounded-2xl overflow-hidden bg-white dark:bg-[#0E1420] border border-[#2F3A55]/12 dark:border-white/10 aspect-[4/3]">
                        {failedCardImages[selectedMed.id] ? (
                          <div className="w-full h-full flex items-center justify-center bg-[#E7E2DE]/45 dark:bg-[#161E2E] p-4">
                            <MedicationVisual
                              variant={selectedMed.capsuleVariant}
                              category={selectedMed.category}
                              drugName={selectedMed.name}
                              className="w-36 h-20"
                            />
                          </div>
                        ) : (
                          <img
                            src={selectedPhotoInfo.imageUrl}
                            alt={selectedPhotoInfo.imageAlt}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedCardImages((prev) => ({
                                ...prev,
                                [selectedMed.id]: true,
                              }))
                            }
                            className="w-full h-full object-cover object-center"
                          />
                        )}
                      </div>

                      <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-white/10 p-3 flex items-center gap-3">
                        <div className="w-16 h-11 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] flex items-center justify-center shrink-0">
                          <MedicationVisual
                            variant={selectedMed.capsuleVariant}
                            category={selectedMed.category}
                            drugName={selectedMed.name}
                            className="w-14 h-9"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug">
                            {selectedPhotoInfo.dosageFormLabel}
                          </p>
                          <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-snug mt-0.5">
                            {selectedPhotoInfo.shapeNote}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-7 space-y-2.5 text-left">
                      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
                        <span className="font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                          {selectedMed.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedMed.genericName}</span>
                      </div>
                      <h1 className="font-display text-[1.75rem] sm:text-[2.125rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight">
                        {selectedMed.name}
                      </h1>
                      <ArterialPulseAccent />
                      <p className="text-[1rem] sm:text-[1.0625rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed pt-1">
                        {selectedMed.shortSummary}
                      </p>

                      {selectedMed.commonStrengths && selectedMed.commonStrengths.length > 0 && (
                        <div className="pt-2 border-t border-[#2F3A55]/10 dark:border-white/10 text-xs sm:text-sm text-[#2F3A55] dark:text-[#EBF0F7] flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <span className="font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                            Kekuatan Sediaan Umum di Faskes:
                          </span>
                          <span className="font-mono tabular-nums font-semibold">
                            {selectedMed.commonStrengths.join(' · ')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Detail Section Switcher to eliminate vertical scroll fatigue */}
                  <div
                    role="tablist"
                    aria-label="Bagian Informasi Obat"
                    className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/12 dark:border-white/12"
                  >
                    {(
                      [
                        { id: 'overview' as const, label: 'Cara Kerja & 3D' },
                        { id: 'missed' as const, label: 'Jika Lupa Minum' },
                        { id: 'effects' as const, label: 'Efek & Tanda IGD' },
                        { id: 'interactions' as const, label: 'Interaksi & Larangan' },
                      ]
                    ).map((t) => {
                      const active = detailTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setDetailTab(t.id)}
                          className={`min-h-[44px] px-2 py-1.5 rounded-xl text-xs sm:text-[0.8125rem] font-bold leading-tight text-center transition-colors cursor-pointer sm:whitespace-nowrap break-words ${
                            active
                              ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] shadow-xs'
                              : 'text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-white dark:hover:bg-[#161E2E]'
                          }`}
                        >
                          {t.label}
                        </button>
                      );
                    })}
                  </div>

                  {detailTab === 'overview' && (
                    <div className="space-y-5">
                      {selectedMed.indication && (
                        <div className="rounded-2xl p-5 bg-[#E7E2DE]/35 dark:bg-[#1E293D]/70 border border-[#2F3A55]/10 dark:border-white/10 space-y-2">
                          <h2 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-white/10 flex items-center justify-center text-[#2F3A55] dark:text-[#DCE6F7] shrink-0">
                              <Target className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <span>Indikasi &amp; Tujuan Terapi</span>
                          </h2>
                          <p className="text-[0.96875rem] sm:text-[1.03125rem] leading-relaxed text-[#2F3A55]/90 dark:text-[#DCE6F7] pl-10">
                            {selectedMed.indication}
                          </p>
                        </div>
                      )}

                      {/* Interactive 3D Animated Mechanism-of-Action Illustration */}
                      <Mechanism3DSafetyBoundary>
                        <Suspense
                          fallback={
                            <div className="rounded-3xl h-[340px] bg-[#EFF3FA] dark:bg-[#131B2B] border border-[#2F3A55]/12 dark:border-white/12 flex items-center justify-center text-sm font-medium text-[#5C6B8A] dark:text-[#8DA5D1]">
                              Memuat visual cara kerja obat...
                            </div>
                          }
                        >
                          <MedicationMechanism3D medication={selectedMed} />
                        </Suspense>
                      </Mechanism3DSafetyBoundary>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="rounded-2xl p-5 bg-[#F5F6F3] dark:bg-[#1E293D]/60 border border-[#2F3A55]/10 dark:border-white/10 space-y-2.5">
                      <h2 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-white/10 flex items-center justify-center text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0">
                          <Activity className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <span>Cara Kerja Obat</span>
                      </h2>
                      <p className="text-[0.96875rem] sm:text-[1rem] leading-relaxed text-[#2F3A55]/90 dark:text-[#DCE6F7]">
                        {selectedMed.mechanism}
                      </p>
                    </div>

                    <div className="rounded-2xl p-5 bg-[#E7E2DE]/45 dark:bg-[#1E293D]/80 border border-[#2F3A55]/10 dark:border-white/10 space-y-2.5">
                      <h2 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-white/10 flex items-center justify-center text-[#2F3A55] dark:text-[#DCE6F7] shrink-0">
                          <Clock className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <span>Informasi Penggunaan Umum</span>
                      </h2>
                      <p className="text-[0.96875rem] sm:text-[1rem] leading-relaxed text-[#2F3A55]/90 dark:text-[#DCE6F7]">
                        {selectedMed.generalUsage}
                      </p>
                    </div>
                  </div>
                    </div>
                  )}

                  {/* Missed-Dose Pharmacist Safety Guidance */}
                  {detailTab === 'missed' && (() => {
                    const guide = findMissedDoseGuideForDrug(
                      selectedMed.name,
                      selectedMed.category
                    );
                    const detailMissedSpeech = `Jika lupa minum ${selectedMed.name}, golongan ${guide.label}. ${guide.missedDoseRule} Jangan pernah menggandakan dosis sekaligus. Perhatian: ${guide.criticalWarning}`;
                    return (
                      <div className="rounded-2xl p-5 bg-[#F5F6F3] dark:bg-[#1E293D]/75 border border-[#2F3A55]/14 dark:border-white/10 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] flex items-center justify-center shrink-0">
                              <HelpCircle className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <span>Jika Lupa Minum Obat ({guide.label})</span>
                          </h2>
                          {speechSupported && (
                            <button
                              type="button"
                              onClick={() =>
                                toggleIndonesianSpeech(
                                  `detail-missed-${selectedMed.id}`,
                                  detailMissedSpeech
                                )
                              }
                              className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl text-xs font-semibold border cursor-pointer ${
                                activeSpeechId === `detail-missed-${selectedMed.id}`
                                  ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-[#2F3A55]'
                                  : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] border-[#2F3A55]/15'
                              }`}
                            >
                              {activeSpeechId === `detail-missed-${selectedMed.id}` ? (
                                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                              ) : (
                                <Volume2 className="w-4 h-4" aria-hidden="true" />
                              )}
                              <span>
                                {activeSpeechId === `detail-missed-${selectedMed.id}`
                                  ? 'Hentikan Suara'
                                  : 'Bacakan Aturan Lupa'}
                              </span>
                            </button>
                          )}
                        </div>
                        <MissedDoseVisualDiagram compact />

                        <p className="text-[0.9375rem] sm:text-[1rem] leading-relaxed text-[#2F3A55]/90 dark:text-[#DCE6F7]">
                          {guide.missedDoseRule} <strong>Jangan pernah menggandakan dosis sekaligus.</strong>
                        </p>
                        <p className="text-xs sm:text-sm text-[#5C6B8A] dark:text-[#8DA5D1] font-medium">
                          Perhatian khusus: {guide.criticalWarning}
                        </p>
                      </div>
                    );
                  })()}

                  {detailTab === 'interactions' && (
                    <div className="space-y-5">
                  {(selectedMed.contraindications?.length ||
                    selectedMed.specialPrecautions?.length ||
                    selectedMed.pregnancyWarning) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {selectedMed.contraindications && selectedMed.contraindications.length > 0 && (
                        <div className="rounded-2xl p-5 bg-white dark:bg-[#1E293D]/55 border border-[#2F3A55]/15 dark:border-white/10 space-y-3">
                          <h2 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-xl bg-[#E7E2DE]/70 dark:bg-[#161E2E] flex items-center justify-center text-[#2F3A55] dark:text-[#DCE6F7] shrink-0">
                              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <span>Kontraindikasi</span>
                          </h2>
                          <ul className="space-y-2 text-[0.9375rem] sm:text-[1rem] text-[#2F3A55] dark:text-[#DCE6F7]">
                            {selectedMed.contraindications.map((item, i) => (
                              <li key={i} className="flex items-start gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className="w-1.5 h-1.5 rounded-full bg-[#5C6B8A] dark:bg-[#8DA5D1] shrink-0 mt-2.5"
                                />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="rounded-2xl p-5 bg-white dark:bg-[#1E293D]/55 border border-[#2F3A55]/15 dark:border-white/10 space-y-3">
                        <h2 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-xl bg-[#E7E2DE]/70 dark:bg-[#161E2E] flex items-center justify-center text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0">
                            <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                          </span>
                          <span>Perhatian Khusus &amp; Kehamilan</span>
                        </h2>
                        {selectedMed.specialPrecautions && selectedMed.specialPrecautions.length > 0 && (
                          <ul className="space-y-2 text-[0.9375rem] sm:text-[1rem] text-[#2F3A55] dark:text-[#DCE6F7]">
                            {selectedMed.specialPrecautions.map((item, i) => (
                              <li key={i} className="flex items-start gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className="w-1.5 h-1.5 rounded-full bg-[#5C6B8A] dark:bg-[#8DA5D1] shrink-0 mt-2.5"
                                />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {selectedMed.pregnancyWarning && (
                          <p className="text-[0.875rem] sm:text-[0.9375rem] text-[#5C6B8A] dark:text-[#9CB3DF] font-medium pt-2.5 border-t border-[#2F3A55]/10 dark:border-white/10 flex items-start gap-2">
                            <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>Kehamilan &amp; Menyusui: {selectedMed.pregnancyWarning}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {selectedMed.drugInteractions && selectedMed.drugInteractions.length > 0 && (
                    <div className="rounded-2xl p-5 bg-[#F5F6F3] dark:bg-[#1E293D]/60 border border-[#2F3A55]/12 dark:border-white/10 space-y-3">
                      <h2 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-white/10 flex items-center justify-center text-[#2F3A55] dark:text-[#DCE6F7] shrink-0">
                          <FlaskConical className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <span>Interaksi Obat, Suplemen &amp; Herbal yang Perlu Diwaspadai</span>
                      </h2>
                      <ul className="space-y-2.5 text-[0.9375rem] sm:text-[1rem] text-[#2F3A55] dark:text-[#DCE6F7]">
                        {selectedMed.drugInteractions.map((item, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <AlertTriangle className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-1" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedMed.references && selectedMed.references.length > 0 && (
                    <div className="rounded-2xl p-5 bg-[#F5F6F3] dark:bg-[#1E293D]/60 border border-[#2F3A55]/10 dark:border-white/10 space-y-2.5">
                      <h2 className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
                        <BookMarked className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                        <span>Referensi Monografi</span>
                      </h2>
                      <ul className="space-y-1.5 text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
                        {selectedMed.references.map((ref) => (
                          <li key={ref.id} className="flex flex-wrap items-baseline gap-1.5">
                            <span>
                              • <strong className="text-[#2F3A55] dark:text-[#EBF0F7] font-medium">{ref.title}</strong> —{' '}
                              {ref.institutionOrAuthor} ({ref.year})
                            </span>
                            {ref.urlOrDoi && ref.urlOrDoi.startsWith('https://') && (
                              <a
                                href={ref.urlOrDoi}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#5C6B8A] dark:text-[#8DA5D1] hover:text-[#2F3A55] dark:hover:text-white underline underline-offset-2"
                              >
                                <span>Sumber</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                    </div>
                  )}

                  {detailTab === 'effects' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="rounded-2xl p-5 bg-white dark:bg-[#1E293D]/55 border border-[#2F3A55]/12 dark:border-white/10 space-y-3">
                      <h2 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-[#F5F6F3] dark:bg-[#161E2E] flex items-center justify-center text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0">
                          <ClipboardList className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <span>Efek Samping Ringan yang Dapat Muncul</span>
                      </h2>
                      <ul className="space-y-2.5">
                        {selectedMed.commonSideEffects.map((item, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-[0.9375rem] sm:text-[1rem] text-[#2F3A55] dark:text-[#DCE6F7]">
                            <CheckCircle2 className="w-5 h-5 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-2xl p-5 bg-[#2F3A55] dark:bg-[#0E1420] text-[#F5F6F3] border border-[#2F3A55] dark:border-white/15 space-y-3">
                      <h2 className="text-base sm:text-lg font-bold flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center text-[#F5F6F3] shrink-0">
                          <Siren className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <span>Kapan Harus Menghubungi Dokter / IGD</span>
                      </h2>
                      <ul className="space-y-2.5">
                        {selectedMed.seekDoctorWhen.map((item, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-[0.9375rem] sm:text-[1rem] text-[#E7E2DE] dark:text-[#DCE6F7]">
                            <AlertTriangle className="w-4 h-4 text-[#DCE6F7] shrink-0 mt-1" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  )}

                  <div className="rounded-2xl p-4 bg-[#E7E2DE]/50 dark:bg-[#1E293D] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#2F3A55] dark:text-[#EBF0F7]">
                    <span className="inline-flex items-center gap-2">
                      <Info className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
                      <span>
                        Informasi obat bersifat edukatif dan tidak menggantikan resep atau saran apoteker.
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#5C6B8A] dark:text-[#8DA5D1] font-medium shrink-0">
                      <Stethoscope className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {selectedMed.validationStatus === 'validated'
                          ? `Tervalidasi: ${selectedMed.validatedBy}`
                          : selectedMed.validatedBy}
                      </span>
                    </span>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="catalog-grid"
                  initial={{ opacity: 0.01, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0.01, y: -6 }}
                  transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
                  className="space-y-6"
                >
                  {/* Editorial Tablet & Blister Visual Showcase Banner */}
                  <div className="rounded-3xl overflow-hidden bg-gradient-to-br from-[#F5F6F3] to-[#E7E2DE]/55 dark:from-[#1E293D] dark:to-[#161E2E] border border-[#2F3A55]/12 dark:border-white/12 grid grid-cols-1 md:grid-cols-12 items-stretch">
                    <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <p className="text-[0.6875rem] font-semibold tracking-[0.15em] text-[#5C6B8A] dark:text-[#8DA5D1] uppercase flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Kenali Sediaan Tablet Antihipertensi</span>
                        </p>
                        <h1 className="font-display text-[1.5rem] sm:text-[1.75rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight">
                          Katalog Obat Hipertensi
                        </h1>
                        <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed">
                          Pelajari cara kerja, bentuk sediaan tablet umum di apotek/faskes Indonesia,
                          waktu konsumsi, serta interaksi yang perlu diwaspadai.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs text-[#2F3A55] dark:text-[#EBF0F7] pt-1">
                        <div className="flex items-center gap-2 bg-white/85 dark:bg-[#161E2E]/90 rounded-xl px-3 py-2 border border-[#2F3A55]/10 dark:border-white/10">
                          <Box className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
                          <span className="truncate font-medium">Cara Kerja Obat</span>
                        </div>
                        <div className="flex items-center gap-2 bg-white/85 dark:bg-[#161E2E]/90 rounded-xl px-3 py-2 border border-[#2F3A55]/10 dark:border-white/10">
                          <Clock className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
                          <span className="truncate font-medium">Jadwal Minum Teratur</span>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-5 relative min-h-[175px] bg-[#2F3A55]/10 dark:bg-[#0E1420]/50">
                      {bannerImgFailed ? (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#2F3A55] to-[#5C6B8A] text-white p-6">
                          <Tablets className="w-10 h-10 opacity-90" aria-hidden="true" />
                        </div>
                      ) : (
                        <img
                          src={MEDICATION_CATALOG_BANNER_URL}
                          alt="Ilustrasi tablet obat antihipertensi dalam blister dan kotak jadwal minum obat harian bersama segelas air putih"
                          referrerPolicy="no-referrer"
                          onError={() => setBannerImgFailed(true)}
                          className="w-full h-full object-cover object-center"
                        />
                      )}
                    </div>
                  </div>

                  {/* Segmented Catalog Tool Bar (cuts scroll before medication cards) */}
                  <div
                    role="tablist"
                    aria-label="Menu Katalog dan Skrining Farmasi"
                    className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/12 dark:border-white/12"
                  >
                    {(
                      [
                        { id: 'list' as const, label: 'Daftar Obat', meta: `${filteredMeds.length}` },
                        { id: 'compare' as const, label: 'Bandingkan', meta: '2 Obat' },
                        { id: 'interaction' as const, label: 'Cek Interaksi', meta: 'Obat/Jamu' },
                        { id: 'missed' as const, label: 'Lupa Minum', meta: 'Panduan' },
                      ]
                    ).map((t) => {
                      const active = catalogViewTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setCatalogViewTab(t.id)}
                          className={`min-h-[44px] px-2 py-1.5 sm:px-3.5 rounded-xl text-xs sm:text-sm font-bold leading-tight text-center flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors cursor-pointer sm:whitespace-nowrap ${
                            active
                              ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] shadow-xs'
                              : 'text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-white dark:hover:bg-[#161E2E]'
                          }`}
                        >
                          <span className="break-words">{t.label}</span>
                          <span className={`text-[0.65625rem] font-mono ${active ? 'opacity-90' : 'text-[#5C6B8A] dark:text-[#8DA5D1]'}`}>
                            ({t.meta})
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Side-by-Side 2-Drug Comparison Tab */}
                  {catalogViewTab === 'compare' && compareMedA && compareMedB && (
                    <div className="rounded-3xl bg-[#F5F6F3] dark:bg-[#1E293D]/70 border border-[#2F3A55]/12 dark:border-white/12 p-4 sm:p-5 space-y-4">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420] flex items-center justify-center shrink-0">
                          <GitCompareArrows className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div>
                          <h2 className="text-sm sm:text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                            Bandingkan 2 Obat Antihipertensi
                          </h2>
                          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                            Lihat perbedaan golongan, cara kerja, efek samping, dan aturan lupa dosis secara berdampingan
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label htmlFor="compare-med-a" className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                            Obat Pertama
                          </label>
                          <select
                            id="compare-med-a"
                            value={compareMedA.id}
                            onChange={(e) => setCompareIdA(e.target.value)}
                            className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-white/15 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                          >
                            {medications.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} ({m.category})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="compare-med-b" className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                            Obat Kedua
                          </label>
                          <select
                            id="compare-med-b"
                            value={compareMedB.id}
                            onChange={(e) => setCompareIdB(e.target.value)}
                            className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-white/15 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                          >
                            {medications.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} ({m.category})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="overflow-x-auto rounded-2xl border border-[#2F3A55]/12 dark:border-white/12 bg-white dark:bg-[#161E2E]">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                          <thead>
                            <tr className="bg-[#2F3A55] dark:bg-[#0E1420] text-[#F5F6F3]">
                              <th className="p-3 w-[28%] font-semibold">Aspek Perbandingan</th>
                              <th className="p-3 w-[36%] font-bold">{compareMedA.name}</th>
                              <th className="p-3 w-[36%] font-bold">{compareMedB.name}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#2F3A55]/10 dark:divide-white/10">
                            <tr>
                              <td className="p-3 font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">Golongan</td>
                              <td className="p-3 text-[#2F3A55] dark:text-[#EBF0F7]">{compareMedA.category}</td>
                              <td className="p-3 text-[#2F3A55] dark:text-[#EBF0F7]">{compareMedB.category}</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">Target Kerja</td>
                              <td className="p-3 text-[#2F3A55] dark:text-[#EBF0F7]">{resolveMedicationMechanism3D(compareMedA).targetSite}</td>
                              <td className="p-3 text-[#2F3A55] dark:text-[#EBF0F7]">{resolveMedicationMechanism3D(compareMedB).targetSite}</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">Aturan Pakai Umum</td>
                              <td className="p-3 text-[#2F3A55] dark:text-[#EBF0F7]">{compareMedA.generalUsage}</td>
                              <td className="p-3 text-[#2F3A55] dark:text-[#EBF0F7]">{compareMedB.generalUsage}</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">Efek Samping Umum</td>
                              <td className="p-3 text-[#2F3A55] dark:text-[#EBF0F7]">{compareMedA.commonSideEffects.join(', ')}</td>
                              <td className="p-3 text-[#2F3A55] dark:text-[#EBF0F7]">{compareMedB.commonSideEffects.join(', ')}</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">Bila Lupa Minum</td>
                              <td className="p-3 text-[#2F3A55] dark:text-[#EBF0F7]">{findMissedDoseGuideForDrug(compareMedA.name, compareMedA.category).missedDoseRule}</td>
                              <td className="p-3 text-[#2F3A55] dark:text-[#EBF0F7]">{findMissedDoseGuideForDrug(compareMedB.name, compareMedB.category).missedDoseRule}</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">Kehamilan</td>
                              <td className="p-3 text-[#2F3A55] dark:text-[#EBF0F7]">{compareMedA.pregnancyWarning || 'Konsultasikan dokter sebelum digunakan.'}</td>
                              <td className="p-3 text-[#2F3A55] dark:text-[#EBF0F7]">{compareMedB.pregnancyWarning || 'Konsultasikan dokter sebelum digunakan.'}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Quick Interactive Drug Interaction Checker (Clinical Pharmacy Feature) */}
                  {catalogViewTab === 'interaction' && (
                  <div className="rounded-3xl bg-[#F5F6F3] dark:bg-[#1E293D]/70 border border-[#2F3A55]/12 dark:border-white/12 p-4 sm:p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420] flex items-center justify-center shrink-0">
                          <FlaskConical className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div>
                          <h2 className="text-sm sm:text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                            Cek Cepat Interaksi Obat Warung, Flu &amp; Jamu
                          </h2>
                          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                            Simulasi skrining farmasi sebelum mengonsumsi obat bebas atau suplemen pendamping
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label
                          htmlFor="checker-drug-group"
                          className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7]"
                        >
                          1. Obat Hipertensi yang Anda Minum
                        </label>
                        <select
                          id="checker-drug-group"
                          value={checkerGroup}
                          onChange={(e) => setCheckerGroup(e.target.value as CheckerDrugGroup)}
                          className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-white/15 text-xs sm:text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                        >
                          {CHECKER_DRUG_GROUPS.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="checker-companion"
                          className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7]"
                        >
                          2. Obat Tambahan / Herbal yang Ingin Dicek
                        </label>
                        <select
                          id="checker-companion"
                          value={checkerCompanion}
                          onChange={(e) => setCheckerCompanion(e.target.value as CheckerCompanionId)}
                          className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-white/15 text-xs sm:text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                        >
                          {CHECKER_COMPANIONS.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div
                      className={`rounded-2xl p-4 border space-y-1.5 ${
                        interactionAdvice.level === 'Hindari / Waspada Tinggi'
                          ? 'bg-[#2F3A55] text-[#F5F6F3] border-[#2F3A55] dark:bg-[#0E1420] dark:border-[#8DA5D1]/40'
                          : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] border-[#2F3A55]/12 dark:border-white/12'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                          {interactionAdvice.level === 'Relatif Lebih Aman' ? (
                            <ShieldCheck className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" />
                          ) : (
                            <AlertTriangle
                              className={`w-4 h-4 shrink-0 ${
                                interactionAdvice.level === 'Hindari / Waspada Tinggi'
                                  ? 'text-[#DCE6F7]'
                                  : 'text-[#5C6B8A] dark:text-[#8DA5D1]'
                              }`}
                            />
                          )}
                          <span>{interactionAdvice.level}</span>
                        </div>

                        {speechSupported && (
                          <button
                            type="button"
                            onClick={() =>
                              toggleIndonesianSpeech(
                                'catalog-interaction',
                                `${interactionAdvice.level}. ${interactionAdvice.headline}. ${interactionAdvice.detail} Saran apoteker: ${interactionAdvice.recommendation}`
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-xl text-xs font-semibold cursor-pointer ${
                              interactionAdvice.level === 'Hindari / Waspada Tinggi'
                                ? 'bg-white/15 hover:bg-white/25 text-white'
                                : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7]'
                            }`}
                          >
                            {activeSpeechId === 'catalog-interaction' ? (
                              <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>
                              {activeSpeechId === 'catalog-interaction' ? 'Hentikan' : 'Bacakan'}
                            </span>
                          </button>
                        )}
                      </div>
                      <p className="text-sm sm:text-[0.9375rem] font-bold">{interactionAdvice.headline}</p>
                      <p
                        className={`text-xs sm:text-sm leading-relaxed ${
                          interactionAdvice.level === 'Hindari / Waspada Tinggi'
                            ? 'text-[#E7E2DE]/95'
                            : 'text-[#6E6F73] dark:text-[#A6B2C7]'
                        }`}
                      >
                        {interactionAdvice.detail}
                      </p>
                      <p
                        className={`text-xs font-semibold pt-1 ${
                          interactionAdvice.level === 'Hindari / Waspada Tinggi'
                            ? 'text-[#DCE6F7]'
                            : 'text-[#5C6B8A] dark:text-[#8DA5D1]'
                        }`}
                      >
                        Saran Apoteker: {interactionAdvice.recommendation}
                      </p>
                    </div>
                  </div>
                  )}

                  {/* Interactive 3-Step Missed-Dose Safety Guide (Panduan Langkah Aman Jika Lupa Minum Obat) */}
                  {catalogViewTab === 'missed' && (
                  <div className="rounded-3xl bg-[#E7E2DE]/45 dark:bg-[#1E293D]/80 border border-[#2F3A55]/14 dark:border-white/12 p-4 sm:p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-[#F5F6F3] dark:text-[#0E1420] flex items-center justify-center shrink-0">
                          <HelpCircle className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div>
                          <h2 className="text-sm sm:text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                            Panduan Langkah Aman Jika Lupa Minum Obat
                          </h2>
                          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                            Pilih golongan obat &amp; kapan Anda teringat untuk melihat langkah aman apoteker
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {speechSupported && (
                          <button
                            type="button"
                            onClick={() =>
                              toggleIndonesianSpeech(
                                'catalog-missed-guide',
                                missedDecision.speakableSummary
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl text-xs font-bold border cursor-pointer ${
                              activeSpeechId === 'catalog-missed-guide'
                                ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-[#2F3A55]'
                                : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] border-[#2F3A55]/15'
                            }`}
                          >
                            {activeSpeechId === 'catalog-missed-guide' ? (
                              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                            ) : (
                              <Volume2 className="w-4 h-4" aria-hidden="true" />
                            )}
                            <span>
                              {activeSpeechId === 'catalog-missed-guide'
                                ? 'Hentikan Suara'
                                : 'Bacakan Langkah Aman'}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleCopyMissedDecision}
                          className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-white dark:bg-[#161E2E] hover:bg-[#F5F6F3] border border-[#2F3A55]/15 text-xs font-bold text-[#2F3A55] dark:text-[#EBF0F7] cursor-pointer"
                        >
                          {copiedMissedGuide ? (
                            <Check className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Copy className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>{copiedMissedGuide ? 'Tersalin!' : 'Salin (WhatsApp)'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                          1. Pilih Golongan Obat Anda:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {DRUG_GROUP_MISSED_DOSE_GUIDES.map((g) => (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => setMissedGroupId(g.id)}
                              aria-pressed={missedGroupId === g.id}
                              className={`px-3 min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                                missedGroupId === g.id
                                  ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                                  : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] border border-[#2F3A55]/12'
                              }`}
                            >
                              {g.examples.split(',')[0]} ({g.label.split(' ')[0]})
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                          2. Kapan Anda Baru Teringat?
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setMissedScenario('still-far')}
                            aria-pressed={missedScenario === 'still-far'}
                            className={`text-left px-3.5 py-2.5 min-h-[46px] rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                              missedScenario === 'still-far'
                                ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-[#2F3A55]'
                                : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] border-[#2F3A55]/12'
                            }`}
                          >
                            Masih jauh dari jadwal berikutnya (baru terlewat)
                          </button>
                          <button
                            type="button"
                            onClick={() => setMissedScenario('near-next')}
                            aria-pressed={missedScenario === 'near-next'}
                            className={`text-left px-3.5 py-2.5 min-h-[46px] rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                              missedScenario === 'near-next'
                                ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-[#2F3A55]'
                                : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] border-[#2F3A55]/12'
                            }`}
                          >
                            Sudah dekat jadwal berikutnya / sudah malam (untuk HCT)
                          </button>
                        </div>
                      </div>

                      <MissedDoseVisualDiagram compact />

                      <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/14 dark:border-white/12 p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5C6B8A] dark:text-[#8DA5D1]">
                            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{missedDecision.statusBadge}</span>
                          </span>
                          <span className="text-[0.6875rem] font-medium text-[#6E6F73] dark:text-[#A6B2C7]">
                            {missedDecision.guide.label} · {missedDecision.guide.examples}
                          </span>
                        </div>
                        <p className={`font-bold text-[#2F3A55] dark:text-[#EBF0F7] ${elderlyMode ? 'text-base sm:text-lg' : 'text-sm sm:text-base'}`}>
                          {missedDecision.headline}
                        </p>
                        <ol className="space-y-1.5 text-xs sm:text-sm text-[#2F3A55]/90 dark:text-[#DCE6F7] leading-relaxed">
                          {missedDecision.steps.map((stepText, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="w-5 h-5 rounded-full bg-[#F5F6F3] dark:bg-[#1E293D] text-[0.6875rem] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <span>{stepText}</span>
                            </li>
                          ))}
                        </ol>
                        <div className="rounded-xl bg-[#2F3A55] dark:bg-[#0E1420] text-[#F5F6F3] p-3 text-xs leading-relaxed flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-[#DCE6F7] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>
                            <strong>Larangan &amp; Waspada:</strong> {missedDecision.neverDo}{' '}
                            {missedDecision.guide.criticalWarning}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  )}

                  {catalogViewTab === 'list' && (
                    <div className="space-y-5">
                  {/* Search Input Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
                      <Stethoscope className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
                      <span>
                        Menampilkan{' '}
                        <strong className="text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                          {filteredMeds.length}
                        </strong>{' '}
                        monografi obat ({selectedCategory})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setOnlyFavorites((v) => !v)}
                        aria-pressed={onlyFavorites}
                        className={`min-h-[46px] px-3.5 rounded-2xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors sm:whitespace-nowrap ${
                          onlyFavorites
                            ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] border-[#2F3A55] text-white dark:text-[#0E1420]'
                            : 'bg-[#F5F6F3] dark:bg-[#1E293D] border-[#2F3A55]/15 dark:border-white/15 text-[#2F3A55] dark:text-[#EBF0F7]'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 shrink-0 ${onlyFavorites ? 'fill-current' : ''}`} aria-hidden="true" />
                        <span>Favorit ({favoriteIds.length})</span>
                      </button>

                      <div className="relative min-w-[180px] flex-1 sm:flex-none sm:w-64">
                        <label htmlFor="med-search" className="sr-only">
                          Cari obat antihipertensi
                        </label>
                        <Search
                          className="w-4 h-4 text-[#6E6F73] dark:text-[#A6B2C7] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="med-search"
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Cari nama obat..."
                          className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-white/15 text-[0.9375rem] text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/75 focus:outline-none focus:ring-2 focus:ring-[#5C6B8A]"
                        />
                      </div>
                    </div>
                  </div>

                  {filteredMeds.length === 0 ? (
                    <div className="py-14 text-center space-y-3 bg-[#F5F6F3] dark:bg-[#1E293D]/60 rounded-2xl">
                      <Pill className="w-8 h-8 text-[#5C6B8A] dark:text-[#8DA5D1] mx-auto" />
                      <p className="text-[1.0625rem] font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                        Obat tidak ditemukan
                      </p>
                      <p className="text-[0.9375rem] text-[#6E6F73] dark:text-[#A6B2C7]">
                        Coba kata kunci lain atau pilih kategori Semua Obat.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedCategory('Semua Obat');
                        }}
                        className="px-5 min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] text-sm font-semibold cursor-pointer"
                      >
                        Tampilkan Semua Obat
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {filteredMeds.map((med, idx) => {
                        const photoInfo = getMedicationPhotoInfo(med);
                        const imgBroken = Boolean(failedCardImages[med.id]);
                        const mech3d = resolveMedicationMechanism3D(med);

                        return (
                          <motion.button
                            key={med.id}
                            type="button"
                            onClick={() => handleOpenDetail(med)}
                            initial={{ opacity: 0.01, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.28,
                              delay: Math.min(idx * 0.04, 0.2),
                              ease: EASE_EDITORIAL,
                            }}
                            whileHover={{ y: -3 }}
                            className="group bg-[#F5F6F3] dark:bg-[#1E293D]/80 hover:bg-[#E7E2DE]/65 dark:hover:bg-[#1E293D] rounded-2xl p-3.5 text-left border border-[#2F3A55]/10 dark:border-white/10 hover:border-[#5C6B8A]/45 transition-all flex flex-col justify-between gap-3 cursor-pointer"
                          >
                            <div>
                              {/* Studio Photo + Dosage SVG Overlay Badge */}
                              <div className="relative rounded-xl overflow-hidden bg-white dark:bg-[#0E1420] border border-[#2F3A55]/10 dark:border-white/10 aspect-[4/3]">
                                {imgBroken ? (
                                  <div className="w-full h-full flex items-center justify-center bg-white dark:bg-[#161E2E] p-4">
                                    <MedicationVisual
                                      variant={med.capsuleVariant}
                                      category={med.category}
                                      drugName={med.name}
                                      className="w-28 h-16"
                                    />
                                  </div>
                                ) : (
                                  <img
                                    src={photoInfo.imageUrl}
                                    alt={photoInfo.imageAlt}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    onError={() =>
                                      setFailedCardImages((prev) => ({
                                        ...prev,
                                        [med.id]: true,
                                      }))
                                    }
                                    className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                                  />
                                )}
                                <div className="absolute bottom-2 right-2 w-12 h-8 rounded-lg bg-white/92 dark:bg-[#161E2E]/95 border border-[#2F3A55]/12 dark:border-white/15 shadow-xs flex items-center justify-center p-1">
                                  <MedicationVisual
                                    variant={med.capsuleVariant}
                                    category={med.category}
                                    drugName={med.name}
                                    className="w-full h-full"
                                  />
                                </div>
                                <span
                                  role="button"
                                  tabIndex={0}
                                  aria-label={
                                    favoriteIds.includes(med.id)
                                      ? `Hapus ${med.name} dari favorit`
                                      : `Simpan ${med.name} ke favorit`
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleFavorite(med.id);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      toggleFavorite(med.id);
                                    }
                                  }}
                                  className={`absolute top-2 right-2 w-8 h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
                                    favoriteIds.includes(med.id)
                                      ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] border-[#2F3A55] text-white dark:text-[#0E1420]'
                                      : 'bg-white/90 dark:bg-[#161E2E]/90 border-[#2F3A55]/15 text-[#5C6B8A] dark:text-[#A6B2C7] hover:text-[#2F3A55]'
                                  }`}
                                >
                                  <Bookmark
                                    className={`w-4 h-4 ${favoriteIds.includes(med.id) ? 'fill-current' : ''}`}
                                    aria-hidden="true"
                                  />
                                </span>
                              </div>

                              <div className="px-1 pt-3 space-y-1">
                                <div className="flex items-center gap-1.5 text-[0.6875rem] font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                                  <span>{med.category}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate font-normal text-[#6E6F73] dark:text-[#A6B2C7]">
                                    {photoInfo.dosageFormLabel}
                                  </span>
                                </div>
                                <h3 className="text-[1.125rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug">
                                  {med.name}
                                </h3>
                                <p className="text-xs sm:text-[0.8125rem] text-[#6E6F73] dark:text-[#A6B2C7] line-clamp-2 leading-relaxed">
                                  {med.shortSummary}
                                </p>
                                <p className="text-[0.6875rem] font-medium text-[#5C6B8A] dark:text-[#8DA5D1] truncate pt-0.5">
                                  Target Kerja: {mech3d.targetSite}
                                </p>
                              </div>
                            </div>

                            <div className="px-1 pt-1 flex items-center justify-between text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                              <span className="inline-flex items-center gap-1.5 text-[#5C6B8A] dark:text-[#8DA5D1] group-hover:text-[#2F3A55] dark:group-hover:text-white">
                                <Box className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Cara Kerja &amp; Keamanan</span>
                              </span>
                              <ArrowRight
                                className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] group-hover:text-[#2F3A55] dark:group-hover:text-white transition-transform group-hover:translate-x-0.5"
                                aria-hidden="true"
                              />
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  )}

                  {selectedCategory !== 'Semua Obat' && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('Semua Obat')}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2F3A55] dark:text-[#DCE6F7] hover:underline min-h-[44px] cursor-pointer"
                      >
                        <span>Lihat Semua Kategori</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </div>
      </div>
    </MotionConfig>
  );
};
