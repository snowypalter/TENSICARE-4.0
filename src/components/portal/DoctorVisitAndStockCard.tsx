import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Package,
  Pill,
  Plus,
  Trash2,
} from 'lucide-react';
import type { AssignedMedication } from '../../types';

interface DoctorVisitItem {
  id: string;
  doctorOrClinic: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  notes: string;
  done: boolean;
}

interface MedicationStockItem {
  id: string;
  drugName: string;
  remainingTablets: number;
  dailyDose: number;
}

interface StoredCarePlan {
  visits: DoctorVisitItem[];
  stocks: MedicationStockItem[];
}

interface DoctorVisitAndStockCardProps {
  patientCode: string;
  assignedMedications: AssignedMedication[];
}

function addDaysToTodayIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysUntil(dateIso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateIso}T00:00:00`);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function formatIndoDate(dateIso: string): string {
  try {
    return new Date(`${dateIso}T00:00:00`).toLocaleDateString('id-ID', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateIso;
  }
}

function downloadVisitIcs(visit: DoctorVisitItem) {
  const datePart = visit.date.replace(/-/g, '');
  const timePart = (visit.time || '09:00').replace(/:/g, '') + '00';
  const start = `${datePart}T${timePart}`;
  const endHour = String(Math.min(23, Number((visit.time || '09:00').slice(0, 2)) + 1)).padStart(
    2,
    '0'
  );
  const endMin = (visit.time || '09:00').slice(3, 5) || '00';
  const end = `${datePart}T${endHour}${endMin}00`;
  const uid = `tensicare-visit-${visit.id}@tensicare.id`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TensiCare//Jadwal Kontrol Dokter//ID',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:Kontrol Hipertensi - ${visit.doctorOrClinic}`,
    `DESCRIPTION:${(visit.notes || 'Bawa catatan tensi harian dan sisa obat.').replace(/\n/g, '\\n')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kontrol-tensicare-${visit.date}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function loadInitialPlan(
  storageKey: string,
  assignedMedications: AssignedMedication[]
): StoredCarePlan {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredCarePlan;
      if (Array.isArray(parsed.visits) && Array.isArray(parsed.stocks)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage parse failure and create starter data
  }

  const activeMeds = assignedMedications.filter((m) => m.active);
  const starterStocks: MedicationStockItem[] =
    activeMeds.length > 0
      ? activeMeds.map((m, idx) => ({
          id: `stk-${m.id}`,
          drugName: `${m.drugName}${m.dose ? ` ${m.dose}` : ''}`,
          remainingTablets: idx === 0 ? 6 : 18,
          dailyDose: 1,
        }))
      : [
          {
            id: 'stk-default-1',
            drugName: 'Amlodipine 5 mg',
            remainingTablets: 6,
            dailyDose: 1,
          },
        ];

  return {
    visits: [
      {
        id: 'visit-starter-1',
        doctorOrClinic: 'Poli Penyakit Dalam / Puskesmas',
        date: addDaysToTodayIso(5),
        time: '09:00',
        notes: 'Bawa catatan tensi 7 hari terakhir dan bungkus obat yang diminum.',
        done: false,
      },
    ],
    stocks: starterStocks,
  };
}

export const DoctorVisitAndStockCard: React.FC<DoctorVisitAndStockCardProps> = ({
  patientCode,
  assignedMedications,
}) => {
  const storageKey = `tensicare_care_plan_${patientCode || 'guest'}`;
  const [tab, setTab] = useState<'visits' | 'stocks'>('visits');
  const [plan, setPlan] = useState<StoredCarePlan>(() =>
    loadInitialPlan(storageKey, assignedMedications)
  );

  // Add visit form
  const [showVisitForm, setShowVisitForm] = useState(false);
  const [visitPlace, setVisitPlace] = useState('');
  const [visitDate, setVisitDate] = useState(addDaysToTodayIso(14));
  const [visitTime, setVisitTime] = useState('09:00');
  const [visitNotes, setVisitNotes] = useState('');

  // Add stock form
  const [showStockForm, setShowStockForm] = useState(false);
  const [stockDrug, setStockDrug] = useState('');
  const [stockTablets, setStockTablets] = useState('30');
  const [stockDaily, setStockDaily] = useState('1');

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(plan));
    } catch {
      // Ignore quota failure
    }
  }, [plan, storageKey]);

  const lowStockCount = useMemo(
    () =>
      plan.stocks.filter((s) => {
        const daily = Math.max(0.5, s.dailyDose || 1);
        return Math.floor(s.remainingTablets / daily) <= 7;
      }).length,
    [plan.stocks]
  );

  const upcomingSoonVisit = useMemo(() => {
    const pending = plan.visits
      .filter((v) => !v.done)
      .sort((a, b) => a.date.localeCompare(b.date));
    return pending[0] || null;
  }, [plan.visits]);

  const handleAddVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitPlace.trim() || !visitDate) return;
    const item: DoctorVisitItem = {
      id: `v-${Date.now()}`,
      doctorOrClinic: visitPlace.trim(),
      date: visitDate,
      time: visitTime || '09:00',
      notes: visitNotes.trim(),
      done: false,
    };
    setPlan((prev) => ({ ...prev, visits: [item, ...prev.visits] }));
    setVisitPlace('');
    setVisitNotes('');
    setShowVisitForm(false);
  };

  const handleAddStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockDrug.trim()) return;
    const qty = Math.max(0, Number(stockTablets) || 0);
    const daily = Math.max(1, Number(stockDaily) || 1);
    const item: MedicationStockItem = {
      id: `s-${Date.now()}`,
      drugName: stockDrug.trim(),
      remainingTablets: qty,
      dailyDose: daily,
    };
    setPlan((prev) => ({ ...prev, stocks: [...prev.stocks, item] }));
    setStockDrug('');
    setStockTablets('30');
    setStockDaily('1');
    setShowStockForm(false);
  };

  const adjustStock = (id: string, delta: number) => {
    setPlan((prev) => ({
      ...prev,
      stocks: prev.stocks.map((s) =>
        s.id === id ? { ...s, remainingTablets: Math.max(0, s.remainingTablets + delta) } : s
      ),
    }));
  };

  return (
    <section className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 p-5 sm:p-6 space-y-4 shadow-[0_10px_28px_-18px_rgba(25,34,54,0.16)]">
      {/* Header + Segmented Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Kontrol Dokter &amp; Stok Obat Rumah
            </h3>
            <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
              Simpan jadwal kontrol berikutnya dan pantau sisa tablet agar terapi tidak terputus
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] p-1 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 shrink-0">
          <button
            type="button"
            onClick={() => setTab('visits')}
            className={`px-3.5 min-h-[36px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tab === 'visits'
                ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                : 'text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-white'
            }`}
          >
            Jadwal Kontrol ({plan.visits.filter((v) => !v.done).length})
          </button>
          <button
            type="button"
            onClick={() => setTab('stocks')}
            className={`px-3.5 min-h-[36px] rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              tab === 'stocks'
                ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                : 'text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-white'
            }`}
          >
            <span>Stok Obat</span>
            {lowStockCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[0.625rem] font-bold flex items-center justify-center tabular-nums">
                {lowStockCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Proactive Alert Strip */}
      {(lowStockCount > 0 || (upcomingSoonVisit && daysUntil(upcomingSoonVisit.date) <= 7)) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {upcomingSoonVisit && daysUntil(upcomingSoonVisit.date) <= 7 && (
            <div className="rounded-xl bg-[#DCE6F7]/50 dark:bg-[#1E293D] border border-[#5C6B8A]/25 dark:border-[#8DA5D1]/25 px-3.5 py-2.5 flex items-center gap-2.5 text-xs">
              <CalendarClock className="w-4 h-4 text-[#2F3A55] dark:text-[#8DA5D1] shrink-0" />
              <span className="text-[#2F3A55] dark:text-[#EBF0F7]">
                Kontrol terdekat:{' '}
                <strong>{upcomingSoonVisit.doctorOrClinic}</strong> (
                {daysUntil(upcomingSoonVisit.date) === 0
                  ? 'Hari ini'
                  : daysUntil(upcomingSoonVisit.date) < 0
                    ? `Lewat ${Math.abs(daysUntil(upcomingSoonVisit.date))} hari`
                    : `${daysUntil(upcomingSoonVisit.date)} hari lagi`}
                )
              </span>
            </div>
          )}
          {lowStockCount > 0 && (
            <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/50 px-3.5 py-2.5 flex items-center gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />
              <span className="text-amber-900 dark:text-amber-200">
                <strong>{lowStockCount} obat</strong> diperkirakan habis dalam 7 hari ke depan. Segera siapkan resep ulang.
              </span>
            </div>
          )}
        </div>
      )}

      {/* TAB 1: JADWAL KONTROL DOKTER */}
      {tab === 'visits' && (
        <div className="space-y-3">
          {plan.visits.length === 0 ? (
            <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] py-2">
              Belum ada jadwal kontrol dokter tersimpan.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {plan.visits
                .slice()
                .sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date))
                .map((visit) => {
                  const diff = daysUntil(visit.date);
                  const badge = visit.done
                    ? { text: 'Sudah Hadir', cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60' }
                    : diff < 0
                      ? { text: `Terlewat ${Math.abs(diff)} hr`, cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800/60' }
                      : diff === 0
                        ? { text: 'Hari Ini', cls: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/60' }
                        : { text: `${diff} hari lagi`, cls: 'bg-[#DCE6F7]/70 text-[#2F3A55] dark:bg-[#27354D] dark:text-[#DCE6F7] border-[#5C6B8A]/25' };

                  return (
                    <div
                      key={visit.id}
                      className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                        visit.done
                          ? 'bg-[#F5F6F3]/60 dark:bg-[#1E293D]/40 border-[#2F3A55]/8 opacity-75'
                          : 'bg-[#F5F6F3] dark:bg-[#1E293D] border-[#2F3A55]/12 dark:border-[#8DA5D1]/18'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                            {visit.doctorOrClinic}
                          </p>
                          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums mt-0.5">
                            {formatIndoDate(visit.date)} · Pukul {visit.time} WIB
                          </p>
                        </div>
                        <span className={`px-2 py-0.5 rounded-md border text-[0.65625rem] font-bold shrink-0 ${badge.cls}`}>
                          {badge.text}
                        </span>
                      </div>

                      {visit.notes && (
                        <p className="text-xs text-[#2F3A55]/80 dark:text-[#DCE6F7] leading-relaxed">
                          {visit.notes}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setPlan((prev) => ({
                              ...prev,
                              visits: prev.visits.map((v) =>
                                v.id === visit.id ? { ...v, done: !v.done } : v
                              ),
                            }))
                          }
                          className={`inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                            visit.done
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#DCE6F7]/50'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{visit.done ? 'Selesai' : 'Tandai Hadir'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadVisitIcs(visit)}
                          className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#DCE6F7]/50 cursor-pointer"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                          <span>Simpan Kalender</span>
                        </button>
                        <button
                          type="button"
                          aria-label="Hapus jadwal kontrol"
                          onClick={() =>
                            setPlan((prev) => ({
                              ...prev,
                              visits: prev.visits.filter((v) => v.id !== visit.id),
                            }))
                          }
                          className="ml-auto w-8 h-8 rounded-lg flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {!showVisitForm ? (
            <button
              type="button"
              onClick={() => setShowVisitForm(true)}
              className="inline-flex items-center gap-2 px-4 min-h-[40px] rounded-xl bg-[#DCE6F7]/65 hover:bg-[#2F3A55] text-[#2F3A55] hover:text-white dark:bg-[#1E293D] dark:hover:bg-[#8DA5D1] dark:text-[#DCE6F7] dark:hover:text-[#0E1420] text-xs font-bold cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Jadwal Kontrol Dokter</span>
            </button>
          ) : (
            <form
              onSubmit={handleAddVisit}
              className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/12 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  required
                  value={visitPlace}
                  onChange={(e) => setVisitPlace(e.target.value)}
                  placeholder="Nama dokter / klinik / puskesmas"
                  className="sm:col-span-6 min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
                <input
                  type="date"
                  required
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="sm:col-span-4 min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
                <input
                  type="time"
                  value={visitTime}
                  onChange={(e) => setVisitTime(e.target.value)}
                  className="sm:col-span-2 min-h-[40px] px-2.5 rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </div>
              <input
                type="text"
                value={visitNotes}
                onChange={(e) => setVisitNotes(e.target.value)}
                placeholder="Catatan (opsional): mis. cek lab kreatinin & tebus resep"
                className="w-full min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 min-h-[38px] rounded-lg bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] text-xs font-bold cursor-pointer"
                >
                  Simpan Jadwal
                </button>
                <button
                  type="button"
                  onClick={() => setShowVisitForm(false)}
                  className="px-3 min-h-[38px] rounded-lg text-xs font-semibold text-[#6E6F73] hover:text-[#2F3A55] cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 2: STOK OBAT RUMAH */}
      {tab === 'stocks' && (
        <div className="space-y-3">
          {plan.stocks.length === 0 ? (
            <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] py-2">
              Belum ada stok obat dicatat.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {plan.stocks.map((stk) => {
                const daily = Math.max(0.5, stk.dailyDose || 1);
                const daysLeft = Math.floor(stk.remainingTablets / daily);
                const pct = Math.max(0, Math.min(100, Math.round((daysLeft / 30) * 100)));
                const status =
                  daysLeft <= 6
                    ? { label: 'Segera Tebus', bar: 'bg-rose-500', badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300' }
                    : daysLeft <= 14
                      ? { label: 'Perlu Disiapkan', bar: 'bg-amber-500', badge: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300' }
                      : { label: 'Stok Aman', bar: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' };

                return (
                  <div
                    key={stk.id}
                    className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Pill className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" />
                        <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] truncate">
                          {stk.drugName}
                        </p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-md text-[0.65625rem] font-bold shrink-0 ${status.badge}`}>
                        {status.label}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="text-[#2F3A55] dark:text-[#EBF0F7] font-bold tabular-nums">
                        {stk.remainingTablets} tablet tersisa
                      </span>
                      <span className="text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums">
                        ≈ {daysLeft} hari ({stk.dailyDose}/hr)
                      </span>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-white dark:bg-[#161E2E] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${status.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => adjustStock(stk.id, -stk.dailyDose)}
                        className="px-2.5 min-h-[32px] rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#DCE6F7]/50 cursor-pointer tabular-nums"
                      >
                        −{stk.dailyDose} Diminum
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustStock(stk.id, 30)}
                        className="px-2.5 min-h-[32px] rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#DCE6F7]/50 cursor-pointer tabular-nums"
                      >
                        +30 Restok
                      </button>
                      <button
                        type="button"
                        aria-label="Hapus catatan stok obat"
                        onClick={() =>
                          setPlan((prev) => ({
                            ...prev,
                            stocks: prev.stocks.filter((s) => s.id !== stk.id),
                          }))
                        }
                        className="ml-auto w-8 h-8 rounded-lg flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!showStockForm ? (
            <button
              type="button"
              onClick={() => setShowStockForm(true)}
              className="inline-flex items-center gap-2 px-4 min-h-[40px] rounded-xl bg-[#DCE6F7]/65 hover:bg-[#2F3A55] text-[#2F3A55] hover:text-white dark:bg-[#1E293D] dark:hover:bg-[#8DA5D1] dark:text-[#DCE6F7] dark:hover:text-[#0E1420] text-xs font-bold cursor-pointer transition-colors"
            >
              <Package className="w-4 h-4" />
              <span>Tambah Obat ke Daftar Stok</span>
            </button>
          ) : (
            <form
              onSubmit={handleAddStock}
              className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/12 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  required
                  value={stockDrug}
                  onChange={(e) => setStockDrug(e.target.value)}
                  placeholder="Nama obat & dosis (mis. Candesartan 8 mg)"
                  className="sm:col-span-6 min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={stockTablets}
                  onChange={(e) => setStockTablets(e.target.value)}
                  placeholder="Sisa tablet"
                  className="sm:col-span-3 min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={stockDaily}
                  onChange={(e) => setStockDaily(e.target.value)}
                  placeholder="Dosis/hari"
                  className="sm:col-span-3 min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 min-h-[38px] rounded-lg bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] text-xs font-bold cursor-pointer"
                >
                  Simpan Stok
                </button>
                <button
                  type="button"
                  onClick={() => setShowStockForm(false)}
                  className="px-3 min-h-[38px] rounded-lg text-xs font-semibold text-[#6E6F73] hover:text-[#2F3A55] cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </section>
  );
};
