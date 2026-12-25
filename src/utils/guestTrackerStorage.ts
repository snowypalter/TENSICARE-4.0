import type { BloodPressureLog, MedicationSchedule } from '../types';

export const GUEST_BP_LOGS_KEY = 'tensicare_guest_bp_logs';
export const GUEST_SCHEDULES_KEY = 'tensicare_guest_schedules';

export function getJakartaDateClient(input: Date | string = new Date()): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  const target = Number.isNaN(date.getTime()) ? new Date() : date;
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(target);
  } catch {
    return target.toISOString().slice(0, 10);
  }
}

export function readGuestBpLogs(): BloodPressureLog[] {
  try {
    const raw = localStorage.getItem(GUEST_BP_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeGuestBpLogs(logs: BloodPressureLog[]): void {
  try {
    localStorage.setItem(GUEST_BP_LOGS_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage quota/access errors
  }
}

export function readGuestSchedules(): MedicationSchedule[] {
  try {
    const raw = localStorage.getItem(GUEST_SCHEDULES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeGuestSchedules(schedules: MedicationSchedule[]): void {
  try {
    localStorage.setItem(GUEST_SCHEDULES_KEY, JSON.stringify(schedules));
  } catch {
    // Ignore storage quota/access errors
  }
}

export function classifyBloodPressureClient(
  systolic: number,
  diastolic: number,
  pulse: number | null
): { classification: string; isAlert: boolean } {
  let classification = 'Optimal';
  let isAlert = false;

  if (systolic >= 180 || diastolic >= 120) {
    classification = 'Krisis Hipertensi (Darurat Medis)';
    isAlert = true;
  } else if (systolic < 90 || diastolic < 60) {
    classification = 'Hipotensi (Tekanan Darah Rendah)';
    isAlert = true;
  } else if (systolic >= 160 || diastolic >= 100) {
    classification = 'Hipertensi Derajat 2–3';
  } else if (systolic >= 140 || diastolic >= 90) {
    classification = 'Hipertensi Derajat 1';
  } else if (systolic >= 130 || diastolic >= 85) {
    classification = 'Normal-Tinggi';
  } else if (systolic >= 120 || diastolic >= 80) {
    classification = 'Normal';
  }

  const pulseAlert = pulse !== null && pulse < 50;
  return {
    classification: pulseAlert
      ? `${classification} · Nadi Lambat (${pulse} bpm)`
      : classification,
    isAlert: isAlert || pulseAlert,
  };
}

export function computeLocalAdherencePct(
  schedules: MedicationSchedule[],
  todayDateWib: string,
  days: number
): number {
  const active = schedules.filter((s) => s.enabled);
  if (active.length === 0) return 0;

  const todayMs = Date.parse(`${todayDateWib}T00:00:00Z`);
  if (Number.isNaN(todayMs)) return 0;

  let expectedSum = 0;
  let takenSum = 0;

  for (const s of active) {
    const createdStr = getJakartaDateClient(s.createdAt || todayDateWib);
    const createdMs = Date.parse(`${createdStr}T00:00:00Z`);
    const daysSinceCreate = Number.isNaN(createdMs)
      ? 1
      : Math.max(1, Math.floor((todayMs - createdMs) / 86400000) + 1);
    const windowDays = Math.min(days, daysSinceCreate);
    const windowStartMs = todayMs - (windowDays - 1) * 86400000;

    const dateSet = new Set(Array.isArray(s.takenHistoryDates) ? s.takenHistoryDates : []);
    if (s.lastTakenDate) {
      dateSet.add(s.lastTakenDate);
    }

    let takenInWindow = 0;
    for (const dStr of dateSet) {
      const dMs = Date.parse(`${dStr}T00:00:00Z`);
      if (!Number.isNaN(dMs) && dMs >= windowStartMs && dMs <= todayMs) {
        takenInWindow += 1;
      }
    }

    expectedSum += windowDays;
    takenSum += Math.min(windowDays, takenInWindow);
  }

  if (expectedSum === 0) return 0;
  return Math.min(100, Math.round((takenSum / expectedSum) * 100));
}
