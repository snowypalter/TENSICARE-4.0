import { GoogleGenAI, Type } from '@google/genai';
import type {
  EducationModule,
  ReferenceBook,
  ScientificReference,
  TensiCareDB,
} from '../../src/types.ts';
import { recordContentRevision } from '../repositories/store.ts';

export function buildBookScientificReference(book: ReferenceBook): ScientificReference {
  const nowIso = new Date().toISOString();
  return {
    id: `ref-book-${book.id}`,
    title: book.title,
    institutionOrAuthor: book.authorOrPublisher,
    year: book.year,
    reviewedAt: book.reviewedAt || nowIso,
    validationStatus: 'validated',
    reviewerName: book.reviewedBy || 'Tim Pengelola TensiCare',
  };
}

function upsertPrimaryReference(
  list: ScientificReference[] | undefined,
  bookRef: ScientificReference
): ScientificReference[] {
  const existing = Array.isArray(list) ? list : [];
  const filtered = existing.filter((r) => r.id !== bookRef.id);
  return [bookRef, ...filtered];
}

function sampleBookExcerptsForSynthesis(book: ReferenceBook, maxChars = 30000): string {
  const chunks = book.chunks || [];
  if (chunks.length === 0) return book.description || book.title;

  // Spread sampling evenly across the entire book so opening, core chapters, and conclusion are all covered
  const selectedIndices: number[] = [];
  if (chunks.length <= 24) {
    for (let i = 0; i < chunks.length; i++) selectedIndices.push(i);
  } else {
    const step = (chunks.length - 1) / 23;
    for (let k = 0; k < 24; k++) {
      const idx = Math.min(chunks.length - 1, Math.round(k * step));
      if (!selectedIndices.includes(idx)) selectedIndices.push(idx);
    }
  }

  let output = '';
  for (const idx of selectedIndices) {
    const sec = chunks[idx];
    const block = `[${sec.label}]\n${sec.text}\n\n`;
    if (output.length + block.length > maxChars) break;
    output += block;
  }
  return output.trim();
}

export function attachBookAsPrimaryReferenceAcrossContent(
  db: TensiCareDB,
  book: ReferenceBook
): void {
  const bookRef = buildBookScientificReference(book);
  const nowIso = new Date().toISOString();

  // Clear previous primary flag on other books so this book is clearly marked as primary module basis
  for (const b of db.referenceBooks || []) {
    b.usedAsModuleBasis = b.id === book.id;
  }

  // 1. Attach to every Education Module
  for (const mod of db.educationModules) {
    mod.references = upsertPrimaryReference(mod.references, bookRef);
    mod.updatedAt = nowIso;
  }

  // 2. Attach to every Medication Monograph
  for (const med of db.medications) {
    med.references = upsertPrimaryReference(med.references, bookRef);
    med.updatedAt = nowIso;
  }

  // 3. Attach to Health Articles
  for (const art of db.healthArticles || []) {
    art.references = upsertPrimaryReference(art.references, bookRef);
    art.updatedAt = nowIso;
  }

  // 4. Create or update summary KB entry pointing to this book
  const kbId = `kb-book-${book.id}`;
  const firstPreview = (book.chunks || [])
    .slice(0, 3)
    .map((c) => `${c.label}: ${c.text.slice(0, 420)}`)
    .join('\n\n');
  const kbContent = [
    book.description ? `Ringkasan Buku: ${book.description}` : '',
    firstPreview || `Buku acuan "${book.title}" oleh ${book.authorOrPublisher} (${book.year}).`,
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 5800);

  const existingKb = db.knowledgeBase.find((k) => k.id === kbId);
  if (existingKb) {
    existingKb.title = `Buku Acuan: ${book.title}`;
    existingKb.source = `${book.authorOrPublisher} (${book.year})`;
    existingKb.category = book.category;
    existingKb.content = kbContent;
    existingKb.references = [bookRef];
    existingKb.active = book.activeForAi;
    existingKb.validationStatus = 'validated';
    existingKb.reviewedBy = book.reviewedBy || 'Tim Pengelola TensiCare';
    existingKb.reviewedAt = nowIso;
    existingKb.updatedAt = nowIso;
  } else {
    db.knowledgeBase.unshift({
      id: kbId,
      title: `Buku Acuan: ${book.title}`,
      source: `${book.authorOrPublisher} (${book.year})`,
      category: book.category,
      content: kbContent,
      references: [bookRef],
      active: book.activeForAi,
      validationStatus: 'validated',
      reviewedBy: book.reviewedBy || 'Tim Pengelola TensiCare',
      reviewedAt: nowIso,
      updatedAt: nowIso,
    });
  }
}

export interface SyncModulesResult {
  syncedModulesCount: number;
  aiSynthesized: boolean;
}

export async function syncBookToEducationModulesAndContent(
  db: TensiCareDB,
  book: ReferenceBook,
  synthesizeWithAi = true
): Promise<SyncModulesResult> {
  attachBookAsPrimaryReferenceAcrossContent(db, book);

  const bookRef = buildBookScientificReference(book);
  const apiKey = process.env.GEMINI_API_KEY;
  let aiSynthesized = false;

  if (synthesizeWithAi && apiKey && apiKey !== 'MY_GEMINI_API_KEY' && (book.chunks?.length || 0) > 0) {
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const targetCount = Math.max(4, Math.min(db.educationModules.length || 6, 6));
      const excerpts = sampleBookExcerptsForSynthesis(book, 30000);
      const existingTopics = db.educationModules
        .slice(0, targetCount)
        .map((m, idx) => `${idx + 1}. ID=${m.id} | Topik Saat Ini: ${m.title}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Judul Buku Acuan: ${book.title}
Penulis/Penerbit: ${book.authorOrPublisher} (${book.year})
Kategori: ${book.category}
Deskripsi: ${book.description || '-'}

Susunan Slot Modul Edukasi (${targetCount} modul):
${existingTopics}

Isi Kutipan Buku Acuan:
${excerpts}`,
        config: {
          systemInstruction: `Anda adalah penyusun kurikulum edukasi kesehatan TensiCare. Tugas Anda adalah menyusun ulang ${targetCount} modul edukasi pasien ("Edukasi" TensiCare) SECARA KETAT berdasarkan Buku Acuan yang diberikan.
Aturan wajib:
1. Gunakan Bahasa Indonesia yang hangat, jelas, terstruktur, dan mudah dipahami pasien maupun lansia.
2. Semua penjelasan, angka, rekomendasi, dan poin penting WAJIB mengacu pada isi Buku Acuan yang diberikan — JANGAN mengarang fakta atau referensi di luar buku.
3. Untuk setiap modul, hasilkan 2 sampai 4 paragraf isi yang informatif dan 3 sampai 4 poin penting (keyTakeaways). Bila sesuai, sebutkan bagian/halaman dari buku sebagai konteks belajar.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: 'Judul modul edukasi yang singkat dan jelas.' },
                subtitle: { type: Type.STRING, description: 'Subjudul materi modul.' },
                summary: { type: Type.STRING, description: 'Ringkasan 1-2 kalimat modul berdasarkan buku acuan.' },
                content: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2-4 paragraf penjelasan edukatif berdasarkan isi buku acuan.',
                },
                keyTakeaways: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '3-4 poin penting praktis dari buku acuan.',
                },
              },
              required: ['title', 'subtitle', 'summary', 'content', 'keyTakeaways'],
            },
          },
        },
      });

      const raw = (response.text || '[]').trim();
      const generated = JSON.parse(raw) as {
        title?: string;
        subtitle?: string;
        summary?: string;
        content?: string[];
        keyTakeaways?: string[];
      }[];

      if (Array.isArray(generated) && generated.length > 0) {
        const nowIso = new Date().toISOString();
        const sortedExisting = [...db.educationModules].sort((a, b) => a.order - b.order);

        generated.slice(0, targetCount).forEach((genMod, idx) => {
          const target: EducationModule | undefined = sortedExisting[idx];
          if (!target) return;

          if (genMod.title?.trim()) target.title = genMod.title.trim();
          if (genMod.subtitle?.trim()) target.subtitle = genMod.subtitle.trim();
          if (genMod.summary?.trim()) target.summary = genMod.summary.trim();
          if (Array.isArray(genMod.content) && genMod.content.length > 0) {
            target.content = genMod.content.map((p) => String(p).trim()).filter(Boolean);
          }
          if (Array.isArray(genMod.keyTakeaways) && genMod.keyTakeaways.length > 0) {
            target.keyTakeaways = genMod.keyTakeaways.map((k) => String(k).trim()).filter(Boolean);
          }
          target.references = upsertPrimaryReference(target.references, bookRef);
          target.validated = true;
          target.validationStatus = 'validated';
          target.validatedBy = `Acuan Buku: ${book.title} (${book.authorOrPublisher})`;
          target.validatedAt = nowIso;
          target.updatedAt = nowIso;
        });

        aiSynthesized = true;
      }
    } catch {
      // Fallback safely to reference-attached existing modules if Gemini synthesis encounters a transient error
    }
  }

  recordContentRevision(
    'reference_book',
    book.id,
    book.title,
    'updated',
    'admin',
    aiSynthesized
      ? `Isi dan ${db.educationModules.length} modul Edukasi disusun ulang menggunakan acuan buku "${book.title}"`
      : `Buku "${book.title}" disematkan sebagai acuan utama pada ${db.educationModules.length} modul Edukasi & konten`,
    book.validationStatus === 'validated'
  );

  return {
    syncedModulesCount: db.educationModules.length,
    aiSynthesized,
  };
}
