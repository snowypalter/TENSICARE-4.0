import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Coffee,
  ShieldAlert,
  Utensils,
} from 'lucide-react';
import { classifyBloodPressureClient } from '../utils/guestTrackerStorage';

/**
 * Side-by-side functional illustration preventing accidental double-dosing.
 */
export const MissedDoseVisualDiagram: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div
      aria-label="Diagram perbandingan langkah aman jika lupa minum obat"
      className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 ${compact ? '' : 'pt-0.5'}`}
    >
      <div className="rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/14 dark:border-[#8DA5D1]/25 p-3 flex items-center gap-3">
        <svg
          viewBox="0 0 56 56"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <circle cx="28" cy="28" r="25" className="fill-white dark:fill-[#161E2E] stroke-[#2F3A55] dark:stroke-[#8DA5D1]" strokeWidth="2" />
          <ellipse cx="26" cy="29" rx="11" ry="7" transform="rotate(-22 26 29)" className="fill-[#2F3A55] dark:fill-[#8DA5D1]" />
          <line x1="21" y1="26" x2="31" y2="32" className="stroke-white dark:stroke-[#0E1420]" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="41" cy="15" r="8" className="fill-[#2F3A55] dark:fill-[#DCE6F7]" />
          <path d="M37.5 15.2l2.3 2.3 4.5-4.7" fill="none" className="stroke-white dark:stroke-[#0E1420]" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs sm:text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Minum 1 Tablet Saja
          </p>
          <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-snug">
            Jika baru terlewat dan jadwal berikutnya masih jauh.
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-[#2F3A55] dark:bg-[#0E1420] text-[#F5F6F3] border border-[#2F3A55] dark:border-[#8DA5D1]/35 p-3 flex items-center gap-3">
        <svg
          viewBox="0 0 56 56"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <circle cx="28" cy="28" r="25" className="fill-white/10 stroke-[#DCE6F7]" strokeWidth="2" />
          <ellipse cx="22" cy="24" rx="8.5" ry="5.5" transform="rotate(-20 22 24)" className="fill-[#DCE6F7]/85" />
          <ellipse cx="34" cy="33" rx="8.5" ry="5.5" transform="rotate(-20 34 33)" className="fill-[#DCE6F7]/85" />
          <line x1="13" y1="43" x2="43" y2="13" className="stroke-[#FFE6E6]" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs sm:text-sm font-bold text-white">
            Jangan 2 Tablet Sekaligus
          </p>
          <p className="text-[0.6875rem] text-[#E7E2DE]/90 leading-snug">
            Bila dekat jadwal berikut, lewati dosis yang terlupa.
          </p>
        </div>
      </div>
    </div>
  );
};

/**
 * 4-step micro visual checklist for accurate Home Blood Pressure Monitoring (HBPM).
 */
export const BpMeasureStepsStrip: React.FC = () => {
  const steps = [
    {
      title: 'Duduk Tegak',
      desc: 'Bersandar tenang',
      svg: (
        <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
          <path d="M12 10v16h12" fill="none" className="stroke-[#2F3A55] dark:stroke-[#DCE6F7]" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="21" cy="11" r="3" className="fill-[#5C6B8A] dark:fill-[#8DA5D1]" />
          <path d="M19 15l2 8h6l3 7" fill="none" className="stroke-[#2F3A55] dark:stroke-[#EBF0F7]" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      title: 'Kaki Menapak',
      desc: 'Tidak disilangkan',
      svg: (
        <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
          <path d="M15 11v15M25 11v15" fill="none" className="stroke-[#2F3A55] dark:stroke-[#EBF0F7]" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 26h6M22 26h6" fill="none" className="stroke-[#5C6B8A] dark:stroke-[#8DA5D1]" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="8" y1="30" x2="32" y2="30" className="stroke-[#2F3A55]/45 dark:stroke-[#8DA5D1]/50" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      title: 'Sejajar Jantung',
      desc: 'Manset di lengan atas',
      svg: (
        <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
          <path d="M13 17c0-2.5 2-4.5 4.5-4.5 1.3 0 2.5.6 3.2 1.6.7-1 1.9-1.6 3.2-1.6 2.5 0 4.5 2 4.5 4.5 0 4.6-7.7 9-7.7 9s-7.7-4.4-7.7-9z" className="fill-[#5C6B8A]/30 dark:fill-[#8DA5D1]/30 stroke-[#2F3A55] dark:stroke-[#8DA5D1]" strokeWidth="1.8" />
          <line x1="8" y1="20" x2="32" y2="20" strokeDasharray="3 2" className="stroke-[#2F3A55] dark:stroke-[#DCE6F7]" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      title: 'Diam 5 Menit',
      desc: 'Sebelum mulai ukur',
      svg: (
        <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
          <circle cx="20" cy="20" r="11" fill="none" className="stroke-[#2F3A55] dark:stroke-[#DCE6F7]" strokeWidth="2.2" />
          <path d="M20 14v6l4 3" fill="none" className="stroke-[#5C6B8A] dark:stroke-[#8DA5D1]" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
  ];

  return (
    <div
      aria-label="4 langkah posisi benar saat mengukur tensi"
      className="grid grid-cols-2 sm:grid-cols-4 gap-2"
    >
      {steps.map((step) => (
        <div
          key={step.title}
          className="rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#9EB5DD]/15 px-2.5 py-2 flex items-center gap-2"
        >
          <div className="shrink-0">{step.svg}</div>
          <div className="min-w-0">
            <p className="text-[0.6875rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight">
              {step.title}
            </p>
            <p className="text-[0.65625rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-tight">
              {step.desc}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Live 4-zone blood pressure indicator bar that translates numbers into immediate safety status.
 */
export const BpZoneMeter: React.FC<{
  systolic: number;
  diastolic: number;
  pulse?: number;
}> = ({ systolic, diastolic, pulse = 0 }) => {
  if (!Number.isFinite(systolic) || !Number.isFinite(diastolic) || systolic < 50 || diastolic < 30) {
    return null;
  }

  const result = classifyBloodPressureClient(systolic, diastolic, pulse);
  const labelLower = result.classification.toLowerCase();

  let activeIndex = 0;
  if (result.isAlert || labelLower.includes('krisis') || systolic >= 180 || diastolic >= 120) {
    activeIndex = 3;
  } else if (labelLower.includes('hipertensi') || systolic >= 140 || diastolic >= 90) {
    activeIndex = 2;
  } else if (labelLower.includes('normal tinggi') || labelLower.includes('pra') || systolic >= 120 || diastolic >= 80) {
    activeIndex = 1;
  }

  const zones = [
    { label: 'Normal', range: '<120/80' },
    { label: 'Waspada', range: '120–139' },
    { label: 'Tinggi', range: '140–179' },
    { label: 'Krisis', range: '≥180/120' },
  ];

  return (
    <div
      className={`rounded-xl border p-3 space-y-2 ${
        activeIndex === 3
          ? 'bg-red-50 dark:bg-red-950/45 border-red-300 dark:border-red-800 text-red-900 dark:text-red-100'
          : 'bg-white dark:bg-[#161E2E] border-[#2F3A55]/12 dark:border-[#9EB5DD]/18 text-[#2F3A55] dark:text-[#EBF0F7]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold">
          {activeIndex === 3 ? (
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : activeIndex >= 1 ? (
            <AlertTriangle className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" aria-hidden="true" />
          )}
          <span>Zona Tensi: {result.classification}</span>
        </div>
        <span className="font-mono text-xs font-bold tabular-nums">
          {systolic}/{diastolic} mmHg
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {zones.map((z, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <div
              key={z.label}
              className={`min-w-0 rounded-lg px-2 py-1.5 text-center transition-colors border ${
                isCurrent
                  ? idx === 3
                    ? 'bg-red-700 text-white border-red-700 font-bold'
                    : 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-[#2F3A55] font-bold'
                  : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#6E6F73] dark:text-[#A6B2C7] border-transparent opacity-80'
              }`}
            >
              <p className="text-[0.6875rem] leading-tight break-words">{z.label}</p>
              <p className="text-[0.625rem] font-mono tabular-nums opacity-85 leading-tight break-words">{z.range}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Compact scannable icon cue for meal timing rules (elderly accessibility).
 */
export const MealRuleCue: React.FC<{ mealRule: string }> = ({ mealRule }) => {
  const lower = mealRule.toLowerCase();
  const isBefore = lower.includes('sebelum');
  const isAfter = lower.includes('sesudah') || lower.includes('bersama');

  return (
    <span className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-[#5C6B8A] dark:text-[#8DA5D1]">
      {isBefore ? (
        <Coffee className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : isAfter ? (
        <Utensils className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{mealRule}</span>
    </span>
  );
};
