import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { BellRing, Check, Clock, Volume2, X } from 'lucide-react';
import {
  PatientLayout,
  type AppTheme,
  type FontScale,
  type PatientRoute,
} from './components/PatientLayout';
import { HomePage } from './pages/HomePage';
import type { MedicationSchedule, ResearchSettings } from './types';
import {
  getSavedAlarmSound,
  playMedicationChime,
  stopMedicationChime,
  triggerBrowserMedicationNotification,
} from './utils/alarmAudio';
import {
  getJakartaDateClient,
  readGuestBpLogs,
  readGuestSchedules,
  writeGuestBpLogs,
  writeGuestSchedules,
} from './utils/guestTrackerStorage';
import { lazyWithRetry } from './utils/lazyWithRetry';

const LoginPage = lazyWithRetry(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const ConsentPage = lazyWithRetry(() =>
  import('./pages/ConsentPage').then((m) => ({ default: m.ConsentPage }))
);
const EducationPage = lazyWithRetry(() =>
  import('./pages/EducationPage').then((m) => ({ default: m.EducationPage }))
);
const MedicationCatalogPage = lazyWithRetry(() =>
  import('./pages/MedicationCatalogPage').then((m) => ({ default: m.MedicationCatalogPage }))
);
const MedicationTrackerPage = lazyWithRetry(() =>
  import('./pages/MedicationTrackerPage').then((m) => ({ default: m.MedicationTrackerPage }))
);
const ChatbotPage = lazyWithRetry(() =>
  import('./pages/ChatbotPage').then((m) => ({ default: m.ChatbotPage }))
);
const SatisfactionSurveyPage = lazyWithRetry(() =>
  import('./pages/SatisfactionSurveyPage').then((m) => ({ default: m.SatisfactionSurveyPage }))
);
const AdminLoginPage = lazyWithRetry(() =>
  import('./pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminPortalPage = lazyWithRetry(() =>
  import('./pages/AdminPortalPage').then((m) => ({ default: m.AdminPortalPage }))
);
const PatientPortalPage = lazyWithRetry(() =>
  import('./pages/PatientPortalPage').then((m) => ({ default: m.PatientPortalPage }))
);

import type { PatientPortalSection } from './pages/PatientPortalPage';
import type { AdminLoginInfo } from './pages/AdminLoginPage';

interface RespondentSession {
  id?: string;
  code: string;
  label: string;
  fullName?: string;
  email?: string;
  researchGroup?: string;
  consented: boolean;
  consentedAt: string | null;
  completedModules?: string[];
}

const ROUTE_TO_HASH: Record<PatientRoute, string> = {
  home: '#/beranda',
  login: '#/masuk',
  consent: '#/persetujuan',
  education: '#/edukasi',
  medications: '#/obat',
  tracker: '#/pantau-obat',
  chat: '#/tanya-ai',
  survey: '#/survei',
  'admin-login': '#/admin-masuk',
  admin: '#/admin',
};

const HASH_TO_ROUTE: Record<string, PatientRoute> = {
  '#/beranda': 'home',
  '#/masuk': 'login',
  '#/persetujuan': 'consent',
  '#/edukasi': 'education',
  '#/obat': 'medications',
  '#/pantau-obat': 'tracker',
  '#/tanya-ai': 'chat',
  '#/survei': 'survey',
  '#/admin-masuk': 'admin-login',
  '#/admin': 'admin',
};

const PATIENT_PORTAL_HASH: Record<string, PatientPortalSection> = {
  '#/dasbor': 'dashboard',
  '#/data-saya': 'my-profile',
  '#/kuesioner': 'education',
  '#/obat-saya': 'my-medications',
  '#/edukasi': 'education',
  '#/chat-apoteker': 'chat',
  '#/pengaturan': 'settings',
  '#/pantau-obat': 'tracker',
  '#/survei': 'survey',
};

const PATIENT_SECTION_TO_HASH: Record<PatientPortalSection, string> = {
  dashboard: '#/dasbor',
  'my-profile': '#/data-saya',
  'my-medications': '#/obat-saya',
  education: '#/edukasi',
  chat: '#/chat-apoteker',
  settings: '#/pengaturan',
  tracker: '#/pantau-obat',
  survey: '#/survei',
};

const PROTECTED_ROUTES = new Set<PatientRoute>(['chat', 'survey']);

function parseLocationRouteAndCode(): {
  route: PatientRoute;
  code: string;
  portalSection: PatientPortalSection | null;
  requestedPatientId: string | null;
} {
  const rawHash = window.location.hash || '';
  const hashPath = rawHash.split('?')[0] || '';
  const hashQuery = rawHash.includes('?') ? rawHash.slice(rawHash.indexOf('?') + 1) : '';
  const searchParams = new URLSearchParams(window.location.search || '');
  const hashParams = new URLSearchParams(hashQuery);

  const code = (hashParams.get('code') || searchParams.get('code') || '').trim().toUpperCase();

  // Direct patient URL test route: #/pasien/data/:idOrCode
  if (hashPath.startsWith('#/pasien/data/')) {
    const reqId = decodeURIComponent(hashPath.slice('#/pasien/data/'.length)).trim();
    return {
      route: 'home',
      code,
      portalSection: 'my-profile',
      requestedPatientId: reqId || null,
    };
  }

  if (hashPath && PATIENT_PORTAL_HASH[hashPath]) {
    const mappedRoute: PatientRoute =
      hashPath === '#/edukasi'
        ? 'education'
        : hashPath === '#/pantau-obat'
          ? 'tracker'
          : hashPath === '#/survei'
            ? 'survey'
            : 'home';
    return {
      route: mappedRoute,
      code,
      portalSection: PATIENT_PORTAL_HASH[hashPath],
      requestedPatientId: null,
    };
  }

  if (hashPath && HASH_TO_ROUTE[hashPath]) {
    return { route: HASH_TO_ROUTE[hashPath], code, portalSection: null, requestedPatientId: null };
  }
  if (code) {
    return { route: 'login', code, portalSection: null, requestedPatientId: null };
  }
  return { route: 'home', code: '', portalSection: null, requestedPatientId: null };
}

function getInitialTheme(): AppTheme {
  try {
    const saved = localStorage.getItem('tensicare_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage read error
  }
  return 'light';
}

function getInitialFontScale(): FontScale {
  try {
    const saved = localStorage.getItem('tensicare_font_scale');
    if (saved === 'normal' || saved === 'large' || saved === 'xlarge') return saved;
  } catch {
    // Ignore storage read error
  }
  return 'normal';
}

function getInitialElderlyMode(): boolean {
  try {
    return localStorage.getItem('tensicare_elderly_mode') === '1';
  } catch {
    return false;
  }
}

function getTodayLocalDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getTodayJakartaDate(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return getTodayLocalDate();
  }
}

function getCurrentHHMM(): string {
  const d = new Date();
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

const INFO_TOPICS: Record<'about' | 'help' | 'privacy', { title: string; body: string[] }> = {
  about: {
    title: 'Tentang TensiCare',
    body: [
      'TensiCare (Pahami · Kendalikan · Hidup Lebih Sehat) adalah platform edukasi kesehatan yang dirancang untuk membantu pasien dan keluarga di Indonesia memahami hipertensi serta informasi umum obat antihipertensi dengan bahasa yang sederhana dan terpercaya.',
      'Seluruh materi edukasi dan monografi obat di dalam platform ini disiapkan berdasarkan pedoman klinis resmi serta ditinjau oleh tenaga kesehatan peneliti sebelum dipublikasikan.',
    ],
  },
  help: {
    title: 'Bantuan Penggunaan',
    body: [
      '1. Gunakan kode responden yang diberikan oleh tim peneliti saat pendaftaran untuk masuk.',
      '2. Baca dan setujui lembar Persetujuan Penelitian sebelum membuka materi edukasi, katalog obat, pemantau tensi & alarm obat, atau fitur Tanya AI.',
      '3. Anda dapat mengubah Tema Layar (Terang / Gelap) serta Ukuran Teks pada menu kanan atas agar nyaman dibaca.',
      '4. Jika Anda mengalami kendala teknis atau memiliki pertanyaan seputar materi edukasi hipertensi, hubungi apoteker melalui menu Chat.',
    ],
  },
  privacy: {
    title: 'Kebijakan Privasi Penelitian',
    body: [
      'TensiCare tidak meminta nama lengkap, NIK, atau data identitas pribadi di dalam aplikasi. Akses peserta diidentifikasi secara anonim menggunakan kode responden.',
      'Aktivitas pembelajaran, logbook tekanan darah, jadwal alarm obat, dan pertanyaan pada fitur Tanya AI disamarkan otomatis jika mengandung data pribadi (PII) sebelum diproses atau disimpan.',
    ],
  },
};

const RouteFallback: React.FC = () => (
  <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
    <div className="rounded-3xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/10 dark:border-white/12 p-8 space-y-4">
      <div className="h-7 w-52 bg-[#E7E2DE] dark:bg-[#1E293D] rounded-lg" />
      <div className="h-44 bg-[#E7E2DE]/60 dark:bg-[#1E293D] rounded-2xl" />
    </div>
  </div>
);

export default function App() {
  const initialLoc = parseLocationRouteAndCode();
  const [route, setRoute] = useState<PatientRoute>(initialLoc.route);
  const [intendedRoute, setIntendedRoute] = useState<PatientRoute | null>(null);
  const [prefilledLoginCode, setPrefilledLoginCode] = useState<string>(initialLoc.code);
  const [researchSettings, setResearchSettings] = useState<ResearchSettings | null>(null);
  const [syncBanner, setSyncBanner] = useState<string | null>(null);

  // Tokens held in React memory + mirrored by HttpOnly session cookie
  const [respondentToken, setRespondentToken] = useState<string | null>(null);
  const [respondent, setRespondent] = useState<RespondentSession | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminInfo, setAdminInfo] = useState<AdminLoginInfo>({
    name: 'Tim Pengembang TensiCare',
    email: 'admin@tensicare.id',
    roleTitle: 'Admin · Andika, Nur Abdullah & Syahrul',
  });
  const [portalSection, setPortalSection] = useState<PatientPortalSection | null>(
    initialLoc.portalSection
  );
  const [requestedPatientId, setRequestedPatientId] = useState<string | null>(
    initialLoc.requestedPatientId
  );
  const [sessionChecked, setSessionChecked] = useState(false);

  const [fontScale, setFontScale] = useState<FontScale>(getInitialFontScale);
  const [elderlyMode, setElderlyMode] = useState<boolean>(getInitialElderlyMode);
  const [theme, setTheme] = useState<AppTheme>(getInitialTheme);
  const [prefillAlarmMed, setPrefillAlarmMed] = useState<string | undefined>(undefined);
  const [infoModal, setInfoModal] = useState<'about' | 'help' | 'privacy' | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const modalCloseBtnRef = useRef<HTMLButtonElement | null>(null);

  const handleToggleElderlyMode = useCallback((next: boolean) => {
    setElderlyMode(next);
    if (next) {
      setFontScale((prev) => (prev === 'normal' ? 'large' : prev));
    }
  }, []);

  // Background Medication Alarm Scheduler State
  const [activeSchedules, setActiveSchedules] = useState<MedicationSchedule[]>([]);
  const [serverTodayDate, setServerTodayDate] = useState<string>(getTodayJakartaDate);
  const [alarmSyncTick, setAlarmSyncTick] = useState(0);
  const [ringingAlarm, setRingingAlarm] = useState<MedicationSchedule | null>(null);
  const firedKeysRef = useRef<Set<string>>(new Set());
  const snoozedUntilRef = useRef<Record<string, number>>({});

  const updateRoute = useCallback((next: PatientRoute) => {
    setRoute(next);
    const nextHash = ROUTE_TO_HASH[next];
    if (window.location.hash.split('?')[0] !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, []);

  // Apply & persist elderly font scale + Dual Theme (Light & Dark) on <html>
  useEffect(() => {
    const htmlEl = document.documentElement;
    htmlEl.classList.remove('tc-text-large', 'tc-text-xlarge');
    if (fontScale === 'large') htmlEl.classList.add('tc-text-large');
    if (fontScale === 'xlarge') htmlEl.classList.add('tc-text-xlarge');
    try {
      localStorage.setItem('tensicare_font_scale', fontScale);
    } catch {
      // Ignore storage write error
    }
  }, [fontScale]);

  useEffect(() => {
    const htmlEl = document.documentElement;
    if (elderlyMode) {
      htmlEl.classList.add('tc-elderly-mode');
    } else {
      htmlEl.classList.remove('tc-elderly-mode');
    }
    try {
      localStorage.setItem('tensicare_elderly_mode', elderlyMode ? '1' : '0');
    } catch {
      // Ignore storage write error
    }
  }, [elderlyMode]);

  useEffect(() => {
    const htmlEl = document.documentElement;
    if (theme === 'dark') {
      htmlEl.classList.add('dark');
    } else {
      htmlEl.classList.remove('dark');
    }
    try {
      localStorage.setItem('tensicare_theme', theme);
    } catch {
      // Ignore storage write error
    }
  }, [theme]);

  // Load public research settings & restore session from HttpOnly cookie on reload
  useEffect(() => {
    let cancelled = false;
    fetch('/api/public/research-info')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.researchSettings) {
          setResearchSettings(data.researchSettings);
        }
      })
      .catch(() => {});

    fetch('/api/auth/session', { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.authenticated && data.role === 'respondent' && data.respondent) {
          setRespondentToken(data.token || 'cookie-session');
          setRespondent(data.respondent);
        } else if (data.authenticated && data.role === 'admin') {
          setAdminToken(data.token || 'cookie-session');
          if (data.admin) {
            setAdminInfo(data.admin);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setSessionChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load & sync medication schedules for consented respondent or Guest Mode
  const refreshSchedules = useCallback(async () => {
    if (!respondentToken || !respondent?.consented) {
      setActiveSchedules(readGuestSchedules());
      setServerTodayDate(getJakartaDateClient());
      return;
    }
    try {
      const headers: Record<string, string> = {};
      if (respondentToken !== 'cookie-session') {
        headers.Authorization = `Bearer ${respondentToken}`;
      }
      const res = await fetch('/api/tracker', {
        credentials: 'include',
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.schedules)) {
          setActiveSchedules(data.schedules);
        }
        if (typeof data.todayDate === 'string' && data.todayDate) {
          setServerTodayDate(data.todayDate);
        }
      }
    } catch {
      // Non-blocking background sync
    }
  }, [respondentToken, respondent?.consented]);

  const handleClearMedicationHint = useCallback(() => {
    setPrefillAlarmMed(undefined);
  }, []);

  const handleSchedulesSynced = useCallback(
    (schedules: MedicationSchedule[], todayDate?: string) => {
      setActiveSchedules(schedules);
      if (todayDate) {
        setServerTodayDate(todayDate);
      }
    },
    []
  );

  useEffect(() => {
    refreshSchedules();
  }, [refreshSchedules, route]);

  // 10-second Alarm Polling Loop + Tab Visibility Wake Check
  useEffect(() => {
    if (activeSchedules.length === 0) return;

    const checkAlarms = () => {
      const localToday = getTodayLocalDate();
      const effectiveToday = serverTodayDate || getTodayJakartaDate();
      const hhmm = getCurrentHHMM();
      const nowMs = Date.now();

      for (const sch of activeSchedules) {
        if (!sch.enabled) continue;
        if (
          sch.lastTakenDate === effectiveToday ||
          sch.lastTakenDate === localToday
        ) {
          continue;
        }

        const chosenSound = sch.soundId || getSavedAlarmSound();
        const snoozeTs = snoozedUntilRef.current[sch.id];
        if (snoozeTs) {
          if (nowMs >= snoozeTs) {
            delete snoozedUntilRef.current[sch.id];
            setRingingAlarm(sch);
            playMedicationChime(chosenSound);
            triggerBrowserMedicationNotification(
              `Waktunya Minum Obat: ${sch.drugName}`,
              `${sch.doseLabel} · ${sch.mealRule}`,
              `tensicare-alarm-${sch.id}`
            );
            break;
          }
          continue;
        }

        const fireKey = `${sch.id}_${effectiveToday}_${sch.timeOfDay}`;
        if (sch.timeOfDay === hhmm && !firedKeysRef.current.has(fireKey)) {
          firedKeysRef.current.add(fireKey);
          setRingingAlarm(sch);
          playMedicationChime(chosenSound);
          triggerBrowserMedicationNotification(
            `Waktunya Minum Obat: ${sch.drugName}`,
            `${sch.doseLabel} · ${sch.mealRule}`,
            `tensicare-alarm-${sch.id}`
          );
          break;
        }
      }
    };

    checkAlarms();
    const timer = window.setInterval(checkAlarms, 10000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkAlarms();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [activeSchedules, serverTodayDate]);

  // Keep ringingAlarm synchronized if schedule was taken, disabled, updated, or deleted from Pantau Obat
  useEffect(() => {
    if (!ringingAlarm) return;
    const latest = activeSchedules.find((s) => s.id === ringingAlarm.id);
    const localToday = getTodayLocalDate();
    const effectiveToday = serverTodayDate || getTodayJakartaDate();
    if (
      !latest ||
      !latest.enabled ||
      latest.lastTakenDate === effectiveToday ||
      latest.lastTakenDate === localToday
    ) {
      setRingingAlarm(null);
      return;
    }
    if (
      latest.soundId !== ringingAlarm.soundId ||
      latest.timeOfDay !== ringingAlarm.timeOfDay ||
      latest.drugName !== ringingAlarm.drugName ||
      latest.doseLabel !== ringingAlarm.doseLabel ||
      latest.mealRule !== ringingAlarm.mealRule
    ) {
      setRingingAlarm(latest);
    }
  }, [activeSchedules, ringingAlarm, serverTodayDate]);

  const handleConfirmAlarmTaken = async (schedule: MedicationSchedule) => {
    stopMedicationChime();
    setRingingAlarm(null);
    delete snoozedUntilRef.current[schedule.id];
    const optimisticToday = serverTodayDate || getTodayJakartaDate();

    if (!respondentToken || !respondent?.consented) {
      const next = readGuestSchedules().map((s) => {
        if (s.id !== schedule.id) return s;
        const hist = new Set(Array.isArray(s.takenHistoryDates) ? s.takenHistoryDates : []);
        hist.add(optimisticToday);
        return { ...s, lastTakenDate: optimisticToday, takenHistoryDates: Array.from(hist) };
      });
      writeGuestSchedules(next);
      setActiveSchedules(next);
      setAlarmSyncTick((t) => t + 1);
      return;
    }

    setActiveSchedules((prev) =>
      prev.map((s) => (s.id === schedule.id ? { ...s, lastTakenDate: optimisticToday } : s))
    );
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'TENSI-CARE',
      };
      if (respondentToken !== 'cookie-session') {
        headers.Authorization = `Bearer ${respondentToken}`;
      }
      const res = await fetch(`/api/tracker/schedules/${schedule.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          markTakenToday: true,
        }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.schedule) {
          setActiveSchedules((prev) =>
            prev.map((s) => (s.id === schedule.id ? data.schedule : s))
          );
        }
        if (typeof data?.todayDate === 'string' && data.todayDate) {
          setServerTodayDate(data.todayDate);
        }
        await refreshSchedules();
        setAlarmSyncTick((t) => t + 1);
      } else {
        await refreshSchedules();
      }
    } catch {
      await refreshSchedules();
    }
  };

  const handleSnoozeAlarm = (schedule: MedicationSchedule) => {
    stopMedicationChime();
    snoozedUntilRef.current[schedule.id] = Date.now() + 10 * 60 * 1000;
    setRingingAlarm(null);
  };

  // Sync browser back/forward hash changes (preserving ?code= on QR links)
  useEffect(() => {
    const onHashChange = () => {
      const parsedLoc = parseLocationRouteAndCode();
      if (parsedLoc.code) {
        setPrefilledLoginCode(parsedLoc.code);
      }
      setPortalSection(parsedLoc.portalSection);
      setRequestedPatientId(parsedLoc.requestedPatientId);
      const target = parsedLoc.route;
      if (parsedLoc.portalSection && !respondentToken && parsedLoc.requestedPatientId) {
        updateRoute('login');
        return;
      }
      if (PROTECTED_ROUTES.has(target)) {
        if (!respondentToken || !respondent) {
          setIntendedRoute(target);
          updateRoute('login');
          return;
        }
        if (!respondent.consented) {
          setIntendedRoute(target);
          updateRoute('consent');
          return;
        }
      }
      if (target === 'admin' && !adminToken) {
        updateRoute('admin-login');
        return;
      }
      setRoute(target);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [respondentToken, respondent, adminToken, updateRoute]);

  // Enforce guard after session restoration completes
  useEffect(() => {
    if (!sessionChecked) return;
    if (PROTECTED_ROUTES.has(route) && (!respondentToken || !respondent)) {
      setIntendedRoute(route);
      updateRoute('login');
    } else if (PROTECTED_ROUTES.has(route) && respondent && !respondent.consented) {
      setIntendedRoute(route);
      updateRoute('consent');
    } else if (route === 'admin' && !adminToken) {
      updateRoute('admin-login');
    }
  }, [sessionChecked, route, respondentToken, respondent, adminToken, updateRoute]);

  // Modal Escape handling & focus restoration
  useEffect(() => {
    if (infoModal) {
      lastFocusRef.current = document.activeElement as HTMLElement | null;
      setTimeout(() => modalCloseBtnRef.current?.focus(), 0);
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setInfoModal(null);
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
      };
    } else if (lastFocusRef.current) {
      lastFocusRef.current.focus();
      lastFocusRef.current = null;
    }
  }, [infoModal]);

  const navigateWithGate = (target: PatientRoute) => {
    if (PROTECTED_ROUTES.has(target)) {
      if (!respondentToken || !respondent) {
        setIntendedRoute(target);
        updateRoute('login');
        return;
      }
      if (!respondent.consented) {
        setIntendedRoute(target);
        updateRoute('consent');
        return;
      }
    }
    if (target === 'admin' && !adminToken) {
      updateRoute('admin-login');
      return;
    }
    updateRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAlarmForMed = (medName: string) => {
    setPrefillAlarmMed(medName);
    navigateWithGate('tracker');
  };

  const syncGuestTrackerData = useCallback(async (tokenValue: string) => {
    const guestLogs = readGuestBpLogs();
    const guestSchedules = readGuestSchedules();
    if (guestLogs.length === 0 && guestSchedules.length === 0) return;

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'TENSI-CARE',
      };
      if (tokenValue && tokenValue !== 'cookie-session') {
        headers.Authorization = `Bearer ${tokenValue}`;
      }
      const res = await fetch('/api/tracker/sync-guest', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          bpLogs: guestLogs.map((l) => ({
            systolic: l.systolic,
            diastolic: l.diastolic,
            pulse: l.pulse,
            period: l.period,
            notes: l.notes,
            createdAt: l.createdAt,
          })),
          schedules: guestSchedules.map((s) => ({
            drugName: s.drugName,
            doseLabel: s.doseLabel,
            timeOfDay: s.timeOfDay,
            mealRule: s.mealRule,
            soundId: s.soundId,
            enabled: s.enabled,
          })),
        }),
      });
      if (res.ok) {
        const result = await res.json();
        writeGuestBpLogs([]);
        writeGuestSchedules([]);
        if ((result.importedBpCount || 0) > 0 || (result.importedScheduleCount || 0) > 0) {
          setSyncBanner(
            `${result.importedBpCount || 0} catatan tensi dan ${result.importedScheduleCount || 0} jadwal obat dari mode tamu telah disinkronkan ke akun Anda.`
          );
          setAlarmSyncTick((t) => t + 1);
        }
      }
    } catch {
      // Non-blocking sync; guest storage preserved for retry
    }
  }, []);

  const handleRespondentLogin = (token: string, resp: RespondentSession) => {
    setRespondentToken(token);
    setRespondent(resp);
    setPrefilledLoginCode('');
    if (!resp.consented) {
      updateRoute('consent');
    } else {
      void syncGuestTrackerData(token);
      if (intendedRoute && intendedRoute !== 'login' && intendedRoute !== 'consent') {
        const dest = intendedRoute;
        setIntendedRoute(null);
        updateRoute(dest);
      } else {
        setPortalSection('dashboard');
        setRequestedPatientId(null);
        window.history.replaceState(null, '', '#/dasbor');
      }
    }
  };

  const handleConsentAccepted = (updated: RespondentSession) => {
    setRespondent(updated);
    if (respondentToken) {
      void syncGuestTrackerData(respondentToken);
    }
    if (intendedRoute && intendedRoute !== 'login' && intendedRoute !== 'consent') {
      const dest = intendedRoute;
      setIntendedRoute(null);
      updateRoute(dest);
    } else {
      setPortalSection('dashboard');
      setRequestedPatientId(null);
      window.history.replaceState(null, '', '#/dasbor');
    }
  };

  const handleLogoutRespondent = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'X-Requested-With': 'TENSI-CARE',
          ...(respondentToken ? { Authorization: `Bearer ${respondentToken}` } : {}),
        },
      });
    } catch {
      // Non-blocking logout cleanup
    }
    setRespondentToken(null);
    setRespondent(null);
    setIntendedRoute(null);
    setPortalSection(null);
    setRequestedPatientId(null);
    setActiveSchedules([]);
    setRingingAlarm(null);
    updateRoute('home');
  };

  const handleLogoutAdmin = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'X-Requested-With': 'TENSI-CARE',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
        },
      });
    } catch {
      // Non-blocking logout cleanup
    }
    setAdminToken(null);
    updateRoute('home');
  };

  if (route === 'admin-login') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <AdminLoginPage
          onAdminLoginSuccess={(token, info) => {
            setAdminToken(token);
            if (info) setAdminInfo(info);
            updateRoute('admin');
          }}
          onBackHome={() => updateRoute('home')}
        />
      </Suspense>
    );
  }

  if (route === 'admin') {
    if (!adminToken) {
      return (
        <Suspense fallback={<RouteFallback />}>
          <AdminLoginPage
            onAdminLoginSuccess={(token, info) => {
              setAdminToken(token);
              if (info) setAdminInfo(info);
              updateRoute('admin');
            }}
            onBackHome={() => updateRoute('home')}
          />
        </Suspense>
      );
    }
    return (
      <Suspense fallback={<RouteFallback />}>
        <AdminPortalPage
          token={adminToken}
          adminInfo={adminInfo}
          onProfileUpdated={(name, email) =>
            setAdminInfo((prev) => ({ ...prev, name, email }))
          }
          onLogout={handleLogoutAdmin}
          onGoHome={() => updateRoute('home')}
          theme={theme}
          onChangeTheme={setTheme}
          fontScale={fontScale}
          onChangeFontScale={setFontScale}
          elderlyMode={elderlyMode}
          onToggleElderlyMode={handleToggleElderlyMode}
        />
      </Suspense>
    );
  }

  // Logged-in Patient Portal Shell (left collapsible sidebar, My WDH style)
  if (respondentToken && respondent && respondent.consented && portalSection) {
    return (
      <>
        <Suspense fallback={<RouteFallback />}>
          <PatientPortalPage
            token={respondentToken}
            respondent={respondent}
            initialSection={portalSection}
            requestedPatientId={requestedPatientId}
            onSectionChange={(sec) => {
              setPortalSection(sec);
              setRequestedPatientId(null);
              const nextHash = PATIENT_SECTION_TO_HASH[sec];
              if (window.location.hash.split('?')[0] !== nextHash) {
                window.history.replaceState(null, '', nextHash);
              }
            }}
            onProfileUpdated={(name, email) =>
              setRespondent((prev) =>
                prev ? { ...prev, fullName: name, label: name, email } : prev
              )
            }
            onLogout={handleLogoutRespondent}
            onGoHome={() => {
              setPortalSection(null);
              setRequestedPatientId(null);
              updateRoute('home');
            }}
            theme={theme}
            onChangeTheme={setTheme}
            fontScale={fontScale}
            onChangeFontScale={setFontScale}
            elderlyMode={elderlyMode}
            onToggleElderlyMode={handleToggleElderlyMode}
            prefillAlarmMed={prefillAlarmMed}
            onClearMedicationHint={handleClearMedicationHint}
            onSchedulesSynced={handleSchedulesSynced}
            externalSyncTick={alarmSyncTick}
            onOpenAlarmForMed={(medName) => {
              setPrefillAlarmMed(medName);
              setPortalSection('tracker');
              window.history.replaceState(null, '', '#/pantau-obat');
            }}
          />
        </Suspense>

        {/* Active Medication Alarm Ring Banner */}
        {ringingAlarm && (
          <div
            role="alertdialog"
            aria-labelledby="active-alarm-title-portal"
            className="fixed bottom-6 right-4 left-4 md:left-auto md:w-[420px] z-50 rounded-3xl bg-[#2F3A55] dark:bg-[#161E2E] text-[#F5F6F3] p-5 border-2 border-[#DCE6F7]/40 shadow-[0_24px_60px_-15px_rgba(12,18,32,0.65)] space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-2xl bg-[#8DA5D1] text-[#0E1420] flex items-center justify-center shrink-0">
                  <BellRing className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#DCE6F7]">
                    Waktunya Minum Obat · {ringingAlarm.timeOfDay} WIB
                  </p>
                  <h2 id="active-alarm-title-portal" className="text-lg font-bold leading-snug">
                    {ringingAlarm.drugName} ({ringingAlarm.doseLabel})
                  </h2>
                  <p className="text-xs text-[#E7E2DE]/90 mt-0.5">{ringingAlarm.mealRule}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopMedicationChime();
                  setRingingAlarm(null);
                }}
                aria-label="Tutup pengingat"
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleConfirmAlarmTaken(ringingAlarm)}
                className="flex-1 min-h-[42px] px-4 rounded-xl bg-[#F5F6F3] hover:bg-white text-[#2F3A55] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Sudah Diminum
              </button>
              <button
                type="button"
                onClick={() => handleSnoozeAlarm(ringingAlarm)}
                className="min-h-[42px] px-4 rounded-xl bg-white/12 hover:bg-white/22 text-[#F5F6F3] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Clock className="w-4 h-4" />
                Tunda 10 Mnt
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <PatientLayout
        activeRoute={route}
        onNavigate={navigateWithGate}
        respondent={respondent}
        onLogoutRespondent={handleLogoutRespondent}
        onOpenInfoModal={(topic) => setInfoModal(topic)}
        fontScale={fontScale}
        onChangeFontScale={setFontScale}
        theme={theme}
        onChangeTheme={setTheme}
        elderlyMode={elderlyMode}
        onToggleElderlyMode={handleToggleElderlyMode}
      >
        <Suspense fallback={<RouteFallback />}>
          {route === 'home' && (
            <HomePage
              onNavigate={navigateWithGate}
              onOpenAbout={() => setInfoModal('about')}
              respondent={respondent}
              elderlyMode={elderlyMode}
              onToggleElderlyMode={handleToggleElderlyMode}
            />
          )}

          {route === 'login' && (
            <LoginPage
              onLoginSuccess={handleRespondentLogin}
              onGoAdminLogin={() => updateRoute('admin-login')}
              onExploreGuest={() => navigateWithGate('education')}
              initialCode={prefilledLoginCode}
              researchSettings={researchSettings}
            />
          )}

          {route === 'consent' && respondentToken && respondent && (
            <ConsentPage
              token={respondentToken}
              respondentCode={respondent.code}
              onConsentAccepted={handleConsentAccepted}
              onExit={handleLogoutRespondent}
              researchSettings={researchSettings}
            />
          )}

          {route === 'education' && (
            <EducationPage
              token={respondent?.consented ? respondentToken : null}
              onOpenLogin={() => navigateWithGate('login')}
              onOpenSurvey={() => navigateWithGate('survey')}
            />
          )}

          {route === 'medications' && (
            <MedicationCatalogPage
              token={respondent?.consented ? respondentToken : null}
              onOpenAlarmForMed={handleOpenAlarmForMed}
              elderlyMode={elderlyMode}
            />
          )}

          {route === 'tracker' && (
            <MedicationTrackerPage
              token={respondent?.consented ? respondentToken : null}
              respondentCode={respondent?.code || 'Tamu'}
              initialMedicationHint={prefillAlarmMed}
              onClearMedicationHint={handleClearMedicationHint}
              onSchedulesSynced={handleSchedulesSynced}
              externalSyncTick={alarmSyncTick}
              onOpenLogin={() => navigateWithGate('login')}
              elderlyMode={elderlyMode}
              onToggleElderlyMode={handleToggleElderlyMode}
            />
          )}

          {route === 'chat' && respondentToken && respondent?.consented && (
            <ChatbotPage token={respondentToken} respondentCode={respondent.code} />
          )}

          {route === 'survey' && respondentToken && respondent?.consented && (
            <SatisfactionSurveyPage
              token={respondentToken}
              respondentCode={respondent.code}
              onNavigateHome={() => updateRoute('home')}
            />
          )}
        </Suspense>
      </PatientLayout>

      {/* Guest-to-Account Sync Notification Banner */}
      {syncBanner && (
        <div
          role="status"
          className="fixed top-20 right-4 left-4 md:left-auto md:w-[400px] z-50 rounded-2xl bg-[#2F3A55] dark:bg-[#1E293D] text-[#F5F6F3] px-4 py-3 border border-[#DCE6F7]/30 shadow-xl flex items-start justify-between gap-3 text-xs sm:text-sm"
        >
          <span>{syncBanner}</span>
          <button
            type="button"
            onClick={() => setSyncBanner(null)}
            aria-label="Tutup pemberitahuan sinkronisasi"
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Active Medication Alarm Ring Banner */}
      {ringingAlarm && (
        <div
          role="alertdialog"
          aria-labelledby="active-alarm-title"
          className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:w-[420px] z-50 rounded-3xl bg-[#2F3A55] dark:bg-[#161E2E] text-[#F5F6F3] p-5 border-2 border-[#DCE6F7]/40 shadow-[0_24px_60px_-15px_rgba(12,18,32,0.65)] space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-2xl bg-[#8DA5D1] text-[#0E1420] flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#DCE6F7]">
                  Waktunya Minum Obat · {ringingAlarm.timeOfDay} WIB
                </p>
                <h2 id="active-alarm-title" className="text-lg font-bold text-white leading-snug">
                  {ringingAlarm.drugName} ({ringingAlarm.doseLabel})
                </h2>
                <p className="text-xs text-[#E7E2DE]/90 mt-0.5">{ringingAlarm.mealRule}</p>
                <p className="text-[0.6875rem] text-[#DCE6F7]/85 mt-1 leading-snug">
                  Jika terlewat lama mendekati jadwal berikutnya, JANGAN menggandakan dosis.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                stopMedicationChime();
                setRingingAlarm(null);
              }}
              aria-label="Tutup pengingat"
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleConfirmAlarmTaken(ringingAlarm)}
              className="flex-1 min-h-[42px] px-4 rounded-xl bg-[#F5F6F3] hover:bg-white text-[#2F3A55] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Sudah Diminum</span>
            </button>
            <button
              type="button"
              onClick={() => playMedicationChime(ringingAlarm.soundId || getSavedAlarmSound())}
              aria-label="Putar ulang bunyi alarm"
              className="min-h-[42px] px-3 rounded-xl bg-white/12 hover:bg-white/22 text-[#F5F6F3] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bunyikan</span>
            </button>
            <button
              type="button"
              onClick={() => handleSnoozeAlarm(ringingAlarm)}
              className="min-h-[42px] px-4 rounded-xl bg-white/12 hover:bg-white/22 text-[#F5F6F3] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tunda 10 Mnt</span>
            </button>
          </div>
        </div>
      )}

      {/* Informational Modal for Tentang Kami / Bantuan / Kebijakan Privasi */}
      {infoModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="info-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/45 dark:bg-black/70 backdrop-blur-xs"
          onClick={() => setInfoModal(null)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#161E2E] rounded-3xl p-6 sm:p-8 shadow-[0_24px_60px_-15px_rgba(47,58,85,0.28)] border border-[#2F3A55]/10 dark:border-white/12 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h2
                id="info-modal-title"
                className="text-xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]"
              >
                {INFO_TOPICS[infoModal].title}
              </h2>
              <button
                ref={modalCloseBtnRef}
                type="button"
                onClick={() => setInfoModal(null)}
                className="w-11 h-11 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#25334C] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center cursor-pointer"
                aria-label="Tutup jendela informasi"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-[1rem] leading-relaxed text-[#6E6F73] dark:text-[#A6B2C7]">
              {INFO_TOPICS[infoModal].body.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="w-full min-h-[48px] rounded-2xl bg-[#2F3A55] dark:bg-[#8DA5D1] hover:bg-[#5C6B8A] dark:hover:bg-[#A6BAE0] text-white dark:text-[#0E1420] font-semibold cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
