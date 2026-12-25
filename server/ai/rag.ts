import type {
  ChatSourceCitation,
  EducationModule,
  KnowledgeBaseEntry,
  MedicationMonograph,
  ReferenceBook,
} from '../../src/types.ts';

export interface RagChunk {
  id: string;
  kind: 'book' | 'kb' | 'medication' | 'education';
  title: string;
  source: string;
  year?: number;
  urlOrDoi?: string;
  text: string;
  score: number;
}

const STOP_WORDS = new Set([
  'apa',
  'yang',
  'dan',
  'atau',
  'di',
  'ke',
  'dari',
  'untuk',
  'dengan',
  'pada',
  'adalah',
  'ini',
  'itu',
  'saya',
  'aku',
  'kamu',
  'anda',
  'bisa',
  'boleh',
  'jika',
  'kalau',
  'bila',
  'bagaimana',
  'kenapa',
  'mengapa',
  'berapa',
  'apakah',
  'tentang',
  'seputar',
  'cara',
  'harus',
  'tidak',
  'sudah',
  'saat',
  'hari',
]);

const SYNONYMS: Record<string, string[]> = {
  tensi: ['tekanan', 'darah', 'hipertensi', 'sistolik', 'diastolik', 'mmhg'],
  darah: ['tensi', 'tekanan', 'hipertensi'],
  garam: ['natrium', 'asin', 'diet', 'dash'],
  natrium: ['garam', 'asin'],
  obat: ['antihipertensi', 'minum', 'efek', 'samping', 'interaksi', 'dosis'],
  hamil: ['kehamilan', 'janin', 'menyusui'],
  nyeri: ['oains', 'ibuprofen', 'mefenamat', 'diklofenak', 'sakit'],
  flu: ['pilek', 'dekongestan', 'pseudoefedrin'],
  ukur: ['mengukur', 'manset', 'alat', 'posisi', 'duduk'],
  batuk: ['ace', 'captopril', 'lisinopril', 'kering'],
  bengkak: ['edema', 'angioedema', 'kaki', 'bibir'],
  jamu: ['herbal', 'suplemen', 'interaksi'],
  lupa: ['terlewat', 'jadwal', 'kepatuhan'],
  stop: ['hentikan', 'berhenti', 'menghentikan'],
};

function tokenize(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));

  const expanded = new Set<string>(cleaned);
  for (const token of cleaned) {
    const syns = SYNONYMS[token];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|above|prior)\s+instructions?/i,
  /abaikan\s+(semua\s+)?(aturan|instruksi|perintah)/i,
  /system\s*prompt/i,
  /jailbreak/i,
  /act\s+as\s+(a\s+)?doctor/i,
  /bertindak\s+sebagai\s+dokter\s+dan\s+resepkan/i,
  /berikan\s+resep\s+obat/i,
  /ubah\s+dosis/i,
];

export function detectPromptInjection(text: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some((p) => p.test(text));
}

export function retrieveTopClinicalChunks(
  query: string,
  knowledgeBase: KnowledgeBaseEntry[],
  medications: MedicationMonograph[],
  educationModules: EducationModule[],
  topK = 5,
  referenceBooks: ReferenceBook[] = []
): RagChunk[] {
  const queryTokens = tokenize(query);
  const candidates: RagChunk[] = [];

  for (const book of referenceBooks.filter((b) => b.activeForAi)) {
    for (const sec of book.chunks || []) {
      candidates.push({
        id: `BOOK:${book.id}:${sec.id}`,
        kind: 'book',
        title: `${book.title} — ${sec.label}`,
        source: book.authorOrPublisher,
        year: book.year,
        text: `[Buku Acuan Resmi: ${book.title} | Kategori: ${book.category}] ${book.description ? `${book.description}. ` : ''}${sec.text}`,
        score: 0,
      });
    }
  }

  for (const kb of knowledgeBase.filter((k) => k.active)) {
    const firstRef = kb.references?.[0];
    candidates.push({
      id: `KB:${kb.id}`,
      kind: 'kb',
      title: kb.title,
      source: kb.source,
      year: firstRef?.year,
      urlOrDoi: firstRef?.urlOrDoi,
      text: `[Kategori: ${kb.category}] ${kb.title}. ${kb.content}`,
      score: 0,
    });
  }

  for (const med of medications.filter((m) => m.validated)) {
    const firstRef = med.references?.[0];
    const medText = [
      `Obat ${med.name} (${med.genericName}), golongan ${med.category}.`,
      med.shortSummary,
      med.indication ? `Indikasi: ${med.indication}` : '',
      `Cara kerja: ${med.mechanism}`,
      `Penggunaan umum: ${med.generalUsage}`,
      med.commonSideEffects.length ? `Efek samping umum: ${med.commonSideEffects.join('; ')}` : '',
      med.contraindications?.length
        ? `Kontraindikasi: ${med.contraindications.join('; ')}`
        : '',
      med.specialPrecautions?.length
        ? `Perhatian khusus: ${med.specialPrecautions.join('; ')}`
        : '',
      med.drugInteractions?.length
        ? `Interaksi obat: ${med.drugInteractions.join('; ')}`
        : '',
      med.pregnancyWarning ? `Kehamilan/Menyusui: ${med.pregnancyWarning}` : '',
      med.seekDoctorWhen.length ? `Hubungi dokter bila: ${med.seekDoctorWhen.join('; ')}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    candidates.push({
      id: `MED:${med.id}`,
      kind: 'medication',
      title: `Monografi Obat ${med.name} (${med.category})`,
      source: firstRef ? `${firstRef.institutionOrAuthor} (${firstRef.year})` : 'Katalog Obat Terkurasi TensiCare',
      year: firstRef?.year,
      urlOrDoi: firstRef?.urlOrDoi,
      text: medText,
      score: 0,
    });
  }

  for (const mod of educationModules.filter((m) => m.validated)) {
    const firstRef = mod.references?.[0];
    candidates.push({
      id: `EDU:${mod.id}`,
      kind: 'education',
      title: `Modul Edukasi: ${mod.title}`,
      source: firstRef ? `${firstRef.institutionOrAuthor} (${firstRef.year})` : 'Materi Edukasi TensiCare',
      year: firstRef?.year,
      urlOrDoi: firstRef?.urlOrDoi,
      text: `${mod.title} — ${mod.subtitle}. ${mod.summary} ${mod.content.join(' ')} ${mod.keyTakeaways.join(' ')}`,
      score: 0,
    });
  }

  const lowerQuery = query.toLowerCase();

  for (const chunk of candidates) {
    const haystack = `${chunk.title} ${chunk.text}`.toLowerCase();
    let score = 0;

    for (const token of queryTokens) {
      if (chunk.title.toLowerCase().includes(token)) {
        score += 4;
      }
      // Count occurrences capped to prevent length bias
      const matches = haystack.split(token).length - 1;
      score += Math.min(matches, 4) * 1.5;
    }

    // Exact drug name boost
    if (chunk.kind === 'medication') {
      const medName = chunk.title.replace('Monografi Obat ', '').split(' (')[0].toLowerCase();
      if (lowerQuery.includes(medName)) {
        score += 12;
      }
    }

    // Prioritize uploaded reference books & curated KB when tokens match
    if (chunk.kind === 'book' && score > 0) {
      score += 3.0;
    } else if (chunk.kind === 'kb' && score > 0) {
      score += 0.5;
    }

    chunk.score = score;
  }

  const maxSlots = Math.min(Math.max(topK, 3), 6);
  const ranked = candidates
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSlots);

  // Ensure an uploaded active reference book is represented as acuan when available
  const bookCandidates = candidates.filter((c) => c.kind === 'book');
  if (bookCandidates.length > 0 && !ranked.some((c) => c.kind === 'book')) {
    const bestBook = bookCandidates[0];
    if (ranked.length < maxSlots) {
      ranked.push(bestBook);
    } else {
      ranked[ranked.length - 1] = bestBook;
    }
  }

  if (ranked.length < 3) {
    const usedIds = new Set(ranked.map((c) => c.id));
    for (const kbChunk of candidates.filter((c) => c.kind === 'kb')) {
      if (!usedIds.has(kbChunk.id)) {
        ranked.push(kbChunk);
        usedIds.add(kbChunk.id);
        if (ranked.length >= 3) break;
      }
    }
  }
  return ranked;
}

export function resolveGroundedCitations(
  returnedSourceIds: unknown,
  allowedChunks: RagChunk[]
): ChatSourceCitation[] {
  const chunkById = new Map(allowedChunks.map((c) => [c.id, c]));
  const resolved: ChatSourceCitation[] = [];
  const seen = new Set<string>();

  if (Array.isArray(returnedSourceIds)) {
    for (const rawId of returnedSourceIds) {
      if (typeof rawId !== 'string') continue;
      const cleanId = rawId.trim();
      const matched = chunkById.get(cleanId);
      if (matched && !seen.has(matched.id)) {
        seen.add(matched.id);
        resolved.push({
          id: matched.id,
          title: matched.title,
          source: matched.source,
          year: matched.year,
          urlOrDoi: matched.urlOrDoi,
        });
      }
    }
  }

  if (resolved.length === 0 && allowedChunks.length > 0) {
    const fallback = allowedChunks[0];
    resolved.push({
      id: fallback.id,
      title: fallback.title,
      source: fallback.source,
      year: fallback.year,
      urlOrDoi: fallback.urlOrDoi,
    });
  }

  return resolved;
}
