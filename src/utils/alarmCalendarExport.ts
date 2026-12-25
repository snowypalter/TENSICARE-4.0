import type { MedicationSchedule } from '../types';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatLocalDateStamp(date: Date, hour: number, minute: number): string {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}T${pad2(hour)}${pad2(minute)}00`;
}

function formatUtcTimestamp(date: Date): string {
  return `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`;
}

function buildEventBlock(schedule: MedicationSchedule, now: Date): string {
  const [hourStr, minStr] = schedule.timeOfDay.split(':');
  const hour = Math.min(23, Math.max(0, Number(hourStr) || 7));
  const minute = Math.min(59, Math.max(0, Number(minStr) || 0));

  const startDate = new Date(now);
  startDate.setHours(hour, minute, 0, 0);
  if (startDate.getTime() < now.getTime()) {
    startDate.setDate(startDate.getDate() + 1);
  }

  const endDate = new Date(startDate.getTime() + 10 * 60 * 1000);
  const dtStart = formatLocalDateStamp(startDate, hour, minute);
  const dtEnd = formatLocalDateStamp(endDate, endDate.getHours(), endDate.getMinutes());
  const dtStamp = formatUtcTimestamp(now);

  const summary = escapeIcsText(`Minum Obat: ${schedule.drugName} (${schedule.doseLabel})`);
  const description = escapeIcsText(
    `Pengingat Harian TensiCare — ${schedule.drugName} ${schedule.doseLabel}. Aturan minum: ${schedule.mealRule}. Jangan menghentikan atau mengubah dosis tanpa arahan dokter/apoteker.`
  );

  return [
    'BEGIN:VEVENT',
    `UID:tensicare-${schedule.id}@tensicare.local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${summary}`,
    'END:VALARM',
    'END:VEVENT',
  ].join('\r\n');
}

export function exportSchedulesToCalendarIcs(
  schedules: MedicationSchedule[],
  fileLabel = 'Jadwal_Obat_TensiCare'
): boolean {
  const activeList = schedules.filter((s) => s.enabled);
  const targets = activeList.length > 0 ? activeList : schedules;
  if (targets.length === 0) return false;

  const now = new Date();
  const events = targets.map((sch) => buildEventBlock(sch, now)).join('\r\n');

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TensiCare//Alarm Minum Obat//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Alarm Obat TensiCare',
    events,
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeSlug = fileLabel.replace(/[^a-zA-Z0-9_-]+/g, '_');
  link.href = url;
  link.download = `${safeSlug}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
