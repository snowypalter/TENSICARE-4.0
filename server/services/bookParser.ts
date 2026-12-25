import fs from 'fs';
import path from 'path';
import { extractText } from 'unpdf';
import { GoogleGenAI } from '@google/genai';
import type { ReferenceBookChunk } from '../../src/types.ts';

const MAX_CHUNKS_PER_BOOK = 250;
const TARGET_CHUNK_SIZE = 1050;
const CHUNK_OVERLAP = 150;

export interface ParsedBookResult {
  pageCount: number;
  extractedCharCount: number;
  chunks: ReferenceBookChunk[];
  usedOcrFallback: boolean;
}

function normalizeWhitespace(input: string): string {
  return input
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function splitParagraphSegments(text: string): string[] {
  const clean = normalizeWhitespace(text);
  if (!clean) return [];

  if (clean.length <= TARGET_CHUNK_SIZE) {
    return [clean];
  }

  const segments: string[] = [];
  let cursor = 0;

  while (cursor < clean.length && segments.length < MAX_CHUNKS_PER_BOOK) {
    let end = Math.min(cursor + TARGET_CHUNK_SIZE, clean.length);
    if (end < clean.length) {
      const newlineBreak = clean.lastIndexOf('\n', end);
      const periodBreak = clean.lastIndexOf('. ', end);
      const spaceBreak = clean.lastIndexOf(' ', end);
      if (newlineBreak > cursor + TARGET_CHUNK_SIZE * 0.55) {
        end = newlineBreak + 1;
      } else if (periodBreak > cursor + TARGET_CHUNK_SIZE * 0.55) {
        end = periodBreak + 2;
      } else if (spaceBreak > cursor + TARGET_CHUNK_SIZE * 0.5) {
        end = spaceBreak + 1;
      }
    }

    const slice = clean.slice(cursor, end).trim();
    if (slice.length >= 25) {
      segments.push(slice);
    }

    if (end >= clean.length) break;
    cursor = Math.max(end - CHUNK_OVERLAP, cursor + 100);
  }

  return segments;
}

function chunkPages(pages: string[], prefixLabel = 'Halaman'): ReferenceBookChunk[] {
  const chunks: ReferenceBookChunk[] = [];
  let indexCounter = 1;

  for (let pIdx = 0; pIdx < pages.length; pIdx++) {
    const pageNum = pIdx + 1;
    const rawPage = pages[pIdx] || '';
    const segments = splitParagraphSegments(rawPage);

    for (let sIdx = 0; sIdx < segments.length; sIdx++) {
      if (chunks.length >= MAX_CHUNKS_PER_BOOK) break;
      const partLabel =
        segments.length > 1
          ? `${prefixLabel} ${pageNum} (Bagian ${sIdx + 1})`
          : `${prefixLabel} ${pageNum}`;

      chunks.push({
        id: `sec-${indexCounter}`,
        index: indexCounter,
        label: partLabel,
        pageNumber: pageNum,
        text: segments[sIdx],
      });
      indexCounter++;
    }

    if (chunks.length >= MAX_CHUNKS_PER_BOOK) break;
  }

  return chunks;
}

async function extractTextViaGeminiOcr(buffer: Buffer, mimeType: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return '';
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: buffer.toString('base64'),
            },
          },
          {
            text: 'Ekstrak dan tuliskan ulang seluruh isi teks penting, definisi, angka klinis, dan panduan dari dokumen buku acuan ini secara lengkap dan akurat dalam bahasa aslinya (tanpa menambah informasi di luar dokumen). Tandai pemisahan halaman atau bab dengan jelas.',
          },
        ],
      },
    });

    return normalizeWhitespace(response.text || '');
  } catch {
    return '';
  }
}

export async function extractAndChunkBook(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
  fallbackSummary = ''
): Promise<ParsedBookResult> {
  const ext = path.extname(fileName).toLowerCase();
  const isPdf = ext === '.pdf' || mimeType.includes('pdf');

  if (isPdf) {
    let pageCount = 1;
    let pageTexts: string[] = [];

    try {
      const result = await extractText(new Uint8Array(buffer), { mergePages: false });
      pageCount = Math.max(1, Number(result.totalPages) || 1);
      pageTexts = Array.isArray(result.text)
        ? result.text.map((t) => normalizeWhitespace(String(t || '')))
        : [normalizeWhitespace(String(result.text || ''))];
    } catch {
      pageTexts = [];
    }

    let chunks = chunkPages(pageTexts, 'Halaman');
    let totalChars = chunks.reduce((acc, c) => acc + c.text.length, 0);
    let usedOcrFallback = false;

    // Fallback to Gemini multimodal PDF extraction if PDF contains scanned pages without text layer
    if (totalChars < 80 && buffer.length <= 12 * 1024 * 1024) {
      const ocrText = await extractTextViaGeminiOcr(buffer, 'application/pdf');
      if (ocrText.length >= 40) {
        usedOcrFallback = true;
        const segments = splitParagraphSegments(ocrText);
        chunks = segments.map((text, idx) => ({
          id: `sec-${idx + 1}`,
          index: idx + 1,
          label: `Bagian Ekstraksi ${idx + 1}`,
          pageNumber: idx + 1,
          text,
        }));
        totalChars = chunks.reduce((acc, c) => acc + c.text.length, 0);
      }
    }

    if (chunks.length === 0 && fallbackSummary.trim().length >= 10) {
      const cleanSummary = normalizeWhitespace(fallbackSummary);
      chunks = [
        {
          id: 'sec-1',
          index: 1,
          label: 'Ringkasan Buku Acuan',
          pageNumber: 1,
          text: cleanSummary,
        },
      ];
      totalChars = cleanSummary.length;
    }

    return {
      pageCount,
      extractedCharCount: totalChars,
      chunks,
      usedOcrFallback,
    };
  }

  // Plain text (.txt / .md)
  const rawText = normalizeWhitespace(buffer.toString('utf-8'));
  const effectiveText = rawText || normalizeWhitespace(fallbackSummary);
  const segments = splitParagraphSegments(effectiveText);
  const chunks: ReferenceBookChunk[] = segments.map((text, idx) => ({
    id: `sec-${idx + 1}`,
    index: idx + 1,
    label: `Bagian ${idx + 1}`,
    pageNumber: idx + 1,
    text,
  }));

  return {
    pageCount: Math.max(1, Math.ceil(effectiveText.length / 2200)),
    extractedCharCount: chunks.reduce((acc, c) => acc + c.text.length, 0),
    chunks,
    usedOcrFallback: false,
  };
}

export function sanitizeStoredBookFileName(bookId: string, originalFileName: string): string {
  const ext = path.extname(originalFileName).toLowerCase();
  const safeExt = ext === '.pdf' || ext === '.txt' || ext === '.md' ? ext : '.pdf';
  const safeId = bookId.replace(/[^a-zA-Z0-9_-]/g, '');
  return `${safeId}${safeExt}`;
}

export function ensureSafeBookPath(booksDir: string, storedFileName: string): string {
  const baseName = path.basename(storedFileName);
  const resolved = path.resolve(booksDir, baseName);
  const resolvedDir = path.resolve(booksDir);
  if (!resolved.startsWith(resolvedDir + path.sep)) {
    throw new Error('Unsafe book file path detected.');
  }
  return resolved;
}

export function saveBookFileBuffer(booksDir: string, storedFileName: string, buffer: Buffer): void {
  if (!fs.existsSync(booksDir)) {
    fs.mkdirSync(booksDir, { recursive: true });
  }
  const targetPath = ensureSafeBookPath(booksDir, storedFileName);
  fs.writeFileSync(targetPath, buffer);
}

export function deleteBookFile(booksDir: string, storedFileName: string): void {
  if (!storedFileName) return;
  try {
    const targetPath = ensureSafeBookPath(booksDir, storedFileName);
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
  } catch {
    // Best-effort cleanup
  }
}
