import { describe, expect, it } from 'vitest';
import {
  buildShareWhatsappUrl,
  buildTrackerWhatsappSummary,
  classifySchedulePeriod,
  groupSchedulesByPeriod,
} from '../src/utils/whatsappHelper';
import { buildMissedDoseDecisionSteps } from '../src/data/missedDoseGuidance';
import { ALARM_SOUND_OPTIONS, isValidAlarmSoundId } from '../src/utils/alarmAudio';
import { ALARM_SOUND_IDS } from '../server/validators/schemas';
import type { BloodPressureLog, MedicationSchedule } from '../src/types';

describe('TensiCare Elderly, Schedule Grouping & WhatsApp Helpers', () => {
  const sampleSchedules: MedicationSchedule[] = [
    {
      id: 's-night',
      respondentId: null,
      respondentCode: 'HTN-001',
      drugName: 'Simvastatin',
      doseLabel: '10 mg',
      timeOfDay: '20:30',
      mealRule: 'Malam sebelum tidur',
      enabled: true,
      lastTakenDate: null,
      createdAt: '2026-12-18T00:00:00.000Z',
    },
    {
      id: 's-morning',
      respondentId: null,
      respondentCode: 'HTN-001',
      drugName: 'Amlodipine',
      doseLabel: '5 mg',
      timeOfDay: '07:00',
      mealRule: 'Pagi sesudah sarapan',
      enabled: true,
      lastTakenDate: '2026-12-18',
      createdAt: '2026-12-18T00:00:00.000Z',
    },
    {
      id: 's-noon',
      respondentId: null,
      respondentCode: 'HTN-001',
      drugName: 'Captopril',
      doseLabel: '25 mg',
      timeOfDay: '13:15',
      mealRule: '1 jam sebelum makan',
      enabled: true,
      lastTakenDate: null,
      createdAt: '2026-12-18T00:00:00.000Z',
    },
  ];

  it('classifies and groups medication schedules into Pagi, Siang, and Malam', () => {
    expect(classifySchedulePeriod('06:30')).toBe('pagi');
    expect(classifySchedulePeriod('10:59')).toBe('pagi');
    expect(classifySchedulePeriod('11:00')).toBe('siang');
    expect(classifySchedulePeriod('16:45')).toBe('siang');
    expect(classifySchedulePeriod('17:00')).toBe('malam');
    expect(classifySchedulePeriod('02:30')).toBe('malam');

    const grouped = groupSchedulesByPeriod(sampleSchedules);
    expect(grouped.pagi.map((s) => s.drugName)).toEqual(['Amlodipine']);
    expect(grouped.siang.map((s) => s.drugName)).toEqual(['Captopril']);
    expect(grouped.malam.map((s) => s.drugName)).toEqual(['Simvastatin']);
  });

  it('builds structured WhatsApp summary with alert notice and Pagi/Siang/Malam checklist', () => {
    const bpLogs: BloodPressureLog[] = [
      {
        id: 'bp-1',
        respondentId: null,
        respondentCode: 'HTN-001',
        systolic: 184,
        diastolic: 112,
        pulse: 88,
        period: 'Pagi',
        notes: '',
        classification: 'Krisis Hipertensi',
        isAlert: true,
        createdAt: '2026-12-18T01:00:00.000Z',
      },
    ];

    const summary = buildTrackerWhatsappSummary({
      respondentCode: 'HTN-001',
      caregiverName: 'Ibu Sari',
      todayDate: '2026-12-18',
      adherence7dPct: 86,
      schedules: sampleSchedules,
      bpLogs,
    });

    expect(summary).toContain('Halo Ibu Sari');
    expect(summary).toContain('184/112 mmHg');
    expect(summary).toContain('PERHATIAN');
    expect(summary).toContain('Pagi (07:00 WIB): Amlodipine (5 mg) [Sudah diminum]');
    expect(summary).toContain('Siang (13:15 WIB): Captopril (25 mg) [Belum diminum]');
    expect(summary).toContain('Malam (20:30 WIB): Simvastatin (10 mg) [Belum diminum]');
    expect(summary).toContain('JANGAN menggandakan 2 dosis');

    const withPhone = buildShareWhatsappUrl(summary, '0812-3456-7890');
    expect(withPhone.startsWith('https://wa.me/6281234567890?text=')).toBe(true);

    const genericShare = buildShareWhatsappUrl(summary, '');
    expect(genericShare.startsWith('https://wa.me/?text=')).toBe(true);
  });

  it('provides safe pharmacist missed-dose decision steps for both scenarios', () => {
    const stillFar = buildMissedDoseDecisionSteps('ccb', 'still-far');
    expect(stillFar.statusBadge).toBe('Segera Minum 1 Dosis');
    expect(stillFar.neverDo).toContain('JANGAN PERNAH minum 2 dosis');
    expect(stillFar.speakableSummary).toContain('CCB');

    const nearNext = buildMissedDoseDecisionSteps('diuretic', 'near-next');
    expect(nearNext.statusBadge).toBe('Lewati Dosis yang Terlupa');
    expect(nearNext.headline).toContain('tidur tidak terganggu');
    expect(nearNext.whatsappText).toContain('Panduan Aman Lupa Minum Obat');
  });

  it('supports extended alarm ringtones including ring-bell and bird-song aligned with server schema', () => {
    const optionIds = ALARM_SOUND_OPTIONS.map((opt) => opt.id);
    expect(optionIds).toContain('ring-bell');
    expect(optionIds).toContain('bird-song');
    expect(optionIds).toContain('temple-gong');
    expect(optionIds).toContain('music-box');
    expect(optionIds).toContain('digital-beep');
    expect(optionIds).toContain('piano-calm');
    expect(new Set(optionIds).size).toBe(optionIds.length);
    expect(optionIds).toEqual([...ALARM_SOUND_IDS]);

    for (const opt of ALARM_SOUND_OPTIONS) {
      expect(isValidAlarmSoundId(opt.id)).toBe(true);
      expect(opt.label.trim().length).toBeGreaterThan(2);
      expect(opt.description.trim().length).toBeGreaterThan(10);
    }
    expect(isValidAlarmSoundId('unknown-tone')).toBe(false);
  });
});
