import type { BloodPressureLog, MedicationSchedule } from '../types';

export function buildSafeWhatsappUrl(rawPhone?: string | null, prefillText?: string): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 16) return null;
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const query = prefillText ? `?text=${encodeURIComponent(prefillText)}` : '';
  return `https://wa.me/${normalized}${query}`;
}

export function buildShareWhatsappUrl(prefillText: string, rawPhone?: string | null): string {
  const direct = buildSafeWhatsappUrl(rawPhone, prefillText);
  if (direct) return direct;
  return `https://wa.me/?text=${encodeURIComponent(prefillText)}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      textarea.remove();
      return copied;
    } catch {
      return false;
    }
  }
  return false;
}

export type SchedulePeriodSlot = 'pagi' | 'siang' | 'malam';

export function classifySchedulePeriod(timeOfDay: string): SchedulePeriodSlot {
  const match = timeOfDay.trim().match(/^(\d{1,2}):(\d{2})/);
  const hour = match ? Number(match[1]) : 7;
  if (hour >= 4 && hour < 11) return 'pagi';
  if (hour >= 11 && hour < 17) return 'siang';
  return 'malam';
}

export function groupSchedulesByPeriod(schedules: MedicationSchedule[]): {
  pagi: MedicationSchedule[];
  siang: MedicationSchedule[];
  malam: MedicationSchedule[];
} {
  const pagi: MedicationSchedule[] = [];
  const siang: MedicationSchedule[] = [];
  const malam: MedicationSchedule[] = [];

  const sorted = [...schedules].sort((a, b) => a.timeOfDay.localeCompare(b.timeOfDay));
  for (const sched of sorted) {
    const slot = classifySchedulePeriod(sched.timeOfDay);
    if (slot === 'pagi') pagi.push(sched);
    else if (slot === 'siang') siang.push(sched);
    else malam.push(sched);
  }
  return { pagi, siang, malam };
}

export function buildTrackerWhatsappSummary(params: {
  respondentCode?: string;
  caregiverName?: string;
  todayDate: string;
  adherence7dPct: number;
  schedules: MedicationSchedule[];
  bpLogs: BloodPressureLog[];
}): string {
  const grouped = groupSchedulesByPeriod(params.schedules);
  const latestBp = params.bpLogs[0] || null;
  const headerName = params.respondentCode ? `Peserta ${params.respondentCode}` : 'Pasien TensiCare';
  const greeting = params.caregiverName?.trim()
    ? `Halo ${params.caregiverName.trim()}, ini pembaruan TensiCare untuk ${headerName} (${params.todayDate}):`
    : `Ringkasan Pemantauan TensiCare — ${headerName} (${params.todayDate}):`;

  const lines: string[] = [greeting, ''];

  if (latestBp) {
    lines.push(
      `Tekanan Darah Terakhir: ${latestBp.systolic}/${latestBp.diastolic} mmHg (${latestBp.classification})${
        latestBp.pulse ? `, Nadi ${latestBp.pulse} bpm` : ''
      }`
    );
    if (latestBp.isAlert) {
      lines.push(
        'PERHATIAN: Nilai tekanan darah masuk kategori tinggi/peringatan. Mohon pantau kondisi pasien & hubungi dokter bila ada keluhan.'
      );
    }
  } else {
    lines.push('Tekanan Darah Terakhir: Belum ada catatan hari ini.');
  }

  lines.push('');
  lines.push('Jadwal Obat Harian (Pagi · Siang · Malam):');

  const formatSlot = (label: string, items: MedicationSchedule[]) => {
    if (items.length === 0) {
      lines.push(`- ${label}: Tidak ada jadwal`);
      return;
    }
    for (const s of items) {
      const taken = s.lastTakenDate === params.todayDate;
      lines.push(
        `- ${label} (${s.timeOfDay} WIB): ${s.drugName} (${s.doseLabel}) [${
          taken ? 'Sudah diminum' : 'Belum diminum'
        }]`
      );
    }
  };

  formatSlot('Pagi', grouped.pagi);
  formatSlot('Siang', grouped.siang);
  formatSlot('Malam', grouped.malam);

  if (params.schedules.some((s) => s.enabled)) {
    lines.push('');
    lines.push(`Kepatuhan 7 hari terakhir: ${params.adherence7dPct}%`);
  }

  lines.push('');
  lines.push(
    'Catatan aman: Bila lupa minum obat dan sudah mendekati jadwal berikutnya, JANGAN menggandakan 2 dosis sekaligus.'
  );
  return lines.join('\n');
}

export function extractRespondentCodeFromQr(rawPayload: string): string | null {
  const trimmed = rawPayload.trim();
  if (!trimmed) return null;

  // Check if payload is a URL containing ?code=... or hash ?code=...
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const url = new URL(trimmed);
      const qCode = url.searchParams.get('code');
      if (qCode) return qCode.trim().toUpperCase();
      const hashQueryIdx = url.hash.indexOf('?');
      if (hashQueryIdx !== -1) {
        const hp = new URLSearchParams(url.hash.slice(hashQueryIdx + 1));
        const hCode = hp.get('code');
        if (hCode) return hCode.trim().toUpperCase();
      }
    }
  } catch {
    // Fallback to regex extraction below
  }

  const queryMatch = trimmed.match(/[?&#]code=([A-Z0-9-]{3,32})/i);
  if (queryMatch?.[1]) {
    return queryMatch[1].trim().toUpperCase();
  }

  const directMatch = trimmed.match(/\b([A-Z]{1,6}-\d{2,5}|TC-[A-Z0-9]{4,10}|R-\d{3,})\b/i);
  if (directMatch?.[1]) {
    return directMatch[1].trim().toUpperCase();
  }

  // Fallback sanitized uppercase token if short alphanumeric
  if (/^[A-Z0-9-]{3,20}$/i.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  return null;
}
