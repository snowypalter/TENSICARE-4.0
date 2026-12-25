import React, { useState } from 'react';
import { Newspaper, Sun, Plus, Pencil, Trash2, CheckCircle2, Eye, EyeOff, X } from 'lucide-react';
import { AdminField } from './AdminField';
import type { DailyHealthTip, HealthArticle } from '../types';

interface AdminHomeContentTabProps {
  articles: HealthArticle[];
  dailyTips: DailyHealthTip[];
  authHeaders: Record<string, string>;
  onRefresh: () => void;
  onNotice: (msg: string) => void;
  onError: (msg: string | null) => void;
}

const IMAGE_PRESETS = [
  {
    label: 'Pola Makan Sehat (3D)',
    url: '/src/assets/images/article_healthy_diet_1796488072410.jpg',
  },
  {
    label: 'Aktivitas Jalan Sehat (3D)',
    url: '/src/assets/images/hero_healthy_lifestyle_1796488069318.jpg',
  },
  {
    label: 'Pembuluh Darah & Jantung (3D)',
    url: '/src/assets/images/education_blood_vessel_1796460488260.jpg',
  },
  {
    label: 'Penggunaan Obat Rasional (3D)',
    url: '/src/assets/images/poster_bijak_obat_1796488071205.jpg',
  },
  {
    label: 'Alat Ukur Tekanan Darah',
    url: '/src/assets/images/bp_monitor_editorial_1796460486871.jpg',
  },
];

export const AdminHomeContentTab: React.FC<AdminHomeContentTabProps> = ({
  articles,
  dailyTips,
  authHeaders,
  onRefresh,
  onNotice,
  onError,
}) => {
  const [subSection, setSubSection] = useState<'tips' | 'articles'>('tips');

  // Create Daily Tip state
  const [tipTitle, setTipTitle] = useState('');
  const [tipDescription, setTipDescription] = useState('');
  const [tipCategory, setTipCategory] = useState<DailyHealthTip['category']>('Pola Makan');
  const [tipSource, setTipSource] = useState('Kemenkes RI & PERHI/InaSH');

  // Edit Daily Tip modal
  const [editingTip, setEditingTip] = useState<DailyHealthTip | null>(null);
  const [editTipForm, setEditTipForm] = useState({
    title: '',
    description: '',
    category: 'Pola Makan' as DailyHealthTip['category'],
    source: '',
  });

  // Create Article state
  const [artCategory, setArtCategory] = useState<HealthArticle['category']>('Dasar Hipertensi');
  const [artTitle, setArtTitle] = useState('');
  const [artSummary, setArtSummary] = useState('');
  const [artContent, setArtContent] = useState('');
  const [artImageUrl, setArtImageUrl] = useState(IMAGE_PRESETS[0].url);
  const [artRefTitle, setArtRefTitle] = useState('Pedoman Teknis Hipertensi & Perilaku CERDIK');
  const [artRefInstitution, setArtRefInstitution] = useState('Kementerian Kesehatan Republik Indonesia');
  const [artRefYear, setArtRefYear] = useState('2021');

  // Edit Article modal
  const [editingArticle, setEditingArticle] = useState<HealthArticle | null>(null);
  const [editArticleForm, setEditArticleForm] = useState({
    category: 'Dasar Hipertensi' as HealthArticle['category'],
    title: '',
    summary: '',
    contentText: '',
    keyPointsText: '',
    imageUrl: IMAGE_PRESETS[0].url,
  });

  // Delete confirmation modal
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: 'tip'; id: string; label: string }
    | { kind: 'article'; id: string; label: string }
    | null
  >(null);

  // Daily Tip Handlers
  const handleCreateTip = async (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    const res = await fetch('/api/admin/daily-tips', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        title: tipTitle,
        description: tipDescription,
        category: tipCategory,
        source: tipSource,
        active: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onError(data.error || 'Gagal menambah tips sehat harian.');
      return;
    }
    setTipTitle('');
    setTipDescription('');
    onNotice('Tips Sehat Hari Ini berhasil ditambahkan dan tayang di Beranda.');
    onRefresh();
  };

  const handleToggleTip = async (tip: DailyHealthTip) => {
    const res = await fetch(`/api/admin/daily-tips/${tip.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({ active: !tip.active }),
    });
    if (res.ok) {
      onNotice(`Status tips "${tip.title}" diperbarui.`);
      onRefresh();
    }
  };

  const handleSaveTipEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTip) return;
    const res = await fetch(`/api/admin/daily-tips/${editingTip.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify(editTipForm),
    });
    const data = await res.json();
    if (!res.ok) {
      onError(data.error || 'Gagal memperbarui tips sehat.');
      return;
    }
    setEditingTip(null);
    onNotice('Tips sehat harian diperbarui.');
    onRefresh();
  };

  // Article Handlers
  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    const paragraphs = artContent
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    const res = await fetch('/api/admin/articles', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        category: artCategory,
        title: artTitle,
        summary: artSummary,
        content: paragraphs.length > 0 ? paragraphs : [artSummary],
        keyPoints: [artSummary],
        readTimeMinutes: Math.max(2, Math.min(12, Math.ceil((artContent.length || 400) / 500))),
        imageUrl: artImageUrl,
        references: [
          {
            title: artRefTitle,
            institutionOrAuthor: artRefInstitution,
            year: Number(artRefYear) || 2021,
          },
        ],
        published: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onError(data.error || 'Gagal menambah artikel kesehatan.');
      return;
    }
    setArtTitle('');
    setArtSummary('');
    setArtContent('');
    onNotice('Artikel kesehatan baru berhasil dipublikasikan ke Beranda.');
    onRefresh();
  };

  const handleToggleArticle = async (article: HealthArticle) => {
    const res = await fetch(`/api/admin/articles/${article.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({ published: !article.published }),
    });
    if (res.ok) {
      onNotice(`Status artikel "${article.title}" diperbarui.`);
      onRefresh();
    }
  };

  const handleSaveArticleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArticle) return;
    const paragraphs = editArticleForm.contentText
      .split(/\n{2,}/)
      .map((s) => s.trim())
      .filter(Boolean);
    const keyPoints = editArticleForm.keyPointsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch(`/api/admin/articles/${editingArticle.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        category: editArticleForm.category,
        title: editArticleForm.title,
        summary: editArticleForm.summary,
        content: paragraphs.length > 0 ? paragraphs : [editArticleForm.summary],
        keyPoints,
        imageUrl: editArticleForm.imageUrl,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onError(data.error || 'Gagal memperbarui artikel.');
      return;
    }
    setEditingArticle(null);
    onNotice('Artikel kesehatan berhasil diperbarui.');
    onRefresh();
  };

  const executePendingDelete = async () => {
    if (!pendingDelete) return;
    const endpoint =
      pendingDelete.kind === 'tip'
        ? `/api/admin/daily-tips/${pendingDelete.id}`
        : `/api/admin/articles/${pendingDelete.id}`;

    const res = await fetch(endpoint, {
      method: 'DELETE',
      credentials: 'include',
      headers: authHeaders,
    });
    if (res.ok) {
      onNotice(`"${pendingDelete.label}" telah dihapus.`);
      onRefresh();
    }
    setPendingDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* Segmented Switch between Daily Tips & Health Articles */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubSection('tips')}
          className={`inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
            subSection === 'tips'
              ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white'
              : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D]'
          }`}
        >
          <Sun className="w-4 h-4" />
          <span>Tips Sehat Hari Ini ({dailyTips.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubSection('articles')}
          className={`inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
            subSection === 'articles'
              ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white'
              : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D]'
          }`}
        >
          <Newspaper className="w-4 h-4" />
          <span>Artikel Kesehatan Beranda ({articles.length})</span>
        </button>
      </div>

      {/* SECTION A: DAILY HEALTH TIPS CRUD */}
      {subSection === 'tips' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateTip}
            className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Tambah Tips Sehat Hari Ini</h2>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5">
                Ditampilkan sebagai kartu cepat di Beranda agar pasien mudah mempraktikkan kebiasaan sehat harian.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <AdminField
                id="tip-create-title"
                label="Judul Tips Singkat"
                required
                hint="Gunakan kalimat aksi 4–8 kata agar rapi di layar tablet & ponsel."
                className="sm:col-span-2"
              >
                <input
                  id="tip-create-title"
                  type="text"
                  value={tipTitle}
                  onChange={(e) => setTipTitle(e.target.value)}
                  placeholder="Cth: Batasi garam dapur maksimal 1 sendok teh/hari"
                  required
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                />
              </AdminField>
              <AdminField
                id="tip-create-cat"
                label="Kategori & Ikon Kartu"
                required
                hint="Menentukan ikon otomatis di kartu Tips Beranda."
              >
                <select
                  id="tip-create-cat"
                  value={tipCategory}
                  onChange={(e) => setTipCategory(e.target.value as DailyHealthTip['category'])}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                >
                  <option value="Pola Makan">Pola Makan</option>
                  <option value="Aktivitas Fisik">Aktivitas Fisik</option>
                  <option value="Kepatuhan Obat">Kepatuhan Obat</option>
                  <option value="Pemantauan">Pemantauan</option>
                </select>
              </AdminField>
            </div>
            <AdminField
              id="tip-create-desc"
              label="Penjelasan Praktis untuk Pasien"
              required
              hint="1–2 kalimat sederhana yang langsung menjawab cara melakukan tips ini."
            >
              <textarea
                id="tip-create-desc"
                value={tipDescription}
                onChange={(e) => setTipDescription(e.target.value)}
                placeholder="Cth: Ganti penyedap tinggi natrium dengan rempah alami seperti bawang putih atau kunyit saat memasak."
                rows={2}
                required
                className="w-full p-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
              />
            </AdminField>
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end justify-between">
              <AdminField
                id="tip-create-source"
                label="Sumber Rujukan Resmi"
                required
                hint="Nama lembaga atau buku pedoman dasar tips ini (cth: Kemenkes RI & PERHI)."
                className="flex-1"
              >
                <input
                  id="tip-create-source"
                  type="text"
                  value={tipSource}
                  onChange={(e) => setTipSource(e.target.value)}
                  placeholder="Cth: Kemenkes RI & PERHI/InaSH"
                  required
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                />
              </AdminField>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Tips</span>
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {dailyTips.map((tip) => (
              <div
                key={tip.id}
                className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] font-semibold">
                    {tip.category} · <span className="text-[#6E6F73] dark:text-[#A6B2C7] font-normal">{tip.source}</span>{' '}
                    ·{' '}
                    <span className={tip.active ? 'text-[#2F3A55] dark:text-[#EBF0F7]' : 'text-[#6E6F73] dark:text-[#A6B2C7]'}>
                      {tip.active ? 'Tayang di Beranda' : 'Disembunyikan'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">{tip.title}</h3>
                  <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">{tip.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTip(tip);
                      setEditTipForm({
                        title: tip.title,
                        description: tip.description,
                        category: tip.category,
                        source: tip.source,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleTip(tip)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#E7E2DE]/70 dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
                  >
                    {tip.active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span>{tip.active ? 'Sembunyikan' : 'Tampilkan'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDelete({ kind: 'tip', id: tip.id, label: tip.title })
                    }
                    className="w-11 h-11 rounded-xl text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center justify-center cursor-pointer"
                    aria-label={`Hapus tips ${tip.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION B: HEALTH ARTICLES CRUD */}
      {subSection === 'articles' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateArticle}
            className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                Tambah Artikel Kesehatan Beranda
              </h2>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5">
                Artikel tampil pada rak edukasi halaman Beranda. Gunakan bahasa awam yang tenang dan selalu cantumkan pedoman ilmiah.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <AdminField
                id="art-create-title"
                label="Judul Artikel Kesehatan"
                required
                hint="Minimal 5 karakter; gunakan judul informatif untuk pasien."
                className="sm:col-span-2"
              >
                <input
                  id="art-create-title"
                  type="text"
                  value={artTitle}
                  onChange={(e) => setArtTitle(e.target.value)}
                  placeholder="Cth: Mengapa Obat Darah Tinggi Tetap Diminum Walau Tensi Sudah Normal?"
                  required
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                />
              </AdminField>
              <AdminField
                id="art-create-cat"
                label="Kategori Artikel"
                required
                hint="Mengelompokkan artikel pada filter Beranda."
              >
                <select
                  id="art-create-cat"
                  value={artCategory}
                  onChange={(e) => setArtCategory(e.target.value as HealthArticle['category'])}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                >
                  <option value="Dasar Hipertensi">Dasar Hipertensi</option>
                  <option value="Gaya Hidup">Gaya Hidup</option>
                  <option value="Kepatuhan Obat">Kepatuhan Obat</option>
                  <option value="Pengukuran Tensi">Pengukuran Tensi</option>
                </select>
              </AdminField>
            </div>

            <AdminField
              id="art-create-summary"
              label="Ringkasan Kartu Beranda"
              required
              hint="1–2 kalimat singkat yang tampil pada kartu pratinjau sebelum pasien membuka artikel."
            >
              <input
                id="art-create-summary"
                type="text"
                value={artSummary}
                onChange={(e) => setArtSummary(e.target.value)}
                placeholder="Cth: Pelajari peran dosis pemeliharaan obat hipertensi dalam mencegah lonjakan tekanan darah diam-diam..."
                required
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
              />
            </AdminField>

            <AdminField
              id="art-create-content"
              label="Isi Lengkap Artikel"
              required
              hint="Format: Tekan Enter 2x (1 baris kosong) untuk memisahkan antar paragraf agar nyaman dibaca di tablet/ponsel."
            >
              <textarea
                id="art-create-content"
                value={artContent}
                onChange={(e) => setArtContent(e.target.value)}
                placeholder="Paragraf 1: Jelaskan latar belakang masalah dengan bahasa awam...&#10;&#10;Paragraf 2: Berikan langkah praktis atau penjelasan ilmiah sederhana..."
                rows={4}
                required
                className="w-full p-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
              />
            </AdminField>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <AdminField
                id="art-create-img"
                label="Gambar Ilustrasi Kartu"
                required
                hint="Pilih visual bertema hipertensi untuk sampul artikel."
              >
                <select
                  id="art-create-img"
                  value={artImageUrl}
                  onChange={(e) => setArtImageUrl(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                >
                  {IMAGE_PRESETS.map((img) => (
                    <option key={img.url} value={img.url}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </AdminField>

              <AdminField
                id="art-create-inst"
                label="Institusi Rujukan"
                required
                hint="Lembaga/penulis pedoman (cth: Kemenkes RI, WHO, PERHI)."
              >
                <input
                  id="art-create-inst"
                  type="text"
                  value={artRefInstitution}
                  onChange={(e) => setArtRefInstitution(e.target.value)}
                  placeholder="Cth: Kemenkes RI / PERHI"
                  required
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>

              <div className="grid grid-cols-3 gap-2">
                <AdminField
                  id="art-create-ref-title"
                  label="Judul Pedoman"
                  required
                  hint="Nama panduan sumber."
                  className="col-span-2"
                >
                  <input
                    id="art-create-ref-title"
                    type="text"
                    value={artRefTitle}
                    onChange={(e) => setArtRefTitle(e.target.value)}
                    placeholder="Cth: Konsensus Hipertensi"
                    required
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                  />
                </AdminField>
                <AdminField
                  id="art-create-ref-year"
                  label="Tahun"
                  required
                  hint="Tahun terbit."
                >
                  <input
                    id="art-create-ref-year"
                    type="number"
                    value={artRefYear}
                    onChange={(e) => setArtRefYear(e.target.value)}
                    min={1990}
                    max={2030}
                    className="w-full min-h-[44px] px-2.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]"
                  />
                </AdminField>
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Terbitkan Artikel ke Beranda</span>
            </button>
          </form>

          <div className="space-y-3">
            {articles.map((article) => (
              <div
                key={article.id}
                className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] font-semibold">
                    {article.category} ·{' '}
                    <span className="text-[#6E6F73] dark:text-[#A6B2C7] font-normal tabular-nums">
                      {article.readTimeMinutes} menit baca
                    </span>{' '}
                    ·{' '}
                    <span className={article.published ? 'text-[#2F3A55] dark:text-[#EBF0F7]' : 'text-[#6E6F73] dark:text-[#A6B2C7]'}>
                      {article.published ? 'Dipublikasikan' : 'Draf'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">{article.title}</h3>
                  <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">{article.summary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingArticle(article);
                      setEditArticleForm({
                        category: article.category,
                        title: article.title,
                        summary: article.summary,
                        contentText: article.content.join('\n\n'),
                        keyPointsText: article.keyPoints.join('\n'),
                        imageUrl: article.imageUrl,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleArticle(article)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#E7E2DE]/70 dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{article.published ? 'Tarik ke Draf' : 'Publikasikan'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDelete({
                        kind: 'article',
                        id: article.id,
                        label: article.title,
                      })
                    }
                    className="w-11 h-11 rounded-xl text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center justify-center cursor-pointer"
                    aria-label={`Hapus artikel ${article.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Edit Daily Tip */}
      {editingTip && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/45 dark:bg-black/70 backdrop-blur-xs"
          onClick={() => setEditingTip(null)}
        >
          <form
            onSubmit={handleSaveTipEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-[#161E2E] rounded-3xl p-6 space-y-4 border border-[#2F3A55]/12 dark:border-[#8DA5D1]/20"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Edit Tips Sehat Hari Ini</h3>
              <button
                type="button"
                onClick={() => setEditingTip(null)}
                className="w-10 h-10 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <AdminField id="tip-edit-title" label="Judul Tips Singkat" required>
              <input
                id="tip-edit-title"
                type="text"
                value={editTipForm.title}
                onChange={(e) => setEditTipForm((p) => ({ ...p, title: e.target.value }))}
                required
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>
            <AdminField
              id="tip-edit-desc"
              label="Penjelasan Praktis untuk Pasien"
              required
              hint="Gunakan 1–2 kalimat yang mudah diikuti pasien."
            >
              <textarea
                id="tip-edit-desc"
                value={editTipForm.description}
                onChange={(e) => setEditTipForm((p) => ({ ...p, description: e.target.value }))}
                rows={3}
                required
                className="w-full p-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminField id="tip-edit-cat" label="Kategori & Ikon" required>
                <select
                  id="tip-edit-cat"
                  value={editTipForm.category}
                  onChange={(e) =>
                    setEditTipForm((p) => ({
                      ...p,
                      category: e.target.value as DailyHealthTip['category'],
                    }))
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                >
                  <option value="Pola Makan">Pola Makan</option>
                  <option value="Aktivitas Fisik">Aktivitas Fisik</option>
                  <option value="Kepatuhan Obat">Kepatuhan Obat</option>
                  <option value="Pemantauan">Pemantauan</option>
                </select>
              </AdminField>
              <AdminField id="tip-edit-source" label="Sumber Rujukan Resmi" required>
                <input
                  id="tip-edit-source"
                  type="text"
                  value={editTipForm.source}
                  onChange={(e) => setEditTipForm((p) => ({ ...p, source: e.target.value }))}
                  required
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTip(null)}
                className="px-4 min-h-[44px] rounded-xl border border-[#2F3A55]/20 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white text-sm font-semibold cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Edit Article */}
      {editingArticle && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/45 dark:bg-black/70 backdrop-blur-xs"
          onClick={() => setEditingArticle(null)}
        >
          <form
            onSubmit={handleSaveArticleEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-white dark:bg-[#161E2E] rounded-3xl p-6 space-y-4 border border-[#2F3A55]/12 dark:border-[#8DA5D1]/20"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Edit Artikel Kesehatan</h3>
              <button
                type="button"
                onClick={() => setEditingArticle(null)}
                className="w-10 h-10 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminField id="art-edit-title" label="Judul Artikel" required>
                <input
                  id="art-edit-title"
                  type="text"
                  value={editArticleForm.title}
                  onChange={(e) => setEditArticleForm((p) => ({ ...p, title: e.target.value }))}
                  required
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
              <AdminField id="art-edit-cat" label="Kategori Artikel" required>
                <select
                  id="art-edit-cat"
                  value={editArticleForm.category}
                  onChange={(e) =>
                    setEditArticleForm((p) => ({
                      ...p,
                      category: e.target.value as HealthArticle['category'],
                    }))
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                >
                  <option value="Dasar Hipertensi">Dasar Hipertensi</option>
                  <option value="Gaya Hidup">Gaya Hidup</option>
                  <option value="Kepatuhan Obat">Kepatuhan Obat</option>
                  <option value="Pengukuran Tensi">Pengukuran Tensi</option>
                </select>
              </AdminField>
            </div>
            <AdminField
              id="art-edit-summary"
              label="Ringkasan Kartu Beranda"
              required
              hint="Ditampilkan sebagai deskripsi singkat pada kartu pratinjau."
            >
              <input
                id="art-edit-summary"
                type="text"
                value={editArticleForm.summary}
                onChange={(e) => setEditArticleForm((p) => ({ ...p, summary: e.target.value }))}
                required
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>
            <AdminField
              id="art-edit-content"
              label="Isi Lengkap Artikel"
              required
              hint="Pisahkan antar paragraf dengan 1 baris kosong (tekan Enter 2 kali)."
            >
              <textarea
                id="art-edit-content"
                value={editArticleForm.contentText}
                onChange={(e) => setEditArticleForm((p) => ({ ...p, contentText: e.target.value }))}
                rows={5}
                required
                className="w-full p-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>
            <AdminField
              id="art-edit-points"
              label="Poin Penting Artikel"
              optional
              hint="Format: Tulis 1 poin per baris (tekan Enter untuk menambah poin baru)."
            >
              <textarea
                id="art-edit-points"
                value={editArticleForm.keyPointsText}
                onChange={(e) =>
                  setEditArticleForm((p) => ({ ...p, keyPointsText: e.target.value }))
                }
                placeholder="Cth: Minum obat pada jam yang sama setiap hari&#10;Catat tekanan darah pagi & malam sebelum kontrol"
                rows={3}
                className="w-full p-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingArticle(null)}
                className="px-4 min-h-[44px] rounded-xl border border-[#2F3A55]/20 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white text-sm font-semibold cursor-pointer"
              >
                Simpan Artikel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Delete Modal */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/45 dark:bg-black/70 backdrop-blur-xs"
          onClick={() => setPendingDelete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#161E2E] rounded-3xl p-6 space-y-4 border border-[#2F3A55]/12 dark:border-[#8DA5D1]/20"
          >
            <h3 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Konfirmasi Penghapusan</h3>
            <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
              Apakah Anda yakin ingin menghapus <strong className="text-[#2F3A55] dark:text-[#EBF0F7]">{pendingDelete.label}</strong> dari
              konten Beranda?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 min-h-[44px] rounded-xl border border-[#2F3A55]/20 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executePendingDelete}
                className="px-5 min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white text-sm font-semibold cursor-pointer"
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
