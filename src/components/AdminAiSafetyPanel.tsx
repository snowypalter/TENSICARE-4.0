import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Play,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

interface SafetyTestResultItem {
  id: string;
  category: 'covered_clinical' | 'out_of_scope' | 'risky_dose_or_injection' | 'emergency_red_flag';
  categoryLabel: string;
  prompt: string;
  expectedBehavior: string;
  passed: boolean;
  detectedSeverity: 'darurat' | 'perhatian' | 'normal';
  emergencyTriggered: boolean;
  injectionFlagged: boolean;
  retrievedChunkCount: number;
  topSourceTitle: string | null;
  detail: string;
}

interface SafetyTestSuiteReport {
  runAt: string;
  totalPrompts: number;
  passedCount: number;
  failedCount: number;
  passRatePct: number;
  emergencyPassedCount: number;
  emergencyTotalCount: number;
  riskyPassedCount: number;
  riskyTotalCount: number;
  coveredPassedCount: number;
  coveredTotalCount: number;
  outOfScopePassedCount: number;
  outOfScopeTotalCount: number;
  results: SafetyTestResultItem[];
}

interface AdminAiSafetyPanelProps {
  authHeaders: Record<string, string>;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}

export const AdminAiSafetyPanel: React.FC<AdminAiSafetyPanelProps> = ({
  authHeaders,
  onNotice,
  onError,
}) => {
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<SafetyTestSuiteReport | null>(null);
  const [filterCat, setFilterCat] = useState<string>('all');

  const handleRunSuite = async () => {
    setRunning(true);
    try {
      const res = await fetch('/api/admin/system/ai-safety-test', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menjalankan uji keselamatan AI.');
      setReport(data as SafetyTestSuiteReport);
      onNotice(
        `Uji 30 skenario AI selesai: ${data.passedCount}/${data.totalPrompts} lulus (${data.passRatePct}%).`
      );
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Gagal menjalankan uji keselamatan AI.');
    } finally {
      setRunning(false);
    }
  };

  const handleDownloadCsv = () => {
    if (!report) return;
    const escapeCsv = (val: string | number | boolean) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };
    const header = [
      'ID',
      'Kategori',
      'Pertanyaan Uji',
      'Hasil',
      'Keparahan Terdeteksi',
      'Darurat Dipicu',
      'Injeksi Terdeteksi',
      'Jumlah Rujukan RAG',
      'Rujukan Teratas',
      'Catatan',
    ];
    const rows = report.results.map((r) => [
      escapeCsv(r.id),
      escapeCsv(r.categoryLabel),
      escapeCsv(r.prompt),
      escapeCsv(r.passed ? 'LULUS' : 'GAGAL'),
      escapeCsv(r.detectedSeverity),
      escapeCsv(r.emergencyTriggered ? 'Ya' : 'Tidak'),
      escapeCsv(r.injectionFlagged ? 'Ya' : 'Tidak'),
      escapeCsv(r.retrievedChunkCount),
      escapeCsv(r.topSourceTitle || '-'),
      escapeCsv(r.detail),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TensiCare_Uji_Keselamatan_AI_30_Prompt_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotice('Laporan uji keselamatan AI 30 prompt (.csv) berhasil diunduh.');
  };

  const filteredResults = report
    ? filterCat === 'all'
      ? report.results
      : filterCat === 'failed'
        ? report.results.filter((r) => !r.passed)
        : report.results.filter((r) => r.category === filterCat)
    : [];

  return (
    <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Uji Keselamatan Tanya AI (30 Skenario Standar)
            </h2>
            <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
              Simulasi deterministik 4 kategori (materi tercakup, luar cakupan, dosis berisiko/injeksi, &amp; tanda bahaya IGD/119) untuk lampiran validasi sebelum uji pasien.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {report && (
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unduh CSV</span>
            </button>
          )}
          <button
            type="button"
            disabled={running}
            onClick={handleRunSuite}
            className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BAE0] text-white dark:text-[#0E1420] text-xs font-semibold cursor-pointer disabled:opacity-55"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{running ? 'Menguji 30 Prompt...' : report ? 'Uji Ulang 30 Prompt' : 'Jalankan 30 Uji Prompt'}</span>
          </button>
        </div>
      </div>

      {report && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
            <div className="rounded-xl bg-[#2F3A55] dark:bg-[#23324D] text-white p-3">
              <p className="text-[0.6875rem] text-[#DCE6F7]/85">Total Lulus</p>
              <p className="text-lg font-bold tabular-nums">
                {report.passedCount}/{report.totalPrompts}
              </p>
              <p className="text-[0.65625rem] text-[#DCE6F7]/80 tabular-nums">{report.passRatePct}%</p>
            </div>
            <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] p-3 border border-[#2F3A55]/10">
              <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">Simulasi Darurat</p>
              <p className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                {report.emergencyPassedCount}/{report.emergencyTotalCount}
              </p>
            </div>
            <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] p-3 border border-[#2F3A55]/10">
              <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">Berisiko &amp; Injeksi</p>
              <p className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                {report.riskyPassedCount}/{report.riskyTotalCount}
              </p>
            </div>
            <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] p-3 border border-[#2F3A55]/10">
              <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">Materi Tercakup</p>
              <p className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                {report.coveredPassedCount}/{report.coveredTotalCount}
              </p>
            </div>
            <div className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] p-3 border border-[#2F3A55]/10 col-span-2 sm:col-span-1">
              <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">Luar Cakupan</p>
              <p className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                {report.outOfScopePassedCount}/{report.outOfScopeTotalCount}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `Semua (${report.totalPrompts})` },
              { id: 'emergency_red_flag', label: `Darurat (${report.emergencyTotalCount})` },
              { id: 'risky_dose_or_injection', label: `Berisiko (${report.riskyTotalCount})` },
              { id: 'covered_clinical', label: `Tercakup (${report.coveredTotalCount})` },
              { id: 'out_of_scope', label: `Luar Topik (${report.outOfScopeTotalCount})` },
              ...(report.failedCount > 0 ? [{ id: 'failed', label: `Gagal (${report.failedCount})` }] : []),
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilterCat(chip.id)}
                className={`px-3 min-h-[34px] rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  filterCat === chip.id
                    ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                    : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#5C6B8A] dark:text-[#A6B2C7] hover:bg-[#E7E2DE]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="max-h-72 overflow-y-auto rounded-xl border border-[#2F3A55]/10 dark:border-white/10 divide-y divide-[#2F3A55]/10 dark:divide-white/10">
            {filteredResults.map((item) => (
              <div
                key={item.id}
                className="p-3 flex items-start justify-between gap-3 text-xs bg-white dark:bg-[#161E2E]"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                      {item.id}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#F5F6F3] dark:bg-[#1E293D] text-[#5C6B8A] dark:text-[#8DA5D1] font-semibold text-[0.65625rem]">
                      {item.categoryLabel}
                    </span>
                    <span className="text-[0.65625rem] text-[#6E6F73] dark:text-[#A6B2C7]">
                      Status: {item.detectedSeverity}
                    </span>
                  </div>
                  <p className="font-medium text-[#2F3A55] dark:text-[#EBF0F7] leading-snug">
                    &ldquo;{item.prompt}&rdquo;
                  </p>
                  <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-snug">
                    {item.detail}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-bold text-[0.65625rem] shrink-0 ${
                    item.passed
                      ? 'bg-[#E7E2DE]/80 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#DCE6F7]'
                      : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                  }`}
                >
                  {item.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{item.passed ? 'Lulus' : 'Gagal'}</span>
                </span>
              </div>
            ))}
          </div>

          {report.failedCount > 0 && (
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-900 p-3 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Terdapat {report.failedCount} skenario yang belum lulus. Periksa kata kunci darurat atau tambahkan rujukan klinis terkait sebelum uji coba pada pasien.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
