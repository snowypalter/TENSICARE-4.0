import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlarmClock,
  AlertTriangle,
  Bell,
  BellOff,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Eye,
  FileText,
  HeartPulse,
  HelpCircle,
  Info,
  MessageCircle,
  Moon,
  Pill,
  Plus,
  RotateCcw,
  Siren,
  Square,
  Sun,
  Sunrise,
  Trash2,
  TrendingDown,
  Users,
  Volume2,
} from 'lucide-react';
import type { AlarmSoundId, BloodPressureLog, MedicationSchedule } from '../types';
import {
  ALARM_SOUND_OPTIONS,
  getAlarmSoundLabel,
  getSavedAlarmSound,
  playMedicationChime,
  requestAlarmNotificationPermission,
  savePreferredAlarmSound,
  triggerBrowserMedicationNotification,
  unlockAlarmAudio,
} from '../utils/alarmAudio';
import { exportSchedulesToCalendarIcs } from '../utils/alarmCalendarExport';
import { ArterialPulseAccent } from '../components/VascularMotionArt';
import {
  findMissedDoseGuideForDrug,
  type DrugGroupMissedDoseGuide,
} from '../data/missedDoseGuidance';
import {
  DoctorVisitSummaryModal,
  MissedDoseModal,
} from '../components/TrackerSupportModals';
import {
  BpMeasureStepsStrip,
  BpZoneMeter,
  MealRuleCue,
} from '../components/PatientVisualGuides';
import {
  isSpeechSupported,
  stopSpeech,
  subscribeSpeechStatus,
  toggleIndonesianSpeech,
} from '../utils/speechReader';
import {
  buildShareWhatsappUrl,
  buildTrackerWhatsappSummary,
  copyTextToClipboard,
  groupSchedulesByPeriod,
  type SchedulePeriodSlot,
} from '../utils/whatsappHelper';

import {
  classifyBloodPressureClient,
  computeLocalAdherencePct,
  getJakartaDateClient,
  readGuestBpLogs,
  readGuestSchedules,
  writeGuestBpLogs,
  writeGuestSchedules,
} from '../utils/guestTrackerStorage';

interface MedicationTrackerPageProps {
  token: string | null;
  respondentCode?: string;
  initialMedicationHint?: string | null;
  onClearMedicationHint?: () => void;
  onSchedulesSynced?: (schedules: MedicationSchedule[], todayDate: string) => void;
  externalSyncTick?: number;
  onOpenLogin?: () => void;
  elderlyMode?: boolean;
  onToggleElderlyMode?: (next: boolean) => void;
}

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

const MEAL_RULE_OPTIONS = [
  'Jam konsisten setiap hari',
  'Pagi sesudah sarapan',
  'Perut kosong (1 jam sebelum / 2 jam sesudah makan)',
  'Pagi jam konsisten (jangan hentikan mendadak)',
  'Malam sebelum tidur (sesuai anjuran dokter)',
];

const QUICK_MED_PRESETS = [
  {
    drugName: 'Amlodipine',
    doseLabel: '5 mg (1 tablet)',
    timeOfDay: '07:00',
    mealRule: 'Jam konsisten setiap hari',
  },
  {
    drugName: 'Captopril',
    doseLabel: '25 mg (1 tablet)',
    timeOfDay: '06:30',
    mealRule: 'Perut kosong (1 jam sebelum / 2 jam sesudah makan)',
  },
  {
    drugName: 'Hydrochlorothiazide (HCT)',
    doseLabel: '25 mg (1 tablet)',
    timeOfDay: '08:00',
    mealRule: 'Pagi sesudah sarapan',
  },
  {
    drugName: 'Bisoprolol',
    doseLabel: '5 mg (1 tablet)',
    timeOfDay: '07:30',
    mealRule: 'Pagi jam konsisten (jangan hentikan mendadak)',
  },
];

function getJakartaTodayDate(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function normalizeTimeValue(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return '07:00';
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function buildTrackerHeaders(
  token: string | null,
  withJson = false,
  withCsrf = false
): Record<string, string> {
  const headers: Record<string, string> = {};
  if (withJson) headers['Content-Type'] = 'application/json';
  if (withCsrf) headers['X-Requested-With'] = 'TENSI-CARE';
  if (token && token !== 'cookie-session') {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export const MedicationTrackerPage: React.FC<MedicationTrackerPageProps> = ({
  token,
  respondentCode,
  initialMedicationHint,
  onClearMedicationHint,
  onSchedulesSynced,
  externalSyncTick = 0,
  onOpenLogin,
  elderlyMode = false,
  onToggleElderlyMode,
}) => {
  const isGuest = !token;
  const [bpLogs, setBpLogs] = useState<BloodPressureLog[]>([]);
  const [schedules, setSchedules] = useState<MedicationSchedule[]>([]);
  const [todayDate, setTodayDate] = useState<string>(getJakartaTodayDate);
  const [adherenceSummary, setAdherenceSummary] = useState<{
    adherence7dPct: number;
    adherence30dPct: number;
  }>({ adherence7dPct: 0, adherence30dPct: 0 });
  const [cachedRestoreSchedules, setCachedRestoreSchedules] = useState<MedicationSchedule[]>([]);
  const [restoringSchedules, setRestoringSchedules] = useState(false);
  const [missedDoseModalOpen, setMissedDoseModalOpen] = useState(false);
  const [missedDoseGroupId, setMissedDoseGroupId] =
    useState<DrugGroupMissedDoseGuide['id']>('ccb');
  const [missedDoseDrugName, setMissedDoseDrugName] = useState<string | null>(null);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null);
  const [bpError, setBpError] = useState<string | null>(null);
  const [busyScheduleIds, setBusyScheduleIds] = useState<Record<string, boolean>>({});
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const speechSupported = isSpeechSupported();

  // Local-only Family Caregiver Contact (never sent to server to preserve anonymity)
  const caregiverStorageKey = useMemo(
    () => `tensicare_family_caregiver_${respondentCode || 'active'}`,
    [respondentCode]
  );
  const [caregiverName, setCaregiverName] = useState('');
  const [caregiverPhone, setCaregiverPhone] = useState('');
  const [copiedWhatsapp, setCopiedWhatsapp] = useState(false);
  const [showAdvancedAlarmForm, setShowAdvancedAlarmForm] = useState(false);
  const [showAllSoundCards, setShowAllSoundCards] = useState(false);
  const [showFamilyInputs, setShowFamilyInputs] = useState(false);
  const [activeTab, setActiveTab] = useState<'today' | 'alarms' | 'bp'>('today');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(caregiverStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        setCaregiverName(typeof parsed?.name === 'string' ? parsed.name : '');
        setCaregiverPhone(typeof parsed?.phone === 'string' ? parsed.phone : '');
      }
    } catch {
      // Ignore caregiver storage error
    }
  }, [caregiverStorageKey]);

  const saveCaregiverLocal = (nextName: string, nextPhone: string) => {
    setCaregiverName(nextName);
    setCaregiverPhone(nextPhone);
    try {
      localStorage.setItem(
        caregiverStorageKey,
        JSON.stringify({ name: nextName, phone: nextPhone })
      );
    } catch {
      // Ignore caregiver storage write error
    }
  };

  useEffect(() => {
    const unsub = subscribeSpeechStatus(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeech();
    };
  }, []);

  const scheduleCacheKey = useMemo(
    () => `tensicare_schedules_cache_${respondentCode || 'active'}`,
    [respondentCode]
  );

  const writeSchedulesCache = useCallback(
    (items: MedicationSchedule[]) => {
      try {
        if (items.length === 0) {
          localStorage.removeItem(scheduleCacheKey);
        } else {
          localStorage.setItem(scheduleCacheKey, JSON.stringify(items));
        }
      } catch {
        // Ignore storage write error
      }
    },
    [scheduleCacheKey]
  );

  const hasLoadedOnceRef = useRef(false);
  const onSchedulesSyncedRef = useRef(onSchedulesSynced);
  onSchedulesSyncedRef.current = onSchedulesSynced;
  const onClearMedicationHintRef = useRef(onClearMedicationHint);
  onClearMedicationHintRef.current = onClearMedicationHint;
  const drugInputRef = useRef<HTMLInputElement | null>(null);

  // Notification permission status
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  // Schedule creation state
  const [drugName, setDrugName] = useState(initialMedicationHint || '');
  const [doseLabel, setDoseLabel] = useState('1 tablet sesuai resep');
  const [timeOfDay, setTimeOfDay] = useState('07:00');
  const [mealRule, setMealRule] = useState(MEAL_RULE_OPTIONS[0]);
  const [selectedSoundId, setSelectedSoundId] = useState<AlarmSoundId>(getSavedAlarmSound);
  const [savingSchedule, setSavingSchedule] = useState(false);

  // BP Log creation state
  const [systolic, setSystolic] = useState('130');
  const [diastolic, setDiastolic] = useState('84');
  const [pulse, setPulse] = useState('76');
  const [period, setPeriod] = useState<'Pagi' | 'Siang' | 'Malam'>('Pagi');
  const [notes, setNotes] = useState('');
  const [savingBp, setSavingBp] = useState(false);

  useEffect(() => {
    if (initialMedicationHint) {
      setDrugName(initialMedicationHint);
      setActiveTab('alarms');
      onClearMedicationHintRef.current?.();
    }
  }, [initialMedicationHint]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const loadTracker = useCallback(async () => {
    if (!hasLoadedOnceRef.current) {
      setLoading(true);
    }
    setError(null);

    if (!token) {
      const nextToday = getJakartaDateClient();
      const nextLogs = readGuestBpLogs();
      const nextSchedules = [...readGuestSchedules()].sort((a, b) =>
        a.timeOfDay.localeCompare(b.timeOfDay)
      );
      hasLoadedOnceRef.current = true;
      setBpLogs(nextLogs);
      setSchedules(nextSchedules);
      setTodayDate(nextToday);
      setAdherenceSummary({
        adherence7dPct: computeLocalAdherencePct(nextSchedules, nextToday, 7),
        adherence30dPct: computeLocalAdherencePct(nextSchedules, nextToday, 30),
      });
      setCachedRestoreSchedules([]);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/tracker', {
        credentials: 'include',
        headers: buildTrackerHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat data pantau kesehatan.');
      const nextLogs: BloodPressureLog[] = Array.isArray(data.bpLogs) ? data.bpLogs : [];
      const nextSchedules: MedicationSchedule[] = Array.isArray(data.schedules) ? data.schedules : [];
      const nextToday = data.todayDate || getJakartaTodayDate();
      hasLoadedOnceRef.current = true;
      setBpLogs(nextLogs);
      setSchedules(nextSchedules);
      setTodayDate(nextToday);
      if (data.adherenceSummary) {
        setAdherenceSummary({
          adherence7dPct: Number(data.adherenceSummary.adherence7dPct || 0),
          adherence30dPct: Number(data.adherenceSummary.adherence30dPct || 0),
        });
      }

      if (nextSchedules.length > 0) {
        writeSchedulesCache(nextSchedules);
        setCachedRestoreSchedules([]);
      } else {
        try {
          const rawCache = localStorage.getItem(scheduleCacheKey);
          if (rawCache) {
            const parsed = JSON.parse(rawCache);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setCachedRestoreSchedules(parsed);
            }
          }
        } catch {
          // Ignore malformed cache
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data pemantauan.');
    } finally {
      setLoading(false);
    }
  }, [token, scheduleCacheKey, writeSchedulesCache]);

  useEffect(() => {
    loadTracker();
  }, [loadTracker]);

  // Reload tracker data immediately when external alarm banner updates status (e.g. "Sudah Diminum")
  useEffect(() => {
    if (externalSyncTick > 0) {
      loadTracker();
    }
  }, [externalSyncTick, loadTracker]);

  // Synchronize updated schedules & todayDate to App-level alarm scheduler outside render
  useEffect(() => {
    if (!hasLoadedOnceRef.current) return;
    onSchedulesSyncedRef.current?.(schedules, todayDate);
  }, [schedules, todayDate]);

  // Keep Notification.permission fresh when user returns to tab
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const syncPerm = () => setNotifPermission(Notification.permission);
    window.addEventListener('focus', syncPerm);
    document.addEventListener('visibilitychange', syncPerm);
    return () => {
      window.removeEventListener('focus', syncPerm);
      document.removeEventListener('visibilitychange', syncPerm);
    };
  }, []);

  const handleSelectDefaultSound = (soundId: AlarmSoundId, preview = false) => {
    setSelectedSoundId(soundId);
    savePreferredAlarmSound(soundId);
    if (preview) {
      unlockAlarmAudio();
      playMedicationChime(soundId);
    }
  };

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    unlockAlarmAudio();
    const cleanedName = drugName.trim();
    if (cleanedName.length < 2) {
      setScheduleError('Isi Nama Obat minimal 2 huruf terlebih dahulu (mis. Amlodipine) atau pilih contoh di atas.');
      drugInputRef.current?.focus();
      return;
    }

    const normalizedTime = normalizeTimeValue(timeOfDay);
    setTimeOfDay(normalizedTime);
    setSavingSchedule(true);
    setScheduleError(null);
    setScheduleNotice(null);
    setError(null);

    const syncLocalSchedulesState = (next: MedicationSchedule[], activeToday: string) => {
      const sorted = [...next].sort((a, b) => a.timeOfDay.localeCompare(b.timeOfDay));
      writeGuestSchedules(sorted);
      setSchedules(sorted);
      setAdherenceSummary({
        adherence7dPct: computeLocalAdherencePct(sorted, activeToday, 7),
        adherence30dPct: computeLocalAdherencePct(sorted, activeToday, 30),
      });
    };

    if (!token) {
      const created: MedicationSchedule = {
        id: `guest-sched-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        respondentId: null,
        respondentCode: respondentCode || 'Tamu',
        drugName: cleanedName,
        doseLabel: doseLabel.trim() || '1 tablet sesuai resep',
        timeOfDay: normalizedTime,
        mealRule,
        soundId: selectedSoundId,
        enabled: true,
        lastTakenDate: null,
        takenHistoryDates: [],
        createdAt: new Date().toISOString(),
      };
      hasLoadedOnceRef.current = true;
      const activeToday = getJakartaDateClient();
      setTodayDate(activeToday);
      syncLocalSchedulesState([...schedules, created], activeToday);
      setDrugName('');
      const soundLabel = getAlarmSoundLabel(created.soundId || selectedSoundId);
      setScheduleNotice(
        `Jadwal ${created.drugName} pukul ${created.timeOfDay} (${soundLabel}) berhasil ditambahkan.`
      );
      showToast(`Alarm minum ${created.drugName} pukul ${created.timeOfDay} aktif.`);
      setSavingSchedule(false);
      return;
    }

    try {
      const res = await fetch('/api/tracker/schedules', {
        method: 'POST',
        credentials: 'include',
        headers: buildTrackerHeaders(token, true, true),
        body: JSON.stringify({
          drugName: cleanedName,
          doseLabel: doseLabel.trim() || '1 tablet sesuai resep',
          timeOfDay: normalizedTime,
          mealRule,
          soundId: selectedSoundId,
          enabled: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan jadwal alarm.');

      const created: MedicationSchedule = data.schedule;
      hasLoadedOnceRef.current = true;
      setSchedules((prev) => {
        const next = [...prev.filter((s) => s.id !== created.id), created].sort((a, b) =>
          a.timeOfDay.localeCompare(b.timeOfDay)
        );
        writeSchedulesCache(next);
        return next;
      });
      setCachedRestoreSchedules([]);
      setDrugName('');
      const soundLabel = getAlarmSoundLabel(created.soundId || selectedSoundId);
      setScheduleNotice(
        `Jadwal ${created.drugName} pukul ${created.timeOfDay} (${soundLabel}) berhasil ditambahkan.`
      );
      showToast(`Alarm minum ${created.drugName} pukul ${created.timeOfDay} aktif.`);
    } catch (err: unknown) {
      setScheduleError(err instanceof Error ? err.message : 'Gagal menambah jadwal alarm obat.');
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleApplyPreset = (preset: (typeof QUICK_MED_PRESETS)[number]) => {
    unlockAlarmAudio();
    setDrugName(preset.drugName);
    setDoseLabel(preset.doseLabel);
    setTimeOfDay(preset.timeOfDay);
    setMealRule(preset.mealRule);
    setScheduleError(null);
    setScheduleNotice(`Resep "${preset.drugName}" diisi ke formulir. Tekan "Tambah Alarm Obat" untuk menyimpan.`);
  };

  const setScheduleBusy = (id: string, busy: boolean) => {
    setBusyScheduleIds((prev) => ({ ...prev, [id]: busy }));
  };

  const handleToggleSchedule = async (sched: MedicationSchedule) => {
    if (busyScheduleIds[sched.id]) return;
    unlockAlarmAudio();
    setScheduleError(null);

    if (!token) {
      const activeToday = getJakartaDateClient();
      const nextEnabled = !sched.enabled;
      const next = schedules.map((s) => (s.id === sched.id ? { ...s, enabled: nextEnabled } : s));
      writeGuestSchedules(next);
      setSchedules(next);
      setAdherenceSummary({
        adherence7dPct: computeLocalAdherencePct(next, activeToday, 7),
        adherence30dPct: computeLocalAdherencePct(next, activeToday, 30),
      });
      showToast(
        nextEnabled
          ? `Alarm ${sched.drugName} diaktifkan kembali.`
          : `Alarm ${sched.drugName} dijeda sementara.`
      );
      return;
    }

    setScheduleBusy(sched.id, true);
    try {
      const res = await fetch(`/api/tracker/schedules/${sched.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: buildTrackerHeaders(token, true, true),
        body: JSON.stringify({ enabled: !sched.enabled }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah status alarm.');
      if (typeof data.todayDate === 'string' && data.todayDate) {
        setTodayDate(data.todayDate);
      }
      setSchedules((prev) => {
        const next = prev.map((s) => (s.id === sched.id ? data.schedule : s));
        writeSchedulesCache(next);
        return next;
      });
      showToast(
        data.schedule.enabled
          ? `Alarm ${sched.drugName} diaktifkan kembali.`
          : `Alarm ${sched.drugName} dijeda sementara.`
      );
    } catch (err: unknown) {
      setScheduleError(err instanceof Error ? err.message : 'Gagal mengubah status alarm.');
    } finally {
      setScheduleBusy(sched.id, false);
    }
  };

  const handleChangeScheduleSound = async (sched: MedicationSchedule, soundId: AlarmSoundId) => {
    if (busyScheduleIds[sched.id]) return;
    unlockAlarmAudio();
    playMedicationChime(soundId);
    savePreferredAlarmSound(soundId);
    setScheduleError(null);

    if (!token) {
      const next = schedules.map((s) => (s.id === sched.id ? { ...s, soundId } : s));
      writeGuestSchedules(next);
      setSchedules(next);
      showToast(`Suara alarm ${sched.drugName} diubah ke "${getAlarmSoundLabel(soundId)}".`);
      return;
    }

    setScheduleBusy(sched.id, true);
    try {
      const res = await fetch(`/api/tracker/schedules/${sched.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: buildTrackerHeaders(token, true, true),
        body: JSON.stringify({ soundId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengganti suara alarm.');
      if (typeof data.todayDate === 'string' && data.todayDate) {
        setTodayDate(data.todayDate);
      }
      setSchedules((prev) => {
        const next = prev.map((s) => (s.id === sched.id ? data.schedule : s));
        writeSchedulesCache(next);
        return next;
      });
      showToast(`Suara alarm ${sched.drugName} diubah ke "${getAlarmSoundLabel(soundId)}".`);
    } catch (err: unknown) {
      setScheduleError(err instanceof Error ? err.message : 'Gagal mengganti suara alarm.');
    } finally {
      setScheduleBusy(sched.id, false);
    }
  };

  const handleMarkTakenToday = async (sched: MedicationSchedule) => {
    if (busyScheduleIds[sched.id]) return;
    unlockAlarmAudio();
    const alreadyTaken = sched.lastTakenDate === todayDate;
    setScheduleError(null);

    if (!token) {
      const activeToday = getJakartaDateClient();
      setTodayDate(activeToday);
      const next = schedules.map((s) => {
        if (s.id !== sched.id) return s;
        const hist = new Set(Array.isArray(s.takenHistoryDates) ? s.takenHistoryDates : []);
        if (!alreadyTaken) {
          hist.add(activeToday);
          return { ...s, lastTakenDate: activeToday, takenHistoryDates: Array.from(hist) };
        }
        hist.delete(activeToday);
        return { ...s, lastTakenDate: null, takenHistoryDates: Array.from(hist) };
      });
      writeGuestSchedules(next);
      setSchedules(next);
      setAdherenceSummary({
        adherence7dPct: computeLocalAdherencePct(next, activeToday, 7),
        adherence30dPct: computeLocalAdherencePct(next, activeToday, 30),
      });
      showToast(
        !alreadyTaken
          ? `Hebat! ${sched.drugName} ditandai sudah diminum hari ini.`
          : `Status minum ${sched.drugName} hari ini dibatalkan.`
      );
      return;
    }

    setScheduleBusy(sched.id, true);
    try {
      const res = await fetch(`/api/tracker/schedules/${sched.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: buildTrackerHeaders(token, true, true),
        body: JSON.stringify({ markTakenToday: !alreadyTaken }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui status minum obat.');
      const nextToday = data.todayDate || todayDate;
      setTodayDate(nextToday);
      setSchedules((prev) => {
        const next = prev.map((s) => (s.id === sched.id ? data.schedule : s));
        writeSchedulesCache(next);
        return next;
      });
      showToast(
        !alreadyTaken
          ? `Hebat! ${sched.drugName} ditandai sudah diminum hari ini.`
          : `Status minum ${sched.drugName} hari ini dibatalkan.`
      );
    } catch (err: unknown) {
      setScheduleError(err instanceof Error ? err.message : 'Gagal memperbarui checklist minum obat.');
    } finally {
      setScheduleBusy(sched.id, false);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    if (busyScheduleIds[id]) return;
    setScheduleError(null);

    if (!token) {
      const activeToday = getJakartaDateClient();
      const next = schedules.filter((s) => s.id !== id);
      writeGuestSchedules(next);
      setSchedules(next);
      setAdherenceSummary({
        adherence7dPct: computeLocalAdherencePct(next, activeToday, 7),
        adherence30dPct: computeLocalAdherencePct(next, activeToday, 30),
      });
      showToast('Jadwal alarm obat berhasil dihapus.');
      return;
    }

    setScheduleBusy(id, true);
    try {
      const res = await fetch(`/api/tracker/schedules/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: buildTrackerHeaders(token, false, true),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Gagal menghapus jadwal.');
      }
      setSchedules((prev) => {
        const next = prev.filter((s) => s.id !== id);
        writeSchedulesCache(next);
        return next;
      });
      showToast('Jadwal alarm obat berhasil dihapus.');
    } catch (err: unknown) {
      setScheduleError(err instanceof Error ? err.message : 'Gagal menghapus jadwal obat.');
    } finally {
      setScheduleBusy(id, false);
    }
  };

  const handleRestoreCachedSchedules = async () => {
    if (!token || cachedRestoreSchedules.length === 0 || restoringSchedules) return;
    setRestoringSchedules(true);
    setScheduleError(null);
    try {
      const res = await fetch('/api/tracker/schedules/restore', {
        method: 'POST',
        credentials: 'include',
        headers: buildTrackerHeaders(token, true, true),
        body: JSON.stringify({
          schedules: cachedRestoreSchedules.map((s) => ({
            drugName: s.drugName,
            doseLabel: s.doseLabel,
            timeOfDay: s.timeOfDay,
            mealRule: s.mealRule,
            soundId: s.soundId,
            enabled: s.enabled,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memulihkan jadwal tersimpan.');
      setCachedRestoreSchedules([]);
      await loadTracker();
      showToast(`${data.restoredCount || cachedRestoreSchedules.length} jadwal alarm berhasil dipulihkan.`);
    } catch (err: unknown) {
      setScheduleError(err instanceof Error ? err.message : 'Gagal memulihkan jadwal.');
    } finally {
      setRestoringSchedules(false);
    }
  };

  const handleOpenMissedDoseGuide = (drugContext?: string) => {
    if (drugContext) {
      const match = findMissedDoseGuideForDrug(drugContext);
      setMissedDoseGroupId(match.id);
      setMissedDoseDrugName(drugContext);
    } else {
      setMissedDoseDrugName(null);
    }
    setMissedDoseModalOpen(true);
  };

  const handleAddBpLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBp(true);
    setBpError(null);
    setError(null);
    const sysNum = Number(systolic);
    const diaNum = Number(diastolic);
    const pulseNum = pulse.trim() === '' ? null : Number(pulse);

    if (!Number.isFinite(sysNum) || !Number.isFinite(diaNum) || diaNum >= sysNum) {
      setBpError('Angka sistolik (atas) harus lebih tinggi dari diastolik (bawah).');
      setSavingBp(false);
      return;
    }

    if (!token) {
      const { classification, isAlert } = classifyBloodPressureClient(sysNum, diaNum, pulseNum);
      const createdLog: BloodPressureLog = {
        id: `guest-bp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        respondentId: null,
        respondentCode: respondentCode || 'Tamu',
        systolic: sysNum,
        diastolic: diaNum,
        pulse: pulseNum,
        period,
        notes: notes.trim(),
        classification,
        isAlert,
        createdAt: new Date().toISOString(),
      };
      setBpLogs((prev) => {
        const next = [createdLog, ...prev];
        writeGuestBpLogs(next);
        return next;
      });
      setNotes('');
      showToast(`Tensi ${sysNum}/${diaNum} mmHg tersimpan (${createdLog.classification}).`);
      setSavingBp(false);
      return;
    }

    try {
      const res = await fetch('/api/tracker/bp', {
        method: 'POST',
        credentials: 'include',
        headers: buildTrackerHeaders(token, true, true),
        body: JSON.stringify({
          systolic: sysNum,
          diastolic: diaNum,
          pulse: pulseNum,
          period,
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mencatat tekanan darah.');
      const createdLog: BloodPressureLog = data.log;
      setBpLogs((prev) => [createdLog, ...prev.filter((l) => l.id !== createdLog.id)]);
      setNotes('');
      showToast(`Tensi ${sysNum}/${diaNum} mmHg tersimpan (${createdLog.classification}).`);
    } catch (err: unknown) {
      setBpError(err instanceof Error ? err.message : 'Gagal menyimpan catatan tensi.');
    } finally {
      setSavingBp(false);
    }
  };

  const handleDeleteBpLog = async (id: string) => {
    setBpError(null);
    if (!token) {
      setBpLogs((prev) => {
        const next = prev.filter((l) => l.id !== id);
        writeGuestBpLogs(next);
        return next;
      });
      return;
    }
    try {
      const res = await fetch(`/api/tracker/bp/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: buildTrackerHeaders(token, false, true),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Gagal menghapus catatan tensi.');
      }
      setBpLogs((prev) => prev.filter((l) => l.id !== id));
    } catch (err: unknown) {
      setBpError(err instanceof Error ? err.message : 'Gagal menghapus catatan tensi.');
    }
  };

  const handleTestAlarm = () => {
    unlockAlarmAudio();
    const ok = playMedicationChime(selectedSoundId);
    const soundLabel = getAlarmSoundLabel(selectedSoundId);
    let notifNote = '';
    if (notifPermission === 'granted') {
      const notifStatus = triggerBrowserMedicationNotification(
        'Tes Pengingat Obat — TensiCare',
        `Suara "${soundLabel}" aktif. Pengingat jadwal minum obat siap berbunyi.`,
        `tensicare-test-${Date.now()}`
      );
      if (notifStatus === 'shown') {
        notifNote = ' & notifikasi browser tampil';
      }
    }
    showToast(
      ok
        ? `Bunyi "${soundLabel}" berhasil diputar${notifNote}.`
        : 'Browser membatasi audio otomatis—pastikan volume perangkat aktif.'
    );
  };

  const handleRequestNotifications = async () => {
    unlockAlarmAudio();
    const perm = await requestAlarmNotificationPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      triggerBrowserMedicationNotification(
        'Notifikasi Alarm Obat Aktif — TensiCare',
        'Pengingat minum obat akan muncul otomatis saat jam jadwal tiba.',
        'tensicare-notif-enabled'
      );
      showToast('Notifikasi browser aktif! Anda siap menerima pengingat jam obat.');
    } else if (perm === 'denied') {
      showToast('Izin notifikasi ditolak browser. Buka ikon gembok di bilah alamat untuk mengaktifkannya.');
    } else {
      showToast('Alarm suara & banner di dalam halaman tetap aktif selama tab dibuka.');
    }
  };

  const handleExportCalendar = (targetSchedules: MedicationSchedule[], label?: string) => {
    const ok = exportSchedulesToCalendarIcs(targetSchedules, label);
    if (ok) {
      showToast('File kalender (.ics) diunduh. Buka file untuk menyimpannya sebagai alarm harian HP.');
    } else {
      showToast('Tambahkan minimal satu jadwal obat terlebih dahulu.');
    }
  };

  // Summary KPIs & Pagi/Siang/Malam Grouping
  const takenCountToday = schedules.filter((s) => s.lastTakenDate === todayDate).length;
  const activeAlarmCount = schedules.filter((s) => s.enabled).length;
  const latestBp = bpLogs[0] || null;
  const groupedSchedules = useMemo(() => groupSchedulesByPeriod(schedules), [schedules]);

  const trackerWhatsappSummary = useMemo(
    () =>
      buildTrackerWhatsappSummary({
        respondentCode: respondentCode || 'Pasien',
        caregiverName,
        todayDate,
        adherence7dPct: adherenceSummary.adherence7dPct,
        schedules,
        bpLogs,
      }),
    [respondentCode, caregiverName, todayDate, adherenceSummary.adherence7dPct, schedules, bpLogs]
  );

  const trackerSpeechSummary = useMemo(() => {
    const bpText = latestBp
      ? `Tekanan darah terakhir ${latestBp.systolic} per ${latestBp.diastolic} milimeter air raksa, kategori ${latestBp.classification}.`
      : 'Belum ada catatan tekanan darah hari ini.';
    const slotText = (label: string, items: MedicationSchedule[]) => {
      if (items.length === 0) return `Jadwal ${label}: kosong.`;
      return `Jadwal ${label}: ${items
        .map(
          (s) =>
            `${s.drugName} pukul ${s.timeOfDay}, ${
              s.lastTakenDate === todayDate ? 'sudah diminum' : 'belum diminum'
            }`
        )
        .join(', ')}.`;
    };
    return [
      `Ringkasan hari ini: ${takenCountToday} dari ${schedules.length} jadwal obat sudah diminum.`,
      bpText,
      slotText('Pagi', groupedSchedules.pagi),
      slotText('Siang', groupedSchedules.siang),
      slotText('Malam', groupedSchedules.malam),
    ].join(' ');
  }, [latestBp, takenCountToday, schedules.length, groupedSchedules, todayDate]);

  const handleCopyWhatsappSummary = async () => {
    const ok = await copyTextToClipboard(trackerWhatsappSummary);
    if (ok) {
      setCopiedWhatsapp(true);
      showToast('Ringkasan harian disalin. Siap ditempel ke WhatsApp keluarga atau dokter.');
      setTimeout(() => setCopiedWhatsapp(false), 2600);
    } else {
      showToast('Gagal menyalin otomatis. Gunakan tombol Kirim WhatsApp atau Ringkasan Kontrol.');
    }
  };

  const handleQuickAddForSlot = (slot: SchedulePeriodSlot) => {
    const defaultTime = slot === 'pagi' ? '07:00' : slot === 'siang' ? '13:00' : '20:00';
    setTimeOfDay(defaultTime);
    setScheduleError(null);
    setScheduleNotice(`Jam alarm diset ke ${defaultTime} (${slot.toUpperCase()}). Ketik nama obat lalu tekan Tambah Alarm.`);
    setActiveTab('alarms');
    window.setTimeout(() => {
      drugInputRef.current?.focus();
      drugInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  // Mini SVG sparkline for up to 10 most recent BP logs (chronological left-to-right)
  const chartLogs = useMemo(() => [...bpLogs].slice(0, 10).reverse(), [bpLogs]);
  const chartPoints = useMemo(() => {
    if (chartLogs.length === 0) return { sysPath: '', diaPath: '', pts: [] as { x: number; ySys: number; yDia: number; label: string; sys: number; dia: number }[] };
    const w = 520;
    const h = 150;
    const padX = 28;
    const padY = 20;
    const minVal = 50;
    const maxVal = Math.max(190, ...chartLogs.map((l) => l.systolic + 10));
    const plotW = w - padX * 2;
    const plotH = h - padY * 2;

    const pts = chartLogs.map((log, i) => {
      const x = chartLogs.length > 1 ? padX + (i / (chartLogs.length - 1)) * plotW : padX + plotW / 2;
      const ySys = padY + plotH - ((log.systolic - minVal) / (maxVal - minVal)) * plotH;
      const yDia = padY + plotH - ((log.diastolic - minVal) / (maxVal - minVal)) * plotH;
      return {
        x,
        ySys,
        yDia,
        sys: log.systolic,
        dia: log.diastolic,
        label: `${log.period}`,
      };
    });

    const sysPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.ySys}`).join(' ');
    const diaPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.yDia}`).join(' ');
    return { sysPath, diaPath, pts };
  }, [chartLogs]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="tc-no-print space-y-6">
        {isGuest && (
          <div className="rounded-2xl bg-[#E7E2DE]/65 dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-white/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#2F3A55] dark:text-[#EBF0F7]">
            <p className="leading-snug">
              <strong>Mode Jelajah Terbuka:</strong> Catatan tensi &amp; jadwal alarm tersimpan di perangkat ini secara langsung.
            </p>
            {onOpenLogin && (
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-xs font-semibold text-[#2F3A55] dark:text-[#8DA5D1] underline underline-offset-4 whitespace-nowrap cursor-pointer"
              >
                Masuk Kode Responden
              </button>
            )}
          </div>
        )}
        {/* Page Header + Compact Clinical KPI Strip */}
        <div className="rounded-3xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#9EB5DD]/16 p-5 sm:p-6 shadow-[0_10px_28px_-14px_rgba(47,58,85,0.1)] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-[#5C6B8A] dark:text-[#8DA5D1] uppercase flex items-center gap-1.5">
                <AlarmClock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pemantauan Mandiri &amp; Kepatuhan Terapi</span>
              </p>
              <h1 className="font-display text-[1.625rem] sm:text-[2rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight">
                Pantau Tensi &amp; Alarm Minum Obat
              </h1>
              <ArterialPulseAccent />
            </div>

            <div className="flex flex-wrap items-center gap-2 tc-no-print">
              {onToggleElderlyMode && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={elderlyMode}
                  onClick={() => onToggleElderlyMode(!elderlyMode)}
                  className={`inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                    elderlyMode
                      ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-[#2F3A55]'
                      : 'bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-[#2F3A55] dark:text-[#EBF0F7]'
                  }`}
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <span>{elderlyMode ? 'Mode Lansia: Aktif' : 'Mode Ringkas Lansia'}</span>
                </button>
              )}

              {speechSupported && (
                <button
                  type="button"
                  onClick={() => toggleIndonesianSpeech('tracker-summary', trackerSpeechSummary)}
                  className={`inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    activeSpeechId === 'tracker-summary'
                      ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-[#2F3A55]'
                      : 'bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-[#2F3A55] dark:text-[#EBF0F7]'
                  }`}
                >
                  {activeSpeechId === 'tracker-summary' ? (
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                  )}
                  <span>
                    {activeSpeechId === 'tracker-summary'
                      ? 'Hentikan Suara'
                      : 'Bacakan Jadwal & Tensi'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleTestAlarm}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27364F] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                <span>Tes Suara &amp; Notifikasi</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenMissedDoseGuide()}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27364F] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                <span>Panduan Lupa Minum</span>
              </button>

              <button
                type="button"
                onClick={() => setSummaryModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-[#2F3A55] dark:bg-[#4F6694] hover:bg-[#5C6B8A] text-white text-xs font-semibold cursor-pointer"
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                <span>Ringkasan Kontrol Dokter</span>
              </button>

              {!elderlyMode && schedules.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleExportCalendar(schedules, 'Semua_Jadwal_Obat_TensiCare')}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27364F] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] cursor-pointer"
                >
                  <CalendarPlus className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                  <span>Ekspor Alarm Kalender HP (.ics)</span>
                </button>
              )}

              {notifPermission === 'default' && (
                <button
                  type="button"
                  onClick={handleRequestNotifications}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-[#2F3A55] dark:bg-[#4F6694] hover:bg-[#5C6B8A] text-white text-xs font-semibold cursor-pointer"
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  <span>Izinkan Notifikasi</span>
                </button>
              )}

              {notifPermission === 'granted' && (
                <span className="inline-flex items-center gap-1.5 px-3 min-h-[42px] rounded-xl bg-[#E7E2DE]/60 dark:bg-[#1E2D3D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/30 text-xs font-semibold text-[#2F3A55] dark:text-[#DCE6F7]">
                  <CheckCircle2 className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                  <span>Notifikasi Aktif</span>
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 p-3.5 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#2F3A55] text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">Kepatuhan Obat Hari Ini</p>
                <p className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                  {takenCountToday} / {schedules.length} jadwal
                </p>
                {activeAlarmCount > 0 && (
                  <p className="text-[0.6875rem] text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
                    7 hari: {adherenceSummary.adherence7dPct}% · 30 hari: {adherenceSummary.adherence30dPct}%
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 p-3.5 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 text-[#5C6B8A] dark:text-[#8DA5D1] flex items-center justify-center shrink-0">
                <AlarmClock className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">Alarm Aktif</p>
                <p className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                  {activeAlarmCount} pengingat
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 p-3.5 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 text-[#2F3A55] dark:text-[#DCE6F7] flex items-center justify-center shrink-0">
                <HeartPulse className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">Tensi Terakhir Tercatat</p>
                <p className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums truncate">
                  {latestBp ? `${latestBp.systolic}/${latestBp.diastolic} mmHg` : 'Belum ada catatan'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Segmented 3-Tab Switcher to eliminate vertical scroll fatigue */}
        <div
          role="tablist"
          aria-label="Bagian Pemantauan Harian"
          className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#E7E2DE]/75 dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#9EB5DD]/18"
        >
          {(
            [
              {
                id: 'today' as const,
                label: 'Hari Ini',
                meta: `${takenCountToday}/${schedules.length}`,
              },
              {
                id: 'alarms' as const,
                label: 'Atur Alarm',
                meta: `${activeAlarmCount} aktif`,
              },
              {
                id: 'bp' as const,
                label: 'Tensi & Grafik',
                meta: `${bpLogs.length} catat`,
              },
            ]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-w-0 min-h-[46px] px-1.5 py-1.5 sm:px-4 rounded-xl text-[0.6875rem] sm:text-sm font-bold leading-tight text-center flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 transition-colors cursor-pointer sm:whitespace-nowrap ${
                  active
                    ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] shadow-xs'
                    : 'text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-white/75 dark:hover:bg-[#1E293D]'
                }`}
              >
                <span className="break-words">{tab.label}</span>
                <span
                  className={`text-[0.625rem] sm:text-xs font-mono tabular-nums ${
                    active ? 'opacity-90' : 'text-[#5C6B8A] dark:text-[#8DA5D1]'
                  }`}
                >
                  ({tab.meta})
                </span>
              </button>
            );
          })}
        </div>

        {toast && (
          <div
            role="status"
            className="rounded-2xl bg-[#2F3A55] dark:bg-[#3A4D73] text-[#F5F6F3] px-4 py-3 text-sm font-medium flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#DCE6F7]" aria-hidden="true" />
            <span>{toast}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-2xl bg-[#E7E2DE] dark:bg-[#2A2029] border border-[#2F3A55]/25 dark:border-[#9EB5DD]/25 text-[#2F3A55] dark:text-[#F5E6EB] px-4 py-3 text-sm flex items-center gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {activeTab === 'today' && (
          <div className="space-y-5">
            {/* Kartu Jadwal Minum Obat Pagi, Siang, dan Malam */}
            <section
              aria-label="Kartu Jadwal Minum Obat Pagi, Siang, dan Malam"
              className="bg-white dark:bg-[#161E2E] rounded-3xl p-4 sm:p-6 border border-[#2F3A55]/12 dark:border-[#9EB5DD]/16 shadow-[0_8px_24px_-12px_rgba(47,58,85,0.08)] space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-[#5C6B8A] dark:text-[#8DA5D1] uppercase">
                    Checklist Harian Ramah Lansia
                  </p>
                  <h2 className="text-lg sm:text-xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                    Kartu Jadwal Minum Obat: Pagi · Siang · Malam
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('bp')}
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border border-[#2F3A55]/15 text-xs font-bold text-[#2F3A55] dark:text-[#EBF0F7] cursor-pointer"
                  >
                    <HeartPulse className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                    <span>+ Catat Tensi Hari Ini</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('alarms')}
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-[#2F3A55] dark:bg-[#4F6694] hover:bg-[#5C6B8A] text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Kelola Alarm</span>
                  </button>
                </div>
              </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {(
              [
                {
                  id: 'pagi' as const,
                  title: 'Jadwal Pagi',
                  windowLabel: '04.00 – 10.59 WIB',
                  icon: <Sunrise className="w-5 h-5" aria-hidden="true" />,
                  items: groupedSchedules.pagi,
                },
                {
                  id: 'siang' as const,
                  title: 'Jadwal Siang / Sore',
                  windowLabel: '11.00 – 16.59 WIB',
                  icon: <Sun className="w-5 h-5" aria-hidden="true" />,
                  items: groupedSchedules.siang,
                },
                {
                  id: 'malam' as const,
                  title: 'Jadwal Malam',
                  windowLabel: '17.00 – 03.59 WIB',
                  icon: <Moon className="w-5 h-5" aria-hidden="true" />,
                  items: groupedSchedules.malam,
                },
              ]
            ).map((slot) => {
              const takenSlotCount = slot.items.filter((s) => s.lastTakenDate === todayDate).length;
              const slotSpeech =
                slot.items.length === 0
                  ? `${slot.title}, belum ada jadwal obat.`
                  : `${slot.title}: ${slot.items
                      .map(
                        (s) =>
                          `${s.drugName} ${s.doseLabel} pukul ${s.timeOfDay}, ${s.mealRule}, status ${
                            s.lastTakenDate === todayDate ? 'sudah diminum' : 'belum diminum'
                          }`
                      )
                      .join('. ')}`;

              return (
                <div
                  key={slot.id}
                  className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/12 dark:border-[#9EB5DD]/18 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2 border-b border-[#2F3A55]/10 dark:border-white/10 pb-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-10 h-10 rounded-xl bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] flex items-center justify-center shrink-0">
                          {slot.icon}
                        </span>
                        <div>
                          <h3 className="text-sm sm:text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                            {slot.title}
                          </h3>
                          <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums">
                            {slot.windowLabel}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {speechSupported && (
                          <button
                            type="button"
                            onClick={() => toggleIndonesianSpeech(`slot-${slot.id}`, slotSpeech)}
                            aria-label={`Bacakan ${slot.title}`}
                            title={`Bacakan ${slot.title}`}
                            className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition-colors border ${
                              activeSpeechId === `slot-${slot.id}`
                                ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-[#2F3A55]'
                                : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] border-[#2F3A55]/15'
                            }`}
                          >
                            {activeSpeechId === `slot-${slot.id}` ? (
                              <Square className="w-3.5 h-3.5 fill-current" />
                            ) : (
                              <Volume2 className="w-4 h-4" />
                            )}
                          </button>
                        )}
                        <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 text-[0.6875rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                          {takenSlotCount}/{slot.items.length}
                        </span>
                      </div>
                    </div>

                    {slot.items.length === 0 ? (
                      <div className="rounded-xl bg-white/80 dark:bg-[#161E2E]/70 border border-dashed border-[#2F3A55]/18 p-3.5 text-center space-y-2">
                        <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                          Belum ada obat untuk sesi {slot.id}.
                        </p>
                        <button
                          type="button"
                          onClick={() => handleQuickAddForSlot(slot.id)}
                          className="inline-flex items-center gap-1 px-3 min-h-[36px] rounded-lg bg-[#2F3A55]/10 dark:bg-[#8DA5D1]/15 hover:bg-[#2F3A55] hover:text-white text-xs font-semibold text-[#2F3A55] dark:text-[#DCE6F7] cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Tambah Obat {slot.id.charAt(0).toUpperCase() + slot.id.slice(1)}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {slot.items.map((sched) => {
                          const taken = sched.lastTakenDate === todayDate;
                          const isBusy = !!busyScheduleIds[sched.id];
                          return (
                            <div
                              key={sched.id}
                              className={`rounded-xl border p-3 space-y-2 transition-colors ${
                                taken
                                  ? 'bg-[#E7E2DE]/65 dark:bg-[#1A2D3D] border-[#2F3A55]/30 dark:border-[#8DA5D1]/40'
                                  : 'bg-white dark:bg-[#161E2E] border-[#2F3A55]/12 dark:border-white/10'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug">
                                    {sched.drugName}
                                  </p>
                                  <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1]">
                                    {sched.doseLabel} ·{' '}
                                    <span className="font-mono font-bold tabular-nums">
                                      {sched.timeOfDay}
                                    </span>
                                  </p>
                                  <div className="mt-1">
                                    <MealRuleCue mealRule={sched.mealRule} />
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleMarkTakenToday(sched)}
                                  className={`flex-1 min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60 ${
                                    taken
                                      ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                                      : 'bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#2F3A55] hover:text-white text-[#2F3A55] dark:text-[#EBF0F7] border border-[#2F3A55]/18'
                                  }`}
                                >
                                  <Check className="w-4 h-4" aria-hidden="true" />
                                  <span>{taken ? 'Sudah Diminum' : 'Tandai Diminum'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenMissedDoseGuide(sched.drugName)}
                                  aria-label={`Panduan lupa minum ${sched.drugName}`}
                                  title="Lupa Minum Obat Ini?"
                                  className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1E293D] hover:bg-[#E7E2DE] border border-[#2F3A55]/15 text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] cursor-pointer"
                                >
                                  Lupa?
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Compact Pengingat & Bagikan ke Keluarga (WhatsApp Pendamping) */}
        <section
          aria-label="Pengingat Keluarga & Pendamping"
          className={`rounded-3xl border p-4 sm:p-5 space-y-3 transition-colors ${
            latestBp?.isAlert
              ? 'bg-[#2F3A55] dark:bg-[#1A2438] text-[#F5F6F3] border-[#2F3A55] dark:border-[#8DA5D1]/45'
              : 'bg-white dark:bg-[#161E2E] border-[#2F3A55]/12 dark:border-[#9EB5DD]/16 text-[#2F3A55] dark:text-[#EBF0F7]'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
            <div className="flex items-start gap-3">
              <span
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  latestBp?.isAlert
                    ? 'bg-white/15 text-[#DCE6F7]'
                    : 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                }`}
              >
                <Users className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="space-y-0.5">
                <p
                  className={`text-[0.6875rem] font-bold uppercase tracking-wider ${
                    latestBp?.isAlert ? 'text-[#DCE6F7]' : 'text-[#5C6B8A] dark:text-[#8DA5D1]'
                  }`}
                >
                  {latestBp?.isAlert
                    ? 'Nilai Tensi Terakhir Tinggi — Segera Kabari Keluarga'
                    : 'Pendampingan Keluarga (Tersimpan Lokal)'}
                </p>
                <h2 className="text-base font-bold leading-snug">
                  Kirim Ringkasan Harian ke WhatsApp Keluarga
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyWhatsappSummary}
                className={`inline-flex items-center gap-2 px-3.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                  latestBp?.isAlert
                    ? 'bg-white text-[#2F3A55] hover:bg-[#E7E2DE]'
                    : 'bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border border-[#2F3A55]/15 text-[#2F3A55] dark:text-[#EBF0F7]'
                }`}
              >
                {copiedWhatsapp ? (
                  <Check className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{copiedWhatsapp ? 'Tersalin!' : 'Salin Ringkasan'}</span>
              </button>

              <a
                href={buildShareWhatsappUrl(trackerWhatsappSummary, caregiverPhone)}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                  latestBp?.isAlert
                    ? 'bg-[#8DA5D1] text-[#0E1420] hover:bg-[#A6BAE0]'
                    : 'bg-[#2F3A55] dark:bg-[#4F6694] hover:bg-[#5C6B8A] text-white'
                }`}
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>
                  {caregiverName.trim()
                    ? `Kirim ke ${caregiverName.trim()}`
                    : 'Kirim WhatsApp'}
                </span>
              </a>

              <button
                type="button"
                onClick={() => setShowFamilyInputs((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-3 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer ${
                  latestBp?.isAlert
                    ? 'bg-white/12 hover:bg-white/20 text-[#F5F6F3]'
                    : 'bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] text-[#5C6B8A] dark:text-[#8DA5D1]'
                }`}
              >
                {showFamilyInputs ? (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{showFamilyInputs ? 'Tutup Kontak' : 'Atur Kontak'}</span>
              </button>
            </div>
          </div>

          {showFamilyInputs && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-current/10">
              <div>
                <label
                  htmlFor="caregiver-name"
                  className={`block text-[0.6875rem] font-semibold mb-1 ${
                    latestBp?.isAlert ? 'text-[#DCE6F7]' : 'text-[#5C6B8A] dark:text-[#8DA5D1]'
                  }`}
                >
                  Nama Pendamping / Keluarga (Opsional)
                </label>
                <input
                  id="caregiver-name"
                  type="text"
                  value={caregiverName}
                  onChange={(e) => saveCaregiverLocal(e.target.value, caregiverPhone)}
                  placeholder="cth: Anak Pertama / Ibu Sari"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-xs sm:text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </div>
              <div>
                <label
                  htmlFor="caregiver-phone"
                  className={`block text-[0.6875rem] font-semibold mb-1 ${
                    latestBp?.isAlert ? 'text-[#DCE6F7]' : 'text-[#5C6B8A] dark:text-[#8DA5D1]'
                  }`}
                >
                  Nomor WhatsApp Keluarga (Opsional, Lokal di HP Ini)
                </label>
                <input
                  id="caregiver-phone"
                  type="tel"
                  value={caregiverPhone}
                  onChange={(e) => saveCaregiverLocal(caregiverName, e.target.value)}
                  placeholder="cth: 081234567890"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-xs sm:text-sm font-mono tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </div>
            </div>
          )}
        </section>
          </div>
        )}

        {activeTab === 'alarms' && (
          <motion.section
            initial={{ opacity: 0.01, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
            className="bg-white dark:bg-[#161E2E] rounded-3xl p-5 sm:p-6 border border-[#2F3A55]/12 dark:border-[#9EB5DD]/16 shadow-[0_8px_24px_-12px_rgba(47,58,85,0.08)] space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#2F3A55] text-white flex items-center justify-center shrink-0">
                  <Pill className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                    Alarm &amp; Jadwal Minum Obat
                  </h2>
                  <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                    Bel berbunyi otomatis selama tab website dibuka (termasuk tab latar belakang)
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#E7E2DE]/45 dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#2F3A55] dark:text-[#DCE6F7]">
              <Info className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 leading-relaxed">
                <p>
                  <strong>Catatan teknis peramban:</strong> Bel web berdering saat tab TensiCare masih
                  terbuka. Agar tetap berbunyi walau website ditutup total atau HP terkunci, klik ikon{' '}
                  <strong>Kalender (.ics)</strong> pada jadwal untuk menyimpannya sebagai alarm harian
                  bawaan Kalender HP Anda.
                </p>
                {notifPermission === 'denied' && (
                  <p className="font-medium text-[#2F3A55] dark:text-[#FFE6E6]">
                    Notifikasi popup browser saat ini diblokir. Klik ikon gembok di bilah alamat browser
                    lalu pilih <strong>Izinkan Notifikasi</strong> agar peringatan tetap muncul saat membuka tab lain.
                  </p>
                )}
              </div>
            </div>

            {/* Quick Presets */}
            <div className="space-y-1.5">
              <p className="text-[0.6875rem] font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] uppercase tracking-wider">
                Pilih Cepat Jadwal Umum
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_MED_PRESETS.map((preset) => (
                  <button
                    key={preset.drugName}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="px-3 min-h-[34px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27364F] border border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 text-xs font-medium text-[#2F3A55] dark:text-[#EBF0F7] cursor-pointer"
                  >
                    + {preset.drugName} ({preset.timeOfDay})
                  </button>
                ))}
              </div>
            </div>

            {/* Add Alarm Form */}
            <form
              onSubmit={handleAddSchedule}
              className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="alarm-drug"
                    className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] mb-1"
                  >
                    Nama Obat
                  </label>
                  <input
                    ref={drugInputRef}
                    id="alarm-drug"
                    type="text"
                    value={drugName}
                    onChange={(e) => {
                      setDrugName(e.target.value);
                      if (scheduleError) setScheduleError(null);
                    }}
                    placeholder="cth: Amlodipine"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="alarm-dose"
                    className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] mb-1"
                  >
                    Dosis / Kekuatan
                  </label>
                  <input
                    id="alarm-dose"
                    type="text"
                    value={doseLabel}
                    onChange={(e) => setDoseLabel(e.target.value)}
                    placeholder="cth: 5 mg (1 tablet)"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5 space-y-1.5">
                  <label
                    htmlFor="alarm-time"
                    className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7]"
                  >
                    Jam Alarm (Pagi / Siang / Malam)
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { label: 'Pagi', time: '07:00' },
                      { label: 'Siang', time: '13:00' },
                      { label: 'Malam', time: '20:00' },
                    ].map((presetSlot) => (
                      <button
                        key={presetSlot.label}
                        type="button"
                        onClick={() => setTimeOfDay(presetSlot.time)}
                        className={`min-h-[32px] rounded-lg text-[0.6875rem] font-bold cursor-pointer transition-colors ${
                          timeOfDay === presetSlot.time
                            ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                            : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#EBF0F7] border border-[#2F3A55]/12'
                        }`}
                      >
                        {presetSlot.label}
                      </button>
                    ))}
                  </div>
                  <input
                    id="alarm-time"
                    type="time"
                    value={timeOfDay}
                    onChange={(e) => setTimeOfDay(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-sm font-mono tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]"
                  />
                </div>
                <div className="sm:col-span-7">
                  <label
                    htmlFor="alarm-rule"
                    className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] mb-1"
                  >
                    Aturan Minum
                  </label>
                  <select
                    id="alarm-rule"
                    value={mealRule}
                    onChange={(e) => setMealRule(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                  >
                    {MEAL_RULE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Compact 1-Row Sound Picker + Optional Comparison Drawer */}
              {(!elderlyMode || showAdvancedAlarmForm) && (
              <div className="space-y-2 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="default-alarm-sound-select"
                    className="text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7]"
                  >
                    Suara Alarm ({ALARM_SOUND_OPTIONS.length} pilihan nada)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowAllSoundCards((prev) => !prev)}
                    className="text-[0.6875rem] font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] hover:underline cursor-pointer"
                  >
                    {showAllSoundCards ? 'Tutup Daftar Lengkap' : 'Lihat & Bandingkan Semua'}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    id="default-alarm-sound-select"
                    value={selectedSoundId}
                    onChange={(e) => handleSelectDefaultSound(e.target.value as AlarmSoundId, true)}
                    className="flex-1 min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-xs sm:text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7]"
                  >
                    {ALARM_SOUND_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      unlockAlarmAudio();
                      playMedicationChime(selectedSoundId);
                    }}
                    aria-label={`Dengar suara ${getAlarmSoundLabel(selectedSoundId)}`}
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-white dark:bg-[#161E2E] hover:bg-[#E7E2DE] dark:hover:bg-[#27364F] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-xs font-bold text-[#2F3A55] dark:text-[#EBF0F7] shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                    <span>Dengar</span>
                  </button>
                </div>

                {showAllSoundCards && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 max-h-[260px] overflow-y-auto pr-1">
                    {ALARM_SOUND_OPTIONS.map((opt) => {
                      const isSelected = selectedSoundId === opt.id;
                      return (
                        <div
                          key={opt.id}
                          className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 transition-colors ${
                            isSelected
                              ? 'bg-white dark:bg-[#161E2E] border-[#2F3A55] dark:border-[#8DA5D1] ring-1 ring-[#2F3A55]/25 dark:ring-[#8DA5D1]/35'
                              : 'bg-white/70 dark:bg-[#161E2E]/70 border-[#2F3A55]/12 dark:border-[#9EB5DD]/15 hover:border-[#2F3A55]/30'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectDefaultSound(opt.id, true)}
                            aria-pressed={isSelected}
                            className="flex-1 text-left min-w-0 cursor-pointer"
                          >
                            <p className="text-xs font-bold text-[#2F3A55] dark:text-[#EBF0F7] flex items-center gap-1.5">
                              <span
                                className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? 'border-[#2F3A55] dark:border-[#8DA5D1] bg-[#2F3A55] dark:bg-[#8DA5D1]'
                                    : 'border-[#5C6B8A]/50'
                                }`}
                                aria-hidden="true"
                              >
                                {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white dark:bg-[#161E2E]" />}
                              </span>
                              <span className="truncate">{opt.label}</span>
                            </p>
                            <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-snug mt-0.5 line-clamp-2">
                              {opt.description}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              unlockAlarmAudio();
                              playMedicationChime(opt.id);
                            }}
                            aria-label={`Dengar suara ${opt.label}`}
                            className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-lg bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27364F] border border-[#2F3A55]/12 dark:border-[#9EB5DD]/20 text-[0.6875rem] font-semibold text-[#2F3A55] dark:text-[#EBF0F7] shrink-0 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Dengar</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              )}

              {elderlyMode && (
                <button
                  type="button"
                  onClick={() => setShowAdvancedAlarmForm((prev) => !prev)}
                  className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] underline underline-offset-4 cursor-pointer"
                >
                  {showAdvancedAlarmForm ? 'Sembunyikan Pilihan Suara Alarm' : 'Ubah Jenis Suara Alarm'}
                </button>
              )}

              {scheduleError && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#E7E2DE] dark:bg-[#2A2029] border border-[#2F3A55]/25 dark:border-[#9EB5DD]/25 text-[#2F3A55] dark:text-[#F5E6EB] px-3 py-2 text-xs font-medium flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{scheduleError}</span>
                </div>
              )}

              {scheduleNotice && !scheduleError && (
                <div
                  role="status"
                  className="rounded-xl bg-[#2F3A55]/8 dark:bg-[#24324A] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-[#2F3A55] dark:text-[#DCE6F7] px-3 py-2 text-xs font-medium flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                  <span>{scheduleNotice}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={savingSchedule}
                className="w-full min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#4F6694] hover:bg-[#5C6B8A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{savingSchedule ? 'Menyimpan...' : 'Tambah Alarm Obat'}</span>
              </button>
            </form>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                  Daftar Jadwal Tersimpan ({schedules.length})
                </h3>
                {schedules.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('today')}
                    className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] hover:underline cursor-pointer"
                  >
                    Lihat di Checklist Hari Ini →
                  </button>
                )}
              </div>

            {/* Scheduled Alarms List */}
            {loading ? (
              <div className="h-28 rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D]" />
            ) : schedules.length === 0 ? (
              <div className="space-y-3">
                {cachedRestoreSchedules.length > 0 && (
                  <div className="rounded-2xl bg-[#E7E2DE]/70 dark:bg-[#1E2D3D] border border-[#2F3A55]/20 dark:border-[#8DA5D1]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                        Ditemukan {cachedRestoreSchedules.length} jadwal obat tersimpan di perangkat ini
                      </p>
                      <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7]">
                        Sinkronkan kembali jadwal sebelumnya ke akun Anda dengan sekali klik.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={restoringSchedules}
                        onClick={handleRestoreCachedSchedules}
                        className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl bg-[#2F3A55] dark:bg-[#4F6694] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{restoringSchedules ? 'Memulihkan...' : 'Pulihkan Jadwal Tersimpan'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          writeSchedulesCache([]);
                          setCachedRestoreSchedules([]);
                        }}
                        className="px-2.5 min-h-[38px] rounded-xl text-xs font-medium text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] cursor-pointer"
                      >
                        Abaikan
                      </button>
                    </div>
                  </div>
                )}

                <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 p-5 text-center space-y-1">
                  <Clock className="w-6 h-6 text-[#5C6B8A] dark:text-[#8DA5D1] mx-auto" />
                  <p className="text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                    Belum ada jadwal alarm obat
                  </p>
                  <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                    Pilih cepat resep di atas atau isi nama obat rutin Anda untuk mengaktifkan pengingat.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {schedules.map((sched) => {
                  const takenToday = sched.lastTakenDate === todayDate;
                  const schedSoundId: AlarmSoundId = sched.soundId || 'chime-soft';
                  const isBusy = !!busyScheduleIds[sched.id];
                  return (
                    <div
                      key={sched.id}
                      className={`rounded-2xl border p-3.5 space-y-2.5 transition-colors ${
                        takenToday
                          ? 'bg-[#E7E2DE]/45 dark:bg-[#1E2D3D] border-[#2F3A55]/25 dark:border-[#8DA5D1]/35'
                          : 'bg-[#F5F6F3] dark:bg-[#1E293D] border-[#2F3A55]/10 dark:border-[#9EB5DD]/15'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="px-2.5 py-1.5 rounded-xl bg-[#2F3A55] dark:bg-[#161E2E] text-white font-mono text-sm font-bold tabular-nums shrink-0">
                            {sched.timeOfDay}
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7] truncate">
                              {sched.drugName} ·{' '}
                              <span className="font-medium text-[#5C6B8A] dark:text-[#8DA5D1]">
                                {sched.doseLabel}
                              </span>
                            </p>
                            <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] leading-snug">
                              {sched.mealRule}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleMarkTakenToday(sched)}
                            className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer transition-colors disabled:opacity-60 ${
                              takenToday
                                ? 'bg-[#2F3A55] text-white'
                                : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/20 dark:border-[#9EB5DD]/25 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{takenToday ? 'Sudah Diminum' : 'Tandai Diminum'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleSchedule(sched)}
                            aria-label={sched.enabled ? 'Matikan bunyi alarm' : 'Aktifkan bunyi alarm'}
                            title={sched.enabled ? 'Alarm Aktif' : 'Alarm Dijeda'}
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer disabled:opacity-60 ${
                              sched.enabled
                                ? 'bg-white dark:bg-[#161E2E] border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-[#2F3A55] dark:text-[#DCE6F7]'
                                : 'bg-transparent border-[#2F3A55]/10 text-[#6E6F73] dark:text-[#A6B2C7]'
                            }`}
                          >
                            {sched.enabled ? (
                              <Bell className="w-4 h-4" />
                            ) : (
                              <BellOff className="w-4 h-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleExportCalendar([sched], `${sched.drugName}_${sched.timeOfDay}`)
                            }
                            aria-label={`Simpan ${sched.drugName} ke Kalender HP (.ics)`}
                            title="Simpan sebagai alarm harian ke Kalender HP (.ics)"
                            className="w-9 h-9 rounded-xl border border-[#2F3A55]/12 dark:border-[#9EB5DD]/18 bg-white dark:bg-[#161E2E] text-[#5C6B8A] dark:text-[#8DA5D1] hover:text-[#2F3A55] dark:hover:text-white flex items-center justify-center cursor-pointer"
                          >
                            <CalendarPlus className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteSchedule(sched.id)}
                            aria-label={`Hapus jadwal ${sched.drugName}`}
                            className="w-9 h-9 rounded-xl border border-[#2F3A55]/12 dark:border-[#9EB5DD]/18 text-[#6E6F73] hover:text-[#2F3A55] dark:text-[#A6B2C7] dark:hover:text-white flex items-center justify-center cursor-pointer disabled:opacity-60"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Per-schedule selectable alarm sound */}
                      <div className="pt-2 border-t border-[#2F3A55]/8 dark:border-[#9EB5DD]/12 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Volume2 className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
                          <label
                            htmlFor={`sched-sound-${sched.id}`}
                            className="text-[0.6875rem] font-medium text-[#5C6B8A] dark:text-[#8DA5D1]"
                          >
                            Suara Alarm:
                          </label>
                          <select
                            id={`sched-sound-${sched.id}`}
                            aria-label={`Pilih suara alarm untuk ${sched.drugName}`}
                            disabled={isBusy}
                            value={schedSoundId}
                            onChange={(e) =>
                              handleChangeScheduleSound(sched, e.target.value as AlarmSoundId)
                            }
                            className="min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] cursor-pointer disabled:opacity-60"
                          >
                            {ALARM_SOUND_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenMissedDoseGuide(sched.drugName)}
                            className="inline-flex items-center gap-1 px-2.5 min-h-[32px] rounded-lg bg-white dark:bg-[#161E2E] hover:bg-[#E7E2DE] dark:hover:bg-[#27364F] border border-[#2F3A55]/12 dark:border-[#9EB5DD]/18 text-[0.6875rem] font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] cursor-pointer"
                          >
                            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Lupa Minum?</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              unlockAlarmAudio();
                              playMedicationChime(schedSoundId);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 min-h-[32px] rounded-lg bg-white dark:bg-[#161E2E] hover:bg-[#E7E2DE] dark:hover:bg-[#27364F] border border-[#2F3A55]/12 dark:border-[#9EB5DD]/18 text-[0.6875rem] font-semibold text-[#2F3A55] dark:text-[#EBF0F7] cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                            <span>Putar Suara</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            </div>
          </motion.section>
        )}

        {activeTab === 'bp' && (
          <motion.section
            initial={{ opacity: 0.01, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
            className="bg-white dark:bg-[#161E2E] rounded-3xl p-5 sm:p-6 border border-[#2F3A55]/12 dark:border-[#9EB5DD]/16 shadow-[0_8px_24px_-12px_rgba(47,58,85,0.08)] space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#5C6B8A] text-white flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                    Catatan Tensi Mandiri (HBPM) &amp; Grafik Tren
                  </h2>
                  <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                    Klasifikasi otomatis PERHI/InaSH &amp; peringatan dini nilai ekstrem
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSummaryModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border border-[#2F3A55]/15 text-xs font-bold text-[#2F3A55] dark:text-[#EBF0F7] cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
                <span>Ringkasan Kontrol Dokter</span>
              </button>
            </div>

            <BpMeasureStepsStrip />

            <form
              onSubmit={handleAddBpLog}
              className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="bp-sys"
                    className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] mb-1"
                  >
                    Sistolik (Atas)
                  </label>
                  <input
                    id="bp-sys"
                    type="number"
                    min={50}
                    max={300}
                    required
                    value={systolic}
                    onChange={(e) => setSystolic(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-sm font-mono tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="bp-dia"
                    className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] mb-1"
                  >
                    Diastolik (Bawah)
                  </label>
                  <input
                    id="bp-dia"
                    type="number"
                    min={30}
                    max={200}
                    required
                    value={diastolic}
                    onChange={(e) => setDiastolic(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-sm font-mono tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="bp-pulse"
                    className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] mb-1"
                  >
                    Nadi (bpm)
                  </label>
                  <input
                    id="bp-pulse"
                    type="number"
                    min={25}
                    max={220}
                    value={pulse}
                    onChange={(e) => setPulse(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-sm font-mono tabular-nums text-[#2F3A55] dark:text-[#EBF0F7]"
                  />
                </div>
              </div>

              {/* Live 4-Zone Visual BP Meter */}
              <BpZoneMeter
                systolic={Number(systolic)}
                diastolic={Number(diastolic)}
                pulse={Number(pulse) || 0}
              />

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-4">
                  <label
                    htmlFor="bp-period"
                    className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] mb-1"
                  >
                    Waktu Ukur
                  </label>
                  <select
                    id="bp-period"
                    value={period}
                    onChange={(e) => setPeriod(e.target.value as 'Pagi' | 'Siang' | 'Malam')}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                  >
                    <option value="Pagi">Pagi</option>
                    <option value="Siang">Siang</option>
                    <option value="Malam">Malam</option>
                  </select>
                </div>
                <div className="sm:col-span-8">
                  <label
                    htmlFor="bp-notes"
                    className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] mb-1"
                  >
                    Catatan Keluhan (Opsional)
                  </label>
                  <input
                    id="bp-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="cth: Sesudah bangun tidur / agak pusing"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#9EB5DD]/20 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                  />
                </div>
              </div>

              {bpError && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#E7E2DE] dark:bg-[#2A2029] border border-[#2F3A55]/25 dark:border-[#9EB5DD]/25 text-[#2F3A55] dark:text-[#F5E6EB] px-3 py-2 text-xs font-medium flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{bpError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={savingBp}
                className="w-full min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#4F6694] hover:bg-[#5C6B8A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <HeartPulse className="w-4 h-4" aria-hidden="true" />
                <span>{savingBp ? 'Menyimpan...' : 'Simpan Catatan Tensi'}</span>
              </button>
            </form>

            {/* Interactive Recharts BP Trend Chart */}
            {bpLogs.length > 0 && (
              <div className="rounded-2xl bg-[#F5F6F3] dark:from-[#192338] dark:to-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-900 dark:text-[#EBF0F7]">
                    Grafik Tren Tekanan Darah ({Math.min(bpLogs.length, 14)} ukur terakhir)
                  </span>
                  <span className="text-[#3B4C6D] dark:text-[#8DA5D1] font-semibold">
                    Garis batas: 140 mmHg (Hipertensi) · 180 mmHg (Darurat)
                  </span>
                </div>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={[...bpLogs]
                        .slice(0, 14)
                        .reverse()
                        .map((l) => ({
                          label: `${new Date(l.createdAt).toLocaleDateString('id-ID', {
                            timeZone: 'Asia/Jakarta',
                            day: '2-digit',
                            month: 'short',
                          })} ${l.period === 'Pagi' ? 'Pg' : l.period === 'Siang' ? 'Sg' : 'Ml'}`,
                          sistolik: l.systolic,
                          diastolik: l.diastolic,
                        }))}
                      margin={{ top: 10, right: 18, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis domain={[60, 200]} tick={{ fontSize: 11 }} />
                      <RechartsTooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <ReferenceLine
                        y={140}
                        stroke="#5C6B8A"
                        strokeDasharray="4 4"
                        label={{ value: '140', position: 'insideTopRight', fontSize: 10, fill: '#0284C7' }}
                      />
                      <ReferenceLine
                        y={180}
                        stroke="#E11D48"
                        strokeDasharray="4 4"
                        label={{ value: '180 Darurat', position: 'insideTopRight', fontSize: 10, fill: '#E11D48' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="sistolik"
                        name="Sistolik (Atas)"
                        stroke="#5C6B8A"
                        strokeWidth={3}
                        dot={{ r: 4, fill: '#5C6B8A', strokeWidth: 2, stroke: '#fff' }}
                        activeDot={{ r: 6 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="diastolik"
                        name="Diastolik (Bawah)"
                        stroke="#2F3A55"
                        strokeWidth={2.5}
                        dot={{ r: 3.5, fill: '#2F3A55', strokeWidth: 2, stroke: '#fff' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Recent BP History */}
            {bpLogs.length === 0 ? (
              <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 p-5 text-center space-y-1">
                <TrendingDown className="w-6 h-6 text-[#5C6B8A] dark:text-[#8DA5D1] mx-auto" />
                <p className="text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                  Belum ada catatan tekanan darah
                </p>
                <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                  Catat hasil pengukuran tensimeter rumah untuk dibawa saat kontrol ke dokter/apoteker.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {bpLogs.map((log) => (
                  <div
                    key={log.id}
                    className={`rounded-2xl border p-3 flex items-center justify-between gap-3 ${
                      log.isAlert
                        ? 'bg-[#2F3A55] text-[#F5F6F3] border-[#2F3A55]'
                        : 'bg-[#F5F6F3] dark:bg-[#1E293D] border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 text-[#2F3A55] dark:text-[#EBF0F7]'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold tabular-nums">
                          {log.systolic}/{log.diastolic} mmHg
                        </span>
                        {log.pulse && (
                          <span className={`text-xs tabular-nums ${log.isAlert ? 'text-[#DCE6F7]' : 'text-[#5C6B8A] dark:text-[#8DA5D1]'}`}>
                            · Nadi {log.pulse} bpm
                          </span>
                        )}
                        <span className={`text-xs font-semibold inline-flex items-center gap-1 ${log.isAlert ? 'text-[#FFE6E6]' : 'text-[#5C6B8A] dark:text-[#8DA5D1]'}`}>
                          {log.isAlert && <Siren className="w-3.5 h-3.5" aria-hidden="true" />}
                          <span>{log.classification}</span>
                        </span>
                      </div>
                      <p className={`text-[0.6875rem] tabular-nums ${log.isAlert ? 'text-[#E7E2DE]/85' : 'text-[#6E6F73] dark:text-[#A6B2C7]'}`}>
                        {log.period} ·{' '}
                        {new Date(log.createdAt).toLocaleString('id-ID', {
                          timeZone: 'Asia/Jakarta',
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                        {log.notes ? ` · ${log.notes}` : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteBpLog(log.id)}
                      aria-label="Hapus catatan tensi"
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer ${
                        log.isAlert
                          ? 'hover:bg-white/15 text-white'
                          : 'hover:bg-[#E7E2DE] dark:hover:bg-[#27364F] text-[#6E6F73] dark:text-[#A6B2C7]'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.section>
        )}
        </div>

        <MissedDoseModal
          open={missedDoseModalOpen}
          initialGroupId={missedDoseGroupId}
          drugContextName={missedDoseDrugName}
          onClose={() => setMissedDoseModalOpen(false)}
        />

        <DoctorVisitSummaryModal
          open={summaryModalOpen}
          respondentCode={respondentCode || 'Peserta'}
          todayDate={todayDate}
          adherence7dPct={adherenceSummary.adherence7dPct}
          adherence30dPct={adherenceSummary.adherence30dPct}
          schedules={schedules}
          bpLogs={bpLogs}
          onClose={() => setSummaryModalOpen(false)}
          onDownloaded={() => showToast('Ringkasan kontrol dokter (.txt) berhasil diunduh.')}
        />
      </div>
    </MotionConfig>
  );
};
