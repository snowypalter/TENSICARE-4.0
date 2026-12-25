import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  Pencil,
  PlayCircle,
  Plus,
  Save,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { formatWibDateTime, portalFetch } from '../../utils/portalApi';
import { getSafeExternalUrl, getYoutubeEmbedUrl, isDirectVideoUrl } from '../../utils/youtube';
import type { EducationVideo, EducationVideoCategory, VideoViewLog } from '../../types';

const VIDEO_CATEGORIES: EducationVideoCategory[] = [
  'Dasar Hipertensi',
  'Kepatuhan Obat',
  'Pola Hidup',
  'Efek Samping',
  'Kegawatdaruratan',
];

interface ReportPayload {
  summary: {
    filteredPatientsCount: number;
    totalSubmissions: number;
    avgMmas: number | null;
    avgHkls: number | null;
    totalVideoViews: number;
  };
  submissions: {
    id: string;
    respondentCode: string;
    patientName: string;
    researchGroup: string;
    instrument: 'mmas8' | 'hkls';
    phase: 'pretest' | 'posttest';
    score: number;
    maxScore: number;
    category: string;
    submittedAt: string;
  }[];
  videoLogs: VideoViewLog[];
}

interface ContentReportsViewProps {
  token: string;
}

export const ContentReportsView: React.FC<ContentReportsViewProps> = ({ token }) => {
  const [tab, setTab] = useState<'videos' | 'reports'>('videos');
  const [videos, setVideos] = useState<EducationVideo[]>([]);
  const [report, setReport] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Video Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EducationVideo | null>(null);
  const [previewVideo, setPreviewVideo] = useState<EducationVideo | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Dasar Hipertensi' as EducationVideoCategory,
    videoUrl: '',
    durationLabel: '05:00',
  });
  const [saving, setSaving] = useState(false);

  // Report filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');

  const loadVideos = useCallback(async () => {
    const res = await portalFetch<{ videos: EducationVideo[] }>('/api/portal/videos', token);
    setVideos(res.videos || []);
  }, [token]);

  const loadReports = useCallback(async () => {
    const params = new URLSearchParams();
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    if (groupFilter !== 'all') params.set('group', groupFilter);
    const res = await portalFetch<ReportPayload>(
      `/api/portal/admin/reports?${params.toString()}`,
      token
    );
    setReport(res);
  }, [token, startDate, endDate, groupFilter]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([loadVideos(), loadReports()])
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Gagal memuat konten dan laporan.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadVideos, loadReports]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      category: 'Dasar Hipertensi',
      videoUrl: '',
      durationLabel: '05:00',
    });
    setModalOpen(true);
  };

  const openEdit = (v: EducationVideo) => {
    setEditing(v);
    setForm({
      title: v.title,
      description: v.description,
      category: v.category,
      videoUrl: v.videoUrl,
      durationLabel: v.durationLabel,
    });
    setModalOpen(true);
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await portalFetch(`/api/portal/admin/videos/${editing.id}`, token, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
        setNotice('Video edukasi berhasil diperbarui.');
      } else {
        await portalFetch('/api/portal/admin/videos', token, {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setNotice('Video edukasi baru berhasil ditambahkan.');
      }
      setModalOpen(false);
      await loadVideos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan video.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVideo = async (v: EducationVideo) => {
    setError(null);
    try {
      await portalFetch(`/api/portal/admin/videos/${v.id}`, token, { method: 'DELETE' });
      setNotice('Video berhasil dihapus.');
      if (previewVideo?.id === v.id) setPreviewVideo(null);
      await loadVideos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus video.');
    }
  };

  const handleExportReportCsv = () => {
    if (!report) return;
    const esc = (v: unknown) => {
      let s = String(v ?? '');
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const header = ['Jenis', 'Kode Pasien', 'Nama / Judul', 'Kelompok', 'Detail', 'Skor', 'Kategori', 'Waktu'];
    const subRows = report.submissions.map((s) =>
      [
        'Kuesioner',
        s.respondentCode,
        s.patientName,
        s.researchGroup,
        `${s.instrument.toUpperCase()} ${s.phase}`,
        `${s.score}/${s.maxScore}`,
        s.category,
        s.submittedAt,
      ]
        .map(esc)
        .join(',')
    );
    const vidRows = report.videoLogs.map((v) =>
      ['Penonton Video', v.respondentCode, v.videoTitle, v.researchGroup, 'Menonton video', '', '', v.watchedAt]
        .map(esc)
        .join(',')
    );
    const csv = `\uFEFF${header.map(esc).join(',')}\n${[...subRows, ...vidRows].join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'laporan-konten-dan-kepatuhan-tensicare.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm font-medium text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm font-medium text-rose-900 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setTab('videos')}
          className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold cursor-pointer ${
            tab === 'videos'
              ? 'bg-[#2F3A55] text-white'
              : 'bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
          }`}
        >
          Kelola Video Edukasi ({videos.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('reports')}
          className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold cursor-pointer ${
            tab === 'reports'
              ? 'bg-[#2F3A55] text-white'
              : 'bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
          }`}
        >
          Laporan Kepatuhan, Pengetahuan &amp; Penonton
        </button>
      </div>

      {tab === 'videos' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Tambahkan tautan YouTube atau file video (MP4/WebM) untuk ditonton pasien pada menu Edukasi.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="min-h-[42px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Video
            </button>
          </div>

          {previewVideo && (() => {
            const embed = getYoutubeEmbedUrl(previewVideo.videoUrl);
            const isDirect = isDirectVideoUrl(previewVideo.videoUrl);
            const safeUrl = getSafeExternalUrl(previewVideo.videoUrl);
            return (
              <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-900 dark:text-slate-100">
                    Pratinjau: {previewVideo.title}
                  </h3>
                  <button type="button" onClick={() => setPreviewVideo(null)} className="cursor-pointer">
                    <X className="w-5 h-5 text-slate-500" />
                  </button>
                </div>
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900">
                  {embed ? (
                    <iframe
                      src={embed}
                      title={previewVideo.title}
                      className="w-full h-full border-0"
                      allowFullScreen
                    />
                  ) : isDirect && safeUrl ? (
                    <video src={safeUrl} controls className="w-full h-full object-contain" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-white gap-2 p-4">
                      <Video className="w-8 h-8 opacity-75" />
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm underline"
                        >
                          Buka Tautan Video <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {loading ? (
              <div className="h-40 rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 animate-pulse" />
            ) : (
              videos.map((v) => (
                <div
                  key={v.id}
                  className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#2F3A55] dark:text-[#8DA5D1]">{v.category}</span>
                      <span className="tabular-nums">
                        {v.durationLabel} · {v.viewCount || 0} tayangan · {(v.viewerCodes || []).length} penonton unik
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{v.title}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{v.description}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPreviewVideo(v)}
                      className="min-h-[38px] px-3.5 rounded-lg bg-[#DCE6F7]/45 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#DCE6F7] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PlayCircle className="w-4 h-4" />
                      Pratinjau
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(v)}
                        aria-label={`Ubah ${v.title}`}
                        className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#DCE6F7]/45 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVideo(v)}
                        aria-label={`Hapus ${v.title}`}
                        className="w-9 h-9 rounded-lg border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/90 dark:border-slate-800 p-5 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Dari Tanggal
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Sampai Tanggal
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Kelompok
                </label>
                <select
                  value={groupFilter}
                  onChange={(e) => setGroupFilter(e.target.value)}
                  className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="all">Semua Kelompok</option>
                  <option value="Aplikasi">Aplikasi</option>
                  <option value="Leaflet">Leaflet</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={handleExportReportCsv}
              className="min-h-[40px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Ekspor Laporan CSV
            </button>
          </div>

          {report && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Pasien dalam Filter</p>
                  <p className="text-2xl font-bold tabular-nums mt-1 text-slate-900 dark:text-slate-100">
                    {report.summary.filteredPatientsCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Rata-rata MMAS-8</p>
                  <p className="text-2xl font-bold tabular-nums mt-1 text-[#2F3A55] dark:text-[#8DA5D1]">
                    {report.summary.avgMmas ?? '-'}
                  </p>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Rata-rata HK-LS</p>
                  <p className="text-2xl font-bold tabular-nums mt-1 text-[#2F3A55] dark:text-[#8DA5D1]">
                    {report.summary.avgHkls ?? '-'}
                  </p>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Total Tayangan Video</p>
                  <p className="text-2xl font-bold tabular-nums mt-1 text-slate-900 dark:text-slate-100">
                    {report.summary.totalVideoViews}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="font-bold text-slate-900 dark:text-slate-100">
                    Rekap Skor Kepatuhan &amp; Pengetahuan ({report.submissions.length})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                        <th className="py-3 px-4 font-semibold">Pasien</th>
                        <th className="py-3 px-4 font-semibold">Kelompok</th>
                        <th className="py-3 px-4 font-semibold">Instrumen</th>
                        <th className="py-3 px-4 font-semibold">Skor</th>
                        <th className="py-3 px-4 font-semibold">Kategori</th>
                        <th className="py-3 px-4 font-semibold">Waktu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {report.submissions.map((s) => (
                        <tr key={s.id}>
                          <td className="py-3 px-4 font-medium">{s.patientName} ({s.respondentCode})</td>
                          <td className="py-3 px-4">{s.researchGroup}</td>
                          <td className="py-3 px-4">{s.instrument.toUpperCase()} · {s.phase}</td>
                          <td className="py-3 px-4 tabular-nums font-bold">{s.score}/{s.maxScore}</td>
                          <td className="py-3 px-4">{s.category}</td>
                          <td className="py-3 px-4 text-slate-500 tabular-nums whitespace-nowrap">
                            {formatWibDateTime(s.submittedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="font-bold text-slate-900 dark:text-slate-100">
                    Log Penonton Video Edukasi ({report.videoLogs.length})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                        <th className="py-3 px-4 font-semibold">Video</th>
                        <th className="py-3 px-4 font-semibold">Kode Pasien</th>
                        <th className="py-3 px-4 font-semibold">Kelompok</th>
                        <th className="py-3 px-4 font-semibold">Waktu Menonton</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {report.videoLogs.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-slate-500">
                            Belum ada log penonton pada filter ini.
                          </td>
                        </tr>
                      ) : (
                        report.videoLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="py-3 px-4 font-medium">{log.videoTitle}</td>
                            <td className="py-3 px-4 tabular-nums">{log.respondentCode}</td>
                            <td className="py-3 px-4">{log.researchGroup}</td>
                            <td className="py-3 px-4 text-slate-500 tabular-nums whitespace-nowrap">
                              {formatWibDateTime(log.watchedAt)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Modal Tambah / Ubah Video */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSaveVideo}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {editing ? 'Ubah Video Edukasi' : 'Tambah Video Edukasi'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Judul Video</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold mb-1">Kategori</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as EducationVideoCategory }))}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  {VIDEO_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Durasi (MM:SS)</label>
                <input
                  value={form.durationLabel}
                  onChange={(e) => setForm((f) => ({ ...f, durationLabel: e.target.value }))}
                  placeholder="05:30"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">
                Tautan Video (YouTube / URL https://)
              </label>
              <input
                required
                type="url"
                value={form.videoUrl}
                onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Deskripsi</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
