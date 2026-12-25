export interface SusQuestionItem {
  number: number;
  polarity: 'positive' | 'negative';
  text: string;
}

/**
 * Kuesioner System Usability Scale (SUS) 10 butir versi Bahasa Indonesia
 * mengacu pada John Brooke (1996) dan interpretasi Hyzy et al. (2022) (tolok ukur >= 68).
 */
export const SUS_QUESTIONS: SusQuestionItem[] = [
  {
    number: 1,
    polarity: 'positive',
    text: 'Saya rasa saya akan sering menggunakan website TensiCare ini.',
  },
  {
    number: 2,
    polarity: 'negative',
    text: 'Saya merasa website TensiCare ini terlalu rumit untuk digunakan.',
  },
  {
    number: 3,
    polarity: 'positive',
    text: 'Saya merasa website TensiCare ini mudah digunakan.',
  },
  {
    number: 4,
    polarity: 'negative',
    text: 'Saya merasa membutuhkan bantuan tenaga teknis untuk menggunakan website TensiCare ini.',
  },
  {
    number: 5,
    polarity: 'positive',
    text: 'Saya merasa berbagai fitur di TensiCare (Edukasi, Obat, Pantau, Tanya AI) terpadu dengan baik.',
  },
  {
    number: 6,
    polarity: 'negative',
    text: 'Saya merasa banyak bagian yang tidak konsisten atau membingungkan pada website TensiCare.',
  },
  {
    number: 7,
    polarity: 'positive',
    text: 'Saya membayangkan kebanyakan orang dapat cepat belajar menggunakan website TensiCare.',
  },
  {
    number: 8,
    polarity: 'negative',
    text: 'Saya merasa website TensiCare ini merepotkan atau menyulitkan saat dipakai.',
  },
  {
    number: 9,
    polarity: 'positive',
    text: 'Saya merasa percaya diri dan nyaman saat menggunakan website TensiCare.',
  },
  {
    number: 10,
    polarity: 'negative',
    text: 'Saya perlu mempelajari banyak hal terlebih dahulu sebelum dapat menggunakan TensiCare dengan lancar.',
  },
];

export const SUS_LIKERT_OPTIONS = [
  { value: 1, shortLabel: '1', label: 'Sangat Tidak Setuju' },
  { value: 2, shortLabel: '2', label: 'Tidak Setuju' },
  { value: 3, shortLabel: '3', label: 'Netral' },
  { value: 4, shortLabel: '4', label: 'Setuju' },
  { value: 5, shortLabel: '5', label: 'Sangat Setuju' },
];

export function computeSusScore(answers: number[]): number | null {
  if (!Array.isArray(answers) || answers.length !== 10) return null;
  let total = 0;
  for (let i = 0; i < 10; i++) {
    const val = Number(answers[i]);
    if (!Number.isFinite(val) || val < 1 || val > 5) return null;
    const rounded = Math.round(val);
    // Odd items (index 0,2,4,6,8): score - 1; Even items (index 1,3,5,7,9): 5 - score
    total += i % 2 === 0 ? rounded - 1 : 5 - rounded;
  }
  return Math.round(total * 2.5 * 10) / 10;
}

export function classifySusScore(score: number): string {
  if (score >= 80.3) return 'Sangat Layak (Grade A)';
  if (score >= 68) return 'Layak / Praktis (Memenuhi ≥68)';
  if (score >= 51) return 'Perlu Perbaikan';
  return 'Kurang Layak';
}
