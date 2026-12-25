import type { AlarmSoundId } from '../types';

export interface AlarmSoundProfile {
  id: AlarmSoundId;
  label: string;
  description: string;
}

export const ALARM_SOUND_OPTIONS: AlarmSoundProfile[] = [
  {
    id: 'chime-soft',
    label: 'Lonceng Lembut',
    description: 'Nada tenang bertahap (C–E–G–C), nyaman dan tidak mengagetkan.',
  },
  {
    id: 'ring-bell',
    label: 'Alarm Ring Bell',
    description: 'Dering bel jam mekanik cepat (kring-kring) yang nyaring dan langsung terdengar.',
  },
  {
    id: 'bird-song',
    label: 'Bel Suara Burung',
    description: 'Kicauan burung pagi yang jernih berpadu denting bel ringan yang menyegarkan.',
  },
  {
    id: 'bell-classic',
    label: 'Bel Klasik Jelas',
    description: 'Dering bel ganda yang nyaring dan mudah terdengar oleh lansia.',
  },
  {
    id: 'melody-morning',
    label: 'Melodi Pagi Segar',
    description: 'Alunan 5 nada ceria untuk pengingat minum obat harian.',
  },
  {
    id: 'temple-gong',
    label: 'Bel Gong Tenang',
    description: 'Dentang lonceng perunggu hangat dengan gema lembut yang menenangkan.',
  },
  {
    id: 'music-box',
    label: 'Kotak Musik Lembut',
    description: 'Petikan nada tinggi kotak musik yang manis dan teratur.',
  },
  {
    id: 'digital-beep',
    label: 'Beep Jam Digital',
    description: 'Bunyi bip-bip khas jam alarm digital yang tegas untuk pengingat lansia.',
  },
  {
    id: 'marimba-warm',
    label: 'Alunan Marimba Hangat',
    description: 'Nada kayu lembut berulang yang menenangkan untuk malam atau pagi hari.',
  },
  {
    id: 'piano-calm',
    label: 'Piano Harmonis',
    description: 'Akord piano hangat bertahap untuk suasana pagi atau malam sebelum tidur.',
  },
  {
    id: 'pulse-gentle',
    label: 'Ketukan Harmonis',
    description: 'Tiga ketukan nada hangat berirama stabil yang jelas terdengar.',
  },
];

const ALARM_SOUND_STORAGE_KEY = 'tensicare_alarm_sound';

export function isValidAlarmSoundId(val: unknown): val is AlarmSoundId {
  return typeof val === 'string' && ALARM_SOUND_OPTIONS.some((opt) => opt.id === val);
}

export function getSavedAlarmSound(): AlarmSoundId {
  try {
    const raw = localStorage.getItem(ALARM_SOUND_STORAGE_KEY);
    if (isValidAlarmSoundId(raw)) return raw;
  } catch {
    // Ignore storage access errors
  }
  return 'chime-soft';
}

export function savePreferredAlarmSound(soundId: AlarmSoundId): void {
  try {
    localStorage.setItem(ALARM_SOUND_STORAGE_KEY, soundId);
  } catch {
    // Ignore storage write errors
  }
}

export function getAlarmSoundLabel(soundId?: AlarmSoundId): string {
  return ALARM_SOUND_OPTIONS.find((opt) => opt.id === soundId)?.label || 'Lonceng Lembut';
}

let sharedAudioCtx: AudioContext | null = null;
let activePlaybackStop: (() => void) | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockAlarmAudio(): void {
  getAudioContext();
}

export function stopMedicationChime(): void {
  if (activePlaybackStop) {
    try {
      activePlaybackStop();
    } catch {
      // Ignore audio stop errors
    }
    activePlaybackStop = null;
  }
}

function scheduleTone(
  ctx: AudioContext,
  dest: AudioNode,
  startAt: number,
  freq: number,
  duration: number,
  type: OscillatorType,
  peakGain: number,
  attackSec = 0.02
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startAt);

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(peakGain, startAt + attackSec);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.03);
}

function scheduleSweepTone(
  ctx: AudioContext,
  dest: AudioNode,
  startAt: number,
  startFreq: number,
  midFreq: number,
  endFreq: number,
  duration: number,
  type: OscillatorType,
  peakGain: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, startFreq), startAt);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, midFreq), startAt + duration * 0.48);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startAt + duration);

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(peakGain, startAt + Math.min(0.018, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.025);
}

/**
 * Plays the selected medication alarm sound using Web Audio synthesis.
 */
export function playMedicationChime(soundId?: AlarmSoundId): boolean {
  const chosen: AlarmSoundId = isValidAlarmSoundId(soundId) ? soundId : getSavedAlarmSound();
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    stopMedicationChime();

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(1, ctx.currentTime);
    masterGain.connect(ctx.destination);

    activePlaybackStop = () => {
      const t = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(t);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), t);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      window.setTimeout(() => {
        try {
          masterGain.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }, 60);
    };

    const now = ctx.currentTime + 0.02;

    if (chosen === 'ring-bell') {
      // Classic twin-bell mechanical alarm clock rapid clapper strikes (two bursts)
      [0, 0.56].forEach((burstStart) => {
        for (let i = 0; i < 8; i += 1) {
          const strikeAt = now + burstStart + i * 0.046;
          scheduleTone(ctx, masterGain, strikeAt, 1480, 0.068, 'triangle', 0.16, 0.004);
          scheduleTone(ctx, masterGain, strikeAt, 2220, 0.06, 'sine', 0.11, 0.004);
          scheduleTone(ctx, masterGain, strikeAt, 2960, 0.05, 'sine', 0.06, 0.004);
        }
        // Subtle metallic bell dome tail after each burst
        scheduleTone(ctx, masterGain, now + burstStart + 0.34, 1480, 0.18, 'sine', 0.07, 0.008);
      });
      return true;
    }

    if (chosen === 'bird-song') {
      // Refreshing morning birdsong chirps & trills paired with subtle morning bell
      scheduleTone(ctx, masterGain, now, 783.99, 0.55, 'sine', 0.08, 0.015);
      scheduleTone(ctx, masterGain, now, 1567.98, 0.45, 'sine', 0.045, 0.015);

      // Phrase 1: bright upward chirp + playful double warble
      scheduleSweepTone(ctx, masterGain, now + 0.05, 1950, 2950, 3250, 0.12, 'sine', 0.16);
      scheduleSweepTone(ctx, masterGain, now + 0.21, 2400, 3550, 2600, 0.09, 'sine', 0.15);
      scheduleSweepTone(ctx, masterGain, now + 0.31, 2500, 3650, 2350, 0.1, 'sine', 0.14);

      // Phrase 2: rapid cheerful morning trill + closing crystal bell chime
      scheduleSweepTone(ctx, masterGain, now + 0.54, 2100, 3150, 2900, 0.085, 'sine', 0.15);
      scheduleSweepTone(ctx, masterGain, now + 0.64, 2450, 3550, 3300, 0.085, 'sine', 0.15);
      scheduleSweepTone(ctx, masterGain, now + 0.74, 2750, 3850, 2900, 0.12, 'sine', 0.16);

      scheduleTone(ctx, masterGain, now + 0.88, 1046.5, 0.48, 'sine', 0.09, 0.015);
      scheduleSweepTone(ctx, masterGain, now + 0.94, 2300, 3450, 3150, 0.14, 'sine', 0.14);
      return true;
    }

    if (chosen === 'bell-classic') {
      // Crisp double-bell ring with harmonic overtone for clear audibility
      const ringOffsets = [0, 0.28, 0.72, 1.0];
      ringOffsets.forEach((offset) => {
        scheduleTone(ctx, masterGain, now + offset, 880, 0.24, 'triangle', 0.2);
        scheduleTone(ctx, masterGain, now + offset, 1318.5, 0.2, 'sine', 0.12);
      });
      return true;
    }

    if (chosen === 'temple-gong') {
      // Deep warm bronze bell/gong with gentle harmonic sustain
      [0, 0.74].forEach((offset) => {
        scheduleTone(ctx, masterGain, now + offset, 261.63, 1.05, 'sine', 0.2, 0.025);
        scheduleTone(ctx, masterGain, now + offset, 392.0, 0.88, 'sine', 0.12, 0.02);
        scheduleTone(ctx, masterGain, now + offset, 523.25, 0.72, 'triangle', 0.08, 0.015);
        scheduleTone(ctx, masterGain, now + offset, 659.25, 0.52, 'sine', 0.05, 0.012);
      });
      return true;
    }

    if (chosen === 'music-box') {
      // Delicate high-register music box pattern
      const notes = [1046.5, 1318.51, 1567.98, 1318.51, 1760.0, 1567.98, 2093.0];
      notes.forEach((freq, idx) => {
        const at = now + idx * 0.15;
        scheduleTone(ctx, masterGain, at, freq, 0.36, 'sine', 0.13, 0.008);
        scheduleTone(ctx, masterGain, at, freq * 2, 0.16, 'sine', 0.04, 0.006);
      });
      return true;
    }

    if (chosen === 'digital-beep') {
      // Classic quadruple digital wristwatch alarm clock beeps
      const beepOffsets = [0, 0.13, 0.26, 0.39, 0.78, 0.91, 1.04, 1.17];
      beepOffsets.forEach((offset) => {
        scheduleTone(ctx, masterGain, now + offset, 2048, 0.085, 'sine', 0.14, 0.006);
        scheduleTone(ctx, masterGain, now + offset, 2048, 0.08, 'square', 0.035, 0.006);
      });
      return true;
    }

    if (chosen === 'melody-morning') {
      // Uplifting 5-note pentatonic chime (C5 -> D5 -> E5 -> G5 -> C6)
      const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        scheduleTone(ctx, masterGain, now + idx * 0.15, freq, 0.38, 'sine', 0.17);
      });
      return true;
    }

    if (chosen === 'pulse-gentle') {
      // Three warm, distinct dual-tone pulses
      [0, 0.36, 0.72].forEach((offset) => {
        scheduleTone(ctx, masterGain, now + offset, 440, 0.26, 'sine', 0.18);
        scheduleTone(ctx, masterGain, now + offset, 659.25, 0.26, 'sine', 0.12);
      });
      return true;
    }

    if (chosen === 'marimba-warm') {
      // Warm resonant marimba pattern (G4 -> B4 -> D5 -> G5 -> D5)
      const notes = [392.0, 493.88, 587.33, 783.99, 587.33];
      notes.forEach((freq, idx) => {
        scheduleTone(ctx, masterGain, now + idx * 0.17, freq, 0.32, 'triangle', 0.19);
      });
      return true;
    }

    if (chosen === 'piano-calm') {
      // Warm Fmaj9 gentle piano arpeggio (F4 -> A4 -> C5 -> E5 -> G5)
      const notes = [349.23, 440.0, 523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const at = now + idx * 0.18;
        scheduleTone(ctx, masterGain, at, freq, 0.52, 'triangle', 0.16, 0.014);
        scheduleTone(ctx, masterGain, at, freq * 2, 0.3, 'sine', 0.055, 0.012);
      });
      return true;
    }

    // Default: 'chime-soft' (C5 -> E5 -> G5 -> C6)
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      scheduleTone(ctx, masterGain, now + idx * 0.18, freq, 0.44, 'sine', 0.16);
    });
    return true;
  } catch {
    return false;
  }
}

export async function requestAlarmNotificationPermission(): Promise<
  'granted' | 'denied' | 'default' | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const perm = await Notification.requestPermission();
    return perm;
  } catch {
    return 'unsupported';
  }
}

export function triggerBrowserMedicationNotification(
  title: string,
  body: string,
  uniqueTag?: string
): 'shown' | 'denied' | 'default' | 'unsupported' | 'failed' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'default';
  try {
    new Notification(title, {
      body,
      tag: uniqueTag || `tensicare-medication-alarm-${Date.now()}`,
      requireInteraction: false,
    });
    return 'shown';
  } catch {
    return 'failed';
  }
}
