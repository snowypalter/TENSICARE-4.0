import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  MessageSquareHeart,
  Star,
} from 'lucide-react';
import {
  SUS_LIKERT_OPTIONS,
  SUS_QUESTIONS,
  classifySusScore,
  computeSusScore,
} from '../utils/susScoring';

interface SatisfactionSurveyPageProps {
  token: string;
  respondentCode: string;
  onNavigateHome: () => void;
}

export const SatisfactionSurveyPage: React.FC<SatisfactionSurveyPageProps> = ({
  token,
  respondentCode,
  onNavigateHome,
}) => {
  const [susAnswers, setSusAnswers] = useState<(number | null)[]>(() =>
    Array(SUS_QUESTIONS.length).fill(null)
  );
  const [rating, setRating] = useState<number>(5);
  const [comments, setComments] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [savedScore, setSavedScore] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const answeredCount = susAnswers.filter((v) => v !== null).length;
  const allAnswered = answeredCount === SUS_QUESTIONS.length;
  const progressPct = Math.round((answeredCount / SUS_QUESTIONS.length) * 100);

  const handleSelectSus = (index: number, value: number) => {
    setSusAnswers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allAnswered) {
      setError(`Harap lengkapi seluruh 10 pernyataan SUS (${answeredCount}/10 sudah dijawab).`);
      return;
    }

    const numericAnswers = susAnswers as number[];
    const computedScore = computeSusScore(numericAnswers);

    setSubmitting(true);
    setError(null);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'TENSI-CARE',
      };
      if (token && token !== 'cookie-session') {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch('/api/patient/survey', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          rating,
          easeOfUse: numericAnswers[2],
          contentRating: numericAnswers[4],
          susAnswers: numericAnswers,
          comments,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || 'Gagal menyimpan kuesioner SUS & kepuasan.');
      }

      setSavedScore(
        typeof data?.survey?.susScore === 'number' ? data.survey.susScore : computedScore
      );
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[840px] mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6 pb-28 md:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </button>
        <span className="text-xs font-mono font-semibold px-3 py-1.5 rounded-full bg-[#E7E2DE] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7]">
          Kode: {respondentCode}
        </span>
      </div>

      <div className="bg-white dark:bg-[#161E2E] rounded-3xl p-5 sm:p-9 border border-[#2F3A55]/10 dark:border-white/12 shadow-[0_20px_50px_rgba(47,58,85,0.08)] space-y-6">
        <div className="space-y-2 text-center max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-[#E7E2DE]/70 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center mx-auto">
            <Award className="w-7 h-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Kuesioner Kepraktisan (SUS) &amp; Kepuasan
          </h1>
          <p className="text-sm sm:text-[0.9375rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed">
            Berikan penilaian jujur Anda pada 10 pernyataan singkat <strong>System Usability Scale (SUS)</strong> berikut agar website TensiCare makin mudah digunakan oleh dewasa dan lansia.
          </p>
        </div>

        {submitted ? (
          <div className="bg-[#E7E2DE]/45 dark:bg-[#1E293D] rounded-2xl p-6 sm:p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Terima Kasih Atas Partisipasi Anda!
            </h2>
            <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] max-w-md mx-auto leading-relaxed">
              Jawaban kuesioner SUS dan masukan Anda telah direkam secara anonim ke dalam sistem penelitian TensiCare.
            </p>
            {savedScore !== null && (
              <div className="inline-flex flex-col items-center gap-1 rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-white/12 px-6 py-3.5">
                <span className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#5C6B8A] dark:text-[#8DA5D1]">
                  Skor Kepraktisan Anda (SUS)
                </span>
                <span className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                  {savedScore} / 100
                </span>
                <span className="text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7]">
                  {classifySusScore(savedScore)}
                </span>
              </div>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={onNavigateHome}
                className="min-h-[48px] px-6 rounded-2xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] font-semibold text-sm cursor-pointer"
              >
                Kembali ke Beranda Utama
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Sticky-friendly Progress Bar */}
            <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] p-4 border border-[#2F3A55]/10 dark:border-white/10 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                <span className="inline-flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                  <span>Progres Jawaban SUS</span>
                </span>
                <span className="tabular-nums">
                  {answeredCount}/{SUS_QUESTIONS.length} ({progressPct}%)
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#E7E2DE] dark:bg-[#0E1420] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#2F3A55] dark:bg-[#8DA5D1] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">
                <span>1 = Sangat Tidak Setuju</span>
                <span>5 = Sangat Setuju</span>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm"
              >
                {error}
              </div>
            )}

            {/* 10-Item SUS Statements */}
            <div className="space-y-4">
              {SUS_QUESTIONS.map((q, idx) => {
                const selectedVal = susAnswers[idx];
                return (
                  <fieldset
                    key={q.number}
                    className={`rounded-2xl p-4 sm:p-5 border transition-colors ${
                      selectedVal !== null
                        ? 'bg-[#F5F6F3]/90 dark:bg-[#1E293D]/85 border-[#2F3A55]/25 dark:border-[#8DA5D1]/35'
                        : 'bg-white dark:bg-[#161E2E] border-[#2F3A55]/12 dark:border-white/10'
                    }`}
                  >
                    <legend className="text-sm sm:text-[0.9375rem] font-semibold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug mb-3 w-full">
                      <span className="font-mono text-[#5C6B8A] dark:text-[#8DA5D1] mr-2 tabular-nums">
                        {String(q.number).padStart(2, '0')}.
                      </span>
                      {q.text}
                    </legend>
                    <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                      {SUS_LIKERT_OPTIONS.map((opt) => {
                        const isPicked = selectedVal === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => handleSelectSus(idx, opt.value)}
                            aria-pressed={isPicked}
                            aria-label={`Pernyataan ${q.number}: ${opt.value} (${opt.label})`}
                            className={`flex flex-col items-center justify-center min-h-[52px] sm:min-h-[54px] px-1 rounded-xl border text-center transition-colors cursor-pointer ${
                              isPicked
                                ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] border-[#2F3A55] dark:border-[#8DA5D1] text-white dark:text-[#0E1420] font-bold shadow-xs'
                                : 'bg-[#F5F6F3] dark:bg-[#161E2E] border-[#2F3A55]/14 dark:border-white/12 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/70 dark:hover:bg-[#25334C]'
                            }`}
                          >
                            <span className="text-base font-bold leading-none tabular-nums">
                              {opt.shortLabel}
                            </span>
                            <span className="text-[0.59375rem] sm:text-[0.65625rem] leading-tight mt-1 opacity-85 hidden sm:block">
                              {opt.label.replace('Sangat ', 'S. ')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}
            </div>

            {/* Optional Overall Star Rating */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-white/10 space-y-2.5">
              <label className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] block">
                Kepuasan Keseluruhan Menggunakan TensiCare
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Beri nilai kepuasan ${star} bintang`}
                    className="p-1.5 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                  >
                    <Star
                      className={`w-8 h-8 ${
                        star <= rating
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-[#6E6F73]/30 dark:text-white/20'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-1 text-sm font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
                  {rating}/5
                </span>
              </div>
            </div>

            {/* Optional Comment */}
            <div className="space-y-2">
              <label
                htmlFor="survey-comments"
                className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2"
              >
                <MessageSquareHeart className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                <span>Saran atau Kesan (Opsional)</span>
              </label>
              <textarea
                id="survey-comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Bagian mana yang paling membantu atau perlu diperbaiki?"
                className="w-full rounded-2xl border border-[#2F3A55]/15 dark:border-white/15 bg-[#F5F6F3] dark:bg-[#1E293D] p-4 text-sm text-[#2F3A55] dark:text-[#EBF0F7] focus:outline-2 focus:outline-[#2F3A55]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !allAnswered}
              className="w-full min-h-[54px] rounded-2xl bg-[#2F3A55] dark:bg-[#8DA5D1] hover:bg-[#5C6B8A] dark:hover:bg-[#A6BAE0] text-white dark:text-[#0E1420] font-bold text-base shadow-sm disabled:opacity-55 transition-colors cursor-pointer"
            >
              {submitting
                ? 'Menyimpan Kuesioner...'
                : allAnswered
                  ? 'Kirim Kuesioner SUS & Kepuasan'
                  : `Lengkapi Jawaban (${answeredCount}/10)`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
