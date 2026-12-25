import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  HeartPulse,
  Search,
} from 'lucide-react';
import type { AdminPatientMonitoringData } from '../types';

interface AdminMonitoringTabProps {
  monitoring: AdminPatientMonitoringData | null;
}

export const AdminMonitoringTab: React.FC<AdminMonitoringTabProps> = ({ monitoring }) => {
  const [filterMode, setFilterMode] = useState<'all' | 'alerts' | 'low-adherence'>('all');
  const [search, setSearch] = useState('');

  const filteredSummaries = useMemo(() => {
    if (!monitoring) return [];
    const q = search.trim().toLowerCase();
    return monitoring.respondentSummaries.filter((item) => {
      if (filterMode === 'alerts' && item.alertCount === 0) return false;
      if (
        filterMode === 'low-adherence' &&
        (item.activeSchedulesCount === 0 || item.adherence7dPct >= 80)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        (item.latestBp?.classification || '').toLowerCase().includes(q)
      );
    });
  }, [monitoring, filterMode, search]);

  if (!monitoring) {
    return (
      <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-8 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 text-center text-[#6E6F73] dark:text-[#A6B2C7]">
        Memuat pemantauan tensi dan kepatuhan obat pasien...
      </div>
    );
  }

  const { summary, recentAlerts, todayDateWib } = monitoring;
  const adherenceRate =
    summary.enabledSchedules > 0
      ? Math.round((summary.takenTodayCount / summary.enabledSchedules) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Intro Banner */}
      <div className="bg-[#E7E2DE]/65 dark:bg-[#1E293D] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-[#5C6B8A] dark:text-[#8DA5D1]" />
            <span>Pemantauan Tensi (HBPM) &amp; Alarm Minum Obat</span>
          </h2>
          <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
            Pantau catatan tekanan darah mandiri pasien, deteksi dini nilai berisiko tinggi
            (&ge;180/120 atau &lt;90/60 mmHg), dan kepatuhan alarm obat harian ({todayDateWib}).
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-4 sm:p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18">
          <p className="text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7]">Catatan Tensi HBPM</p>
          <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums mt-1">
            {summary.totalBpLogs}
          </p>
          <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] mt-0.5">
            Total pengukuran tersimpan
          </p>
        </div>

        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-4 sm:p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18">
          <p className="text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7]">Peringatan Tensi Klinis</p>
          <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums mt-1">
            {summary.activeAlertCount}
          </p>
          <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] mt-0.5 tabular-nums">
            Pada {summary.respondentsWithAlerts} responden
          </p>
        </div>

        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-4 sm:p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18">
          <p className="text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7]">Alarm Obat Aktif</p>
          <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums mt-1">
            {summary.enabledSchedules}
          </p>
          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5 tabular-nums">
            Dari {summary.totalSchedules} total jadwal
          </p>
        </div>

        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-4 sm:p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18">
          <p className="text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7]">Kepatuhan Obat Hari Ini</p>
          <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums mt-1">
            {adherenceRate}%
          </p>
          <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1] mt-0.5 tabular-nums">
            {summary.takenTodayCount}/{summary.enabledSchedules} hari ini · 7h:{' '}
            {summary.avgAdherence7dPct !== null ? `${summary.avgAdherence7dPct}%` : '-'}
          </p>
        </div>
      </div>

      {/* High-Risk BP Alerts Feed */}
      <div className="bg-white dark:bg-[#161E2E] rounded-2xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" />
            <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Catatan Tensi &amp; Nadi Berisiko ({recentAlerts.length})
            </h3>
          </div>
          <span className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
            Otomatis ditandai saat sistolik &ge;180 / diastolik &ge;120 / hipotensi &lt;90/60 / nadi ekstrem
          </span>
        </div>

        {recentAlerts.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#6E6F73] dark:text-[#A6B2C7] flex flex-col items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-[#5C6B8A] dark:text-[#8DA5D1]" />
            <span>Belum ada catatan tensi berisiko tinggi dari responden.</span>
          </div>
        ) : (
          <div className="divide-y divide-[#2F3A55]/10 dark:divide-[#8DA5D1]/15">
            {recentAlerts.map((alert) => (
              <div
                key={alert.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F6F3]/60 dark:hover:bg-[#1E293D]/60"
              >
                <div className="space-y-1">
                  <div className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] flex flex-wrap items-center gap-x-2">
                    <span className="font-mono font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                      {alert.respondentCode}
                    </span>
                    <span>·</span>
                    <span>{alert.respondentLabel}</span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {new Date(alert.createdAt).toLocaleString('id-ID', {
                        timeZone: 'Asia/Jakarta',
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}{' '}
                      WIB ({alert.period})
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                    {alert.systolic}/{alert.diastolic} mmHg
                    {alert.pulse ? ` · Nadi ${alert.pulse} bpm` : ''} —{' '}
                    <span className="text-[#5C6B8A] dark:text-[#8DA5D1]">{alert.classification}</span>
                  </p>
                  {alert.notes && (
                    <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                      Catatan pasien: &ldquo;{alert.notes}&rdquo;
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Per-Respondent Monitoring Table */}
      <div className="bg-white dark:bg-[#161E2E] rounded-2xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" />
            <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Ringkasan Pemantauan per Responden ({filteredSummaries.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3.5 min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                filterMode === 'all'
                  ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white'
                  : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7]'
              }`}
            >
              Semua ({monitoring.respondentSummaries.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('alerts')}
              className={`px-3.5 min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                filterMode === 'alerts'
                  ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white'
                  : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7]'
              }`}
            >
              Ada Peringatan Tensi ({summary.respondentsWithAlerts})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('low-adherence')}
              className={`px-3.5 min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                filterMode === 'low-adherence'
                  ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white'
                  : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7]'
              }`}
            >
              Kepatuhan &lt;80% (7h)
            </button>
            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-[#6E6F73] dark:text-[#A6B2C7] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode / klasifikasi..."
                className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-xs text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F6F3] dark:bg-[#1E293D] text-[#6E6F73] dark:text-[#A6B2C7]">
              <tr>
                <th className="px-4 py-3 font-semibold">Responden</th>
                <th className="px-4 py-3 font-semibold">Tensi Terakhir</th>
                <th className="px-4 py-3 font-semibold text-right">Log HBPM</th>
                <th className="px-4 py-3 font-semibold text-right">Alarm &amp; Kepatuhan 7h/30h</th>
                <th className="px-4 py-3 font-semibold text-right">Modul &amp; Nilai Kuis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2F3A55]/10 dark:divide-[#8DA5D1]/15">
              {filteredSummaries.map((row) => (
                <tr key={row.respondentId} className="hover:bg-[#F5F6F3]/60 dark:hover:bg-[#1E293D]/60">
                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                      {row.code}
                    </p>
                    <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">{row.label}</p>
                  </td>
                  <td className="px-4 py-3">
                    {row.latestBp ? (
                      <div>
                        <p className="font-semibold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                          {row.latestBp.systolic}/{row.latestBp.diastolic} mmHg
                          {row.latestBp.pulse ? ` · ${row.latestBp.pulse} bpm` : ''}
                        </p>
                        <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1]">
                          {row.latestBp.classification}
                        </p>
                      </div>
                    ) : (
                      <span className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">Belum ada catatan</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]">
                    <span>{row.totalBpLogs} catatan</span>
                    {row.alertCount > 0 && (
                      <p className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                        {row.alertCount} peringatan
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]">
                    <span className="inline-flex items-center gap-1 justify-end font-semibold">
                      <BellRing className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1]" />
                      {row.takenTodayCount}/{row.activeSchedulesCount} hari ini
                    </span>
                    <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1]">
                      {row.activeSchedulesCount > 0
                        ? `7h: ${row.adherence7dPct}% · 30h: ${row.adherence30dPct}%`
                        : 'Belum ada alarm'}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#6E6F73] dark:text-[#A6B2C7]">
                    <p className="font-medium text-[#2F3A55] dark:text-[#EBF0F7]">
                      {row.completedModulesCount} modul · {row.quizPassedCount} lulus
                    </p>
                    <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1]">
                      {row.avgQuizScorePct !== null ? `Rata² kuis ${row.avgQuizScorePct}%` : 'Belum ada skor kuis'}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
