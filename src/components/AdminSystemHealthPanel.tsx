import React, { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import type { AdminSystemStatus } from '../types';

interface PendingBreakdown {
  education: number;
  medications: number;
  knowledgeBase: number;
}

interface AdminSystemHealthPanelProps {
  systemStatus: AdminSystemStatus | null;
  pendingValidationCount: number;
  pendingBreakdown?: PendingBreakdown;
  authHeaders: Record<string, string>;
  fetchOpts: RequestInit;
  onRefresh: () => void;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const AdminSystemHealthPanel: React.FC<AdminSystemHealthPanelProps> = ({
  systemStatus,
  pendingValidationCount,
  pendingBreakdown,
  authHeaders,
  fetchOpts,
  onRefresh,
  onNotice,
  onError,
}) => {
  const [reviewerName, setReviewerName] = useState('apt. Tim Farmasi Klinis TensiCare');
  const [validationScope, setValidationScope] = useState<'all' | 'education' | 'medications' | 'kb'>('all');
  const [validatingBatch, setValidatingBatch] = useState(false);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [downloadingBackup, setDownloadingBackup] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetLoadingPreview, setResetLoadingPreview] = useState(false);
  const [resetPreview, setResetPreview] = useState<{
    respondents: number;
    bloodPressureLogs: number;
    medicationSchedules: number;
    chatMessages: number;
    flaggedConversations: number;
    activityLogs: number;
    preservedEducationModules: number;
    preservedMedications: number;
    preservedKnowledgeBase: number;
    preservedReferenceBooks: number;
  } | null>(null);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resetting, setResetting] = useState(false);

  const totalPendingForScope = pendingBreakdown
    ? validationScope === 'education'
      ? pendingBreakdown.education
      : validationScope === 'medications'
        ? pendingBreakdown.medications
        : validationScope === 'kb'
          ? pendingBreakdown.knowledgeBase
          : pendingBreakdown.education + pendingBreakdown.medications + pendingBreakdown.knowledgeBase
    : pendingValidationCount;

  const handleBatchValidate = async () => {
    const cleanReviewer = reviewerName.trim();
    if (cleanReviewer.length < 3) {
      onError('Nama validator klinis / apoteker minimal 3 karakter.');
      return;
    }
    setValidatingBatch(true);
    try {
      const res = await fetch('/api/admin/validate-batch', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({
          scope: validationScope,
          reviewerName: cleanReviewer,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menjalankan validasi klinis batch.');
      onNotice(
        data.validatedCount > 0
          ? `${data.validatedCount} konten & referensi berhasil divalidasi oleh ${cleanReviewer}.`
          : 'Seluruh konten pada cakupan terpilih sudah tervalidasi.'
      );
      onRefresh();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Gagal menjalankan validasi batch.');
    } finally {
      setValidatingBatch(false);
    }
  };

  const handleCreateBackup = async () => {
    setCreatingBackup(true);
    try {
      const res = await fetch('/api/admin/system/backup', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat cadangan data.');
      onNotice(`Snapshot cadangan ${data.backup?.fileName || 'terbaru'} tersimpan aman.`);
      onRefresh();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Gagal membuat cadangan data.');
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleDownloadBackup = async () => {
    setDownloadingBackup(true);
    try {
      const res = await fetch('/api/admin/system/backup/download', fetchOpts);
      if (!res.ok) throw new Error('Gagal mengunduh file cadangan.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TensiCare_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotice('File cadangan basis data (.json) berhasil diunduh.');
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Gagal mengunduh file cadangan.');
    } finally {
      setDownloadingBackup(false);
    }
  };

  const handleOpenResetModal = async () => {
    setResetModalOpen(true);
    setResetConfirmText('');
    setResetLoadingPreview(true);
    try {
      const res = await fetch('/api/admin/system/reset-field-preview', fetchOpts);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat pratinjau data uji coba.');
      setResetPreview(data);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Gagal memuat pratinjau reset.');
      setResetModalOpen(false);
    } finally {
      setResetLoadingPreview(false);
    }
  };

  const handleExecuteReset = async () => {
    if (resetConfirmText.trim() !== 'RESET DATA UJI COBA') return;
    setResetting(true);
    try {
      const res = await fetch('/api/admin/system/reset-field-data', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({ confirmationText: resetConfirmText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membersihkan data demo.');
      setResetModalOpen(false);
      setResetConfirmText('');
      onNotice(
        `Data uji coba dibersihkan (${data.removed?.respondents ?? 0} responden demo dihapus). Cadangan otomatis ${data.backup?.fileName || ''} tersimpan.`
      );
      onRefresh();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Gagal membersihkan data uji coba.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-5">
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Card 1: Clinical Pharmacist Batch Validation */}
      <div className="lg:col-span-6 bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                Validasi Klinis Apoteker / Peneliti
              </h2>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                Sahkan konten draf setelah penelaahan klinis agar pasien melihat status tervalidasi resmi.
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold tabular-nums text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0">
            {totalPendingForScope} pending
          </span>
        </div>

        {pendingBreakdown && (
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] p-2.5 border border-[#2F3A55]/10">
              <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">Modul Edukasi</p>
              <p className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                {pendingBreakdown.education}
              </p>
            </div>
            <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] p-2.5 border border-[#2F3A55]/10">
              <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">Monografi Obat</p>
              <p className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                {pendingBreakdown.medications}
              </p>
            </div>
            <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] p-2.5 border border-[#2F3A55]/10">
              <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">Knowledge Base</p>
              <p className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                {pendingBreakdown.knowledgeBase}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-7">
            <label
              htmlFor="batch-reviewer-name"
              className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] mb-1"
            >
              Nama Penelaah / Apoteker Klinis
            </label>
            <input
              id="batch-reviewer-name"
              type="text"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="cth: Tim Pengembang TensiCare"
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-xs text-[#2F3A55] dark:text-[#EBF0F7]"
            />
          </div>
          <div className="sm:col-span-5">
            <label
              htmlFor="batch-validation-scope"
              className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] mb-1"
            >
              Cakupan Konten
            </label>
            <select
              id="batch-validation-scope"
              value={validationScope}
              onChange={(e) =>
                setValidationScope(e.target.value as 'all' | 'education' | 'medications' | 'kb')
              }
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-xs text-[#2F3A55] dark:text-[#EBF0F7]"
            >
              <option value="all">Semua Konten Pending</option>
              <option value="education">Hanya Modul Edukasi</option>
              <option value="medications">Hanya Monografi Obat</option>
              <option value="kb">Hanya Knowledge Base AI</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={validatingBatch || totalPendingForScope === 0}
          onClick={handleBatchValidate}
          className="w-full min-h-[42px] rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] disabled:opacity-55 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          <span>
            {validatingBatch
              ? 'Menyimpan Pengesahan...'
              : totalPendingForScope === 0
                ? 'Seluruh Konten Sudah Tervalidasi'
                : 'Sahkan Konten Menunggu Validasi'}
          </span>
        </button>
      </div>

      {/* Card 2: System Health, Gemini AI Status & Database Backup */}
      <div className="lg:col-span-6 bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#E7E2DE]/80 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                Status Sistem, AI &amp; Cadangan Data
              </h2>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                Pantau ketahanan penyimpanan data penelitian, kesehatan layanan Tanya AI, dan backup JSON.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            aria-label="Muat ulang status sistem"
            className="w-9 h-9 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center cursor-pointer shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {!systemStatus ? (
          <div className="h-24 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D]" />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] p-3 border border-[#2F3A55]/10 space-y-1">
                <p className="text-[#6E6F73] dark:text-[#A6B2C7] flex items-center gap-1">
                  <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Penyimpanan</span>
                </p>
                <p className="font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                  {systemStatus.storageMode === 'postgres' ? 'PostgreSQL + Lokal' : 'Lokal + Auto-Backup'}
                </p>
                <p className="text-[0.6875rem] text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
                  Ukuran DB: {formatBytes(systemStatus.dbSizeBytes)}
                </p>
              </div>

              <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] p-3 border border-[#2F3A55]/10 space-y-1">
                <p className="text-[#6E6F73] dark:text-[#A6B2C7] flex items-center gap-1">
                  <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Layanan Tanya AI</span>
                </p>
                <p className="font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                  {systemStatus.aiStatus === 'healthy'
                    ? 'Aktif & Normal'
                    : systemStatus.aiStatus === 'degraded'
                      ? 'Perlu Perhatian'
                      : 'Belum Dikonfigurasi'}
                </p>
                <p className="text-[0.6875rem] text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
                  {systemStatus.aiTotalCalls} panggilan · {systemStatus.aiFailureCount} gagal
                </p>
              </div>

              <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] p-3 border border-[#2F3A55]/10 space-y-1">
                <p className="text-[#6E6F73] dark:text-[#A6B2C7] flex items-center gap-1">
                  {systemStatus.adminPasscodeSource === 'unconfigured' ? (
                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Keamanan Admin</span>
                </p>
                <p className="font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                  {systemStatus.adminPasscodeSource === 'db_hash'
                    ? 'Hash Scrypt DB'
                    : systemStatus.adminPasscodeSource === 'env'
                      ? 'Variabel Lingkungan'
                      : 'Belum Diatur'}
                </p>
                <p className="text-[0.6875rem] text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
                  {systemStatus.recentBackups.length} snapshot tersimpan
                </p>
              </div>
            </div>

            {systemStatus.lastAiErrorMessage && (
              <p className="text-[0.6875rem] text-[#2F3A55] dark:text-[#FFE6E6] bg-[#E7E2DE]/70 dark:bg-[#2A2029] rounded-xl px-3 py-2">
                Log AI terakhir: {systemStatus.lastAiErrorMessage}
              </p>
            )}
          </>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={creatingBackup}
            onClick={handleCreateBackup}
            className="flex-1 min-h-[42px] px-4 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55"
          >
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{creatingBackup ? 'Menyimpan...' : 'Buat Cadangan Sekarang'}</span>
          </button>

          <button
            type="button"
            disabled={downloadingBackup}
            onClick={handleDownloadBackup}
            className="flex-1 min-h-[42px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{downloadingBackup ? 'Mengunduh...' : 'Unduh File Backup (.json)'}</span>
          </button>
        </div>

        <div className="pt-2 border-t border-[#2F3A55]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">
            Siap mulai pengambilan data Puskesmas? Hapus data demo dengan backup otomatis.
          </p>
          <button
            type="button"
            onClick={handleOpenResetModal}
            className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-xl border border-red-300 dark:border-red-900 bg-red-50/70 dark:bg-red-950/35 hover:bg-red-100 dark:hover:bg-red-950/60 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Data Demo Pra-Lapangan</span>
          </button>
        </div>
      </div>
    </div>

    {resetModalOpen && (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-field-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E1420]/70 backdrop-blur-xs"
      >
        <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-white/15 shadow-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h3
                  id="reset-field-title"
                  className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]"
                >
                  Bersihkan Data Demo Sebelum Uji Lapangan
                </h3>
                <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5">
                  Sistem akan otomatis menyimpan <strong>backup JSON</strong> sebelum menghapus data uji coba.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              aria-label="Tutup dialog"
              className="w-8 h-8 rounded-lg hover:bg-[#E7E2DE] dark:hover:bg-[#1E293D] flex items-center justify-center cursor-pointer text-[#6E6F73]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {resetLoadingPreview || !resetPreview ? (
            <div className="h-24 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D]" />
          ) : (
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-red-50/70 dark:bg-red-950/25 border border-red-200/80 dark:border-red-900/60 p-3 space-y-1">
                <p className="font-bold text-red-800 dark:text-red-300">Akan Dihapus</p>
                <p className="text-red-900/85 dark:text-red-200/85 tabular-nums">
                  • {resetPreview.respondents} responden demo
                  <br />• {resetPreview.bloodPressureLogs} log tensi
                  <br />• {resetPreview.medicationSchedules} jadwal obat
                  <br />• {resetPreview.chatMessages} pesan AI &amp; {resetPreview.flaggedConversations} ditandai
                  <br />• {resetPreview.activityLogs} log aktivitas
                </p>
              </div>
              <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-white/10 p-3 space-y-1">
                <p className="font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Tetap Aman</p>
                <p className="text-[#5C6B8A] dark:text-[#A6B2C7] tabular-nums">
                  • Akun &amp; sandi admin
                  <br />• {resetPreview.preservedEducationModules} modul edukasi
                  <br />• {resetPreview.preservedMedications} monografi obat
                  <br />• {resetPreview.preservedKnowledgeBase} entri KB AI
                  <br />• {resetPreview.preservedReferenceBooks} buku acuan PDF
                </p>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="reset-confirm-input"
              className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7]"
            >
              Ketik <span className="font-mono text-red-700 dark:text-red-300">RESET DATA UJI COBA</span> untuk melanjutkan:
            </label>
            <input
              id="reset-confirm-input"
              type="text"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder="RESET DATA UJI COBA"
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/20 dark:border-white/20 text-sm font-mono text-[#2F3A55] dark:text-[#EBF0F7]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="px-4 min-h-[40px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={resetting || resetConfirmText.trim() !== 'RESET DATA UJI COBA'}
              onClick={handleExecuteReset}
              className="px-4 min-h-[40px] rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
            >
              {resetting ? 'Membersihkan...' : 'Backup & Hapus Data Demo'}
            </button>
          </div>
        </div>
      </div>
    )}
    </div>
  );
};
