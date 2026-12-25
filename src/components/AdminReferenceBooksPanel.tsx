import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Download,
  Eye,
  FileText,
  Loader2,
  Trash2,
  Upload,
  X,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { AdminField } from './AdminField';
import type { ReferenceBook } from '../types';

export interface ReferenceBookListItem extends ReferenceBook {
  chunkCount?: number;
}

interface AdminReferenceBooksPanelProps {
  token: string;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
  onChanged?: () => void;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const base64 = res.includes(',') ? res.split(',')[1] || '' : res;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas dari perangkat Anda.'));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const AdminReferenceBooksPanel: React.FC<AdminReferenceBooksPanelProps> = ({
  token,
  onNotice,
  onError,
  onChanged,
}) => {
  const [books, setBooks] = useState<ReferenceBookListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [authorOrPublisher, setAuthorOrPublisher] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [category, setCategory] = useState('Buku Acuan Klinis');
  const [description, setDescription] = useState('');
  const [activeForAi, setActiveForAi] = useState(true);
  const [showAsReference, setShowAsReference] = useState(true);
  const [syncToModules, setSyncToModules] = useState(true);
  const [syncingBookId, setSyncingBookId] = useState<string | null>(null);

  const [previewBook, setPreviewBook] = useState<ReferenceBook | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<ReferenceBookListItem | null>(null);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/books', {
        credentials: 'include',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.books)) {
        setBooks(data.books);
      }
    } catch {
      // Non-blocking
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
    if (file && !title.trim()) {
      const cleanName = file.name.replace(/\.(pdf|txt|md)$/i, '').replace(/[_-]+/g, ' ').trim();
      setTitle(cleanName);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      onError('Pilih berkas buku PDF, TXT, atau MD terlebih dahulu.');
      return;
    }
    if (selectedFile.size > 15 * 1024 * 1024) {
      onError('Ukuran berkas buku maksimal 15 MB.');
      return;
    }

    setUploading(true);
    try {
      const base64Data = await readFileAsBase64(selectedFile);
      const parsedYear = Number.parseInt(year, 10) || new Date().getFullYear();
      const res = await fetch('/api/admin/books/upload', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'TENSI-CARE',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          authorOrPublisher: authorOrPublisher.trim(),
          year: parsedYear,
          category: category.trim() || 'Buku Acuan Klinis',
          description: description.trim(),
          fileName: selectedFile.name,
          mimeType: selectedFile.type || 'application/pdf',
          base64Data,
          activeForAi,
          showAsReference,
          syncToModules,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Gagal mengunggah buku acuan.');
        return;
      }

      setSelectedFile(null);
      setTitle('');
      setAuthorOrPublisher('');
      setDescription('');
      const inputEl = document.getElementById('tc-book-file-input') as HTMLInputElement | null;
      if (inputEl) inputEl.value = '';

      const chunkCount = data.book?.chunkCount ?? data.book?.chunks?.length ?? 0;
      const syncInfo = data.syncResult?.aiSynthesized
        ? ` & ${data.syncResult.syncedModulesCount} modul Edukasi disusun dari buku`
        : data.syncResult?.syncedModulesCount
          ? ` & disematkan ke ${data.syncResult.syncedModulesCount} modul Edukasi`
          : '';
      onNotice(
        `Buku acuan "${data.book?.title}" berhasil diunggah (${chunkCount} bagian diindeks${syncInfo}).`
      );
      await loadBooks();
      onChanged?.();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Gagal memproses unggahan buku.');
    } finally {
      setUploading(false);
    }
  };

  const handleToggle = async (
    book: ReferenceBookListItem,
    patch: { activeForAi?: boolean; showAsReference?: boolean }
  ) => {
    const res = await fetch(`/api/admin/books/${book.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'TENSI-CARE',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      onError(data.error || 'Gagal memperbarui status buku.');
      return;
    }
    onNotice(`Pengaturan buku "${book.title}" diperbarui.`);
    await loadBooks();
    onChanged?.();
  };

  const handleSyncModulesFromBook = async (book: ReferenceBookListItem) => {
    setSyncingBookId(book.id);
    try {
      const res = await fetch(`/api/admin/books/${book.id}/sync-modules`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'TENSI-CARE',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rewriteModulesWithAi: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Gagal menyelaraskan modul Edukasi dari buku acuan.');
        return;
      }
      const modeText = data.syncResult?.aiSynthesized
        ? `Isi & ${data.syncResult.syncedModulesCount} modul Edukasi berhasil disusun ulang dari buku "${book.title}".`
        : `Buku "${book.title}" disematkan sebagai acuan utama pada seluruh modul Edukasi & konten.`;
      onNotice(modeText);
      await loadBooks();
      onChanged?.();
    } catch {
      onError('Gagal menyusun modul dari buku acuan.');
    } finally {
      setSyncingBookId(null);
    }
  };

  const handleOpenPreview = async (book: ReferenceBookListItem) => {
    setPreviewLoading(true);
    try {
      const res = await fetch(`/api/admin/books/${book.id}`, {
        credentials: 'include',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.book) {
        onError(data.error || 'Gagal memuat isi buku acuan.');
        return;
      }
      setPreviewBook(data.book);
    } catch {
      onError('Gagal memuat pratinjau isi buku.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDownloadBook = async (book: ReferenceBookListItem) => {
    try {
      const res = await fetch(`/api/admin/books/${book.id}/download?download=1`, {
        credentials: 'include',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        onError('Berkas buku tidak dapat diunduh.');
        return;
      }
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
      onError('Gagal mengunduh berkas buku.');
    }
  };

  const handleDeleteBook = async (book: ReferenceBookListItem) => {
    const res = await fetch(`/api/admin/books/${book.id}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: {
        'X-Requested-With': 'TENSI-CARE',
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      onError(data.error || 'Gagal menghapus buku acuan.');
      return;
    }
    setConfirmDelete(null);
    onNotice(`Buku acuan "${book.title}" dihapus.`);
    await loadBooks();
    onChanged?.();
  };

  return (
    <div className="space-y-5">
      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/14 dark:border-[#8DA5D1]/18 space-y-4 shadow-[0_6px_20px_-10px_rgba(47,58,85,0.08)] dark:shadow-none"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
              <span>Upload Buku Acuan &amp; Referensi Tanya AI</span>
            </h2>
            <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5">
              Unggah buku/panduan PDF, TXT, atau Markdown (maks. 15 MB) agar dijadikan acuan resmi
              website dan rujukan utama jawaban Tanya AI.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-dashed border-[#5C6B8A]/45 dark:border-[#8DA5D1]/40 bg-[#F5F6F3]/80 dark:bg-[#1E293D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7] truncate">
                {selectedFile ? selectedFile.name : 'Pilih berkas buku (.pdf, .txt, .md)'}
              </p>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                {selectedFile
                  ? `${formatBytes(selectedFile.size)} · Siap diekstrak & diindeks untuk Tanya AI`
                  : 'Teks halaman akan diindeks otomatis menjadi sumber kutipan Tanya AI'}
              </p>
            </div>
          </div>

          <label
            htmlFor="tc-book-file-input"
            className="inline-flex items-center justify-center gap-2 px-4 min-h-[42px] rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/20 dark:border-[#8DA5D1]/25 hover:bg-[#E7E2DE]/65 dark:hover:bg-[#27354D] text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] cursor-pointer shrink-0"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>{selectedFile ? 'Ganti Berkas' : 'Pilih Berkas'}</span>
            <input
              id="tc-book-file-input"
              type="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <AdminField
            id="book-title"
            label="Judul Buku / Pedoman"
            required
            hint="Otomatis terisi dari nama berkas bila dikosongkan; dapat disunting agar mudah dikenali pasien."
            className="sm:col-span-2"
          >
            <input
              id="book-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Cth: Konsensus Penatalaksanaan Hipertensi"
              required
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
            />
          </AdminField>

          <AdminField
            id="book-author"
            label="Penulis / Penerbit Resmi"
            required
            hint="Nama organisasi atau penulis utama (cth: Kemenkes RI, PERHI)."
          >
            <input
              id="book-author"
              type="text"
              value={authorOrPublisher}
              onChange={(e) => setAuthorOrPublisher(e.target.value)}
              placeholder="Cth: Kemenkes RI / PERHI"
              required
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
            />
          </AdminField>

          <AdminField
            id="book-year"
            label="Tahun Terbit"
            required
            hint="Tahun publikasi pedoman (1980–2035)."
          >
            <input
              id="book-year"
              type="number"
              min={1980}
              max={2035}
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="2024"
              required
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]"
            />
          </AdminField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <AdminField
            id="book-category"
            label="Kategori Buku Acuan"
            optional
            hint="Pengelompokan topik, mis. Buku Acuan Klinis atau Farmakoterapi."
          >
            <input
              id="book-category"
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Buku Acuan Klinis"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
            />
          </AdminField>

          <AdminField
            id="book-description"
            label="Ringkasan Isi Buku"
            optional
            hint="Diperlukan bila PDF berupa hasil pindai (scan) agar tetap terindeks di Tanya AI."
            className="sm:col-span-2"
          >
            <input
              id="book-description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cth: Panduan diagnosis, target tensi, dan tata laksana obat hipertensi dewasa..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
            />
          </AdminField>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-5 text-sm text-[#2F3A55] dark:text-[#EBF0F7]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeForAi}
                  onChange={(e) => setActiveForAi(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#2F3A55] dark:accent-[#8DA5D1]"
                />
                <span>Gunakan sebagai acuan jawaban Tanya AI</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAsReference}
                  onChange={(e) => setShowAsReference(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#2F3A55] dark:accent-[#8DA5D1]"
                />
                <span>Tampilkan di daftar Buku Acuan Edukasi</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncToModules}
                  onChange={(e) => setSyncToModules(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#2F3A55] dark:accent-[#8DA5D1]"
                />
                <span>Jadikan acuan utama isi &amp; modul Edukasi</span>
              </label>
            </div>
            <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">
              Centang opsi ketiga bila buku ini akan dijadikan sumber penyusunan otomatis modul Edukasi pasien.
            </p>
          </div>

          <button
            type="submit"
            disabled={uploading || !selectedFile}
            className="min-h-[44px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Memproses Buku...</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>Unggah &amp; Jadikan Acuan</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Uploaded Reference Books List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Daftar Buku Acuan Terunggah ({books.length})
          </h3>
          {previewLoading && (
            <span className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] inline-flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Memuat pratinjau...
            </span>
          )}
        </div>

        {loading ? (
          <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
            Memuat daftar buku acuan...
          </div>
        ) : books.length === 0 ? (
          <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
            Belum ada buku yang diunggah. Unggah PDF atau dokumen teks di atas untuk menjadikannya
            acuan resmi website dan jawaban Tanya AI.
          </div>
        ) : (
          books.map((book) => {
            const indexedCount = book.chunkCount ?? book.chunks.length;
            return (
              <div
                key={book.id}
                className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                    <span className="font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">{book.category}</span>
                    <span>·</span>
                    <span>
                      {book.authorOrPublisher} ({book.year})
                    </span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {book.pageCount} hal · {indexedCount} bagian terindeks ({formatBytes(book.fileSizeBytes)})
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug">{book.title}</h4>

                  {book.description && (
                    <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed">{book.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        book.activeForAi ? 'text-[#2F3A55] dark:text-[#EBF0F7]' : 'text-[#6E6F73] dark:text-[#A6B2C7]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                      {book.activeForAi ? 'Aktif sebagai acuan Tanya AI' : 'Nonaktif di Tanya AI'}
                    </span>
                    <span className="text-[#6E6F73] dark:text-[#A6B2C7]">
                      · {book.showAsReference ? 'Ditampilkan di Edukasi Pasien' : 'Tersembunyi dari Edukasi'}
                    </span>
                    {book.usedAsModuleBasis && (
                      <span className="text-[#2F3A55] dark:text-[#8DA5D1] font-semibold">
                        · Acuan Utama Modul Edukasi
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={syncingBookId === book.id}
                    onClick={() => handleSyncModulesFromBook(book)}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-[#E7E2DE]/80 dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {syncingBookId === book.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {syncingBookId === book.id ? 'Menyusun Modul...' : 'Susun Modul Edukasi'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenPreview(book)}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Isi Teks</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadBook(book)}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggle(book, { activeForAi: !book.activeForAi })}
                    className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      book.activeForAi
                        ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white hover:bg-[#5C6B8A] dark:hover:bg-[#7184A8]'
                        : 'bg-[#E7E2DE] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/80 dark:hover:bg-[#27354D]'
                    }`}
                  >
                    {book.activeForAi ? 'AI: Aktif' : 'AI: Nonaktif'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggle(book, { showAsReference: !book.showAsReference })}
                    className="min-h-[42px] px-3.5 rounded-xl bg-[#E7E2DE]/70 dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold cursor-pointer"
                  >
                    {book.showAsReference ? 'Acuan: Tampil' : 'Acuan: Sembunyi'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDelete(book)}
                    aria-label={`Hapus buku ${book.title}`}
                    className="w-10 h-10 rounded-xl text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Extracted Text Preview Modal */}
      {previewBook && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-book-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/55 dark:bg-black/75 backdrop-blur-xs"
          onClick={() => setPreviewBook(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[86vh] flex flex-col bg-white dark:bg-[#161E2E] rounded-3xl overflow-hidden border border-[#2F3A55]/15 dark:border-[#8DA5D1]/20 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#F5F6F3] dark:bg-[#1E293D] border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                  {previewBook.authorOrPublisher} ({previewBook.year})
                </p>
                <h3 id="preview-book-title" className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                  {previewBook.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBook(null)}
                aria-label="Tutup pratinjau buku"
                className="w-10 h-10 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/20 text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                Potongan teks terindeks yang digunakan Tanya AI ({previewBook.chunks.length} bagian):
              </p>
              {previewBook.chunks.map((sec) => (
                <div
                  key={sec.id}
                  className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 p-4 space-y-1.5"
                >
                  <p className="font-mono text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                    {sec.label} · ID: BOOK:{previewBook.id}:{sec.id}
                  </p>
                  <p className="text-sm text-[#2F3A55] dark:text-[#EBF0F7]/90 leading-relaxed whitespace-pre-line">
                    {sec.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/55 dark:bg-black/75 backdrop-blur-xs"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#161E2E] rounded-3xl p-6 space-y-4 border border-[#2F3A55]/15 dark:border-[#8DA5D1]/20 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Hapus Buku Acuan?</h3>
            <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
              Buku <strong className="text-[#2F3A55] dark:text-[#EBF0F7]">{confirmDelete.title}</strong> akan dihapus
              dari daftar acuan dan indeks Tanya AI.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 min-h-[42px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleDeleteBook(confirmDelete)}
                className="px-4 min-h-[42px] rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white text-sm font-semibold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
