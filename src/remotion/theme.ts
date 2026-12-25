import voManifest from './voManifest.json';

export const TENSI_COLORS = {
  blueberry: '#2F3A55',
  blueberryDeep: '#1E273B',
  blueberryNight: '#151C2B',
  berry: '#5C6B8A',
  stem: '#6E6F73',
  yogurt: '#E7E2DE',
  plate: '#F5F6F3',
  white: '#FFFFFF',
  // Dark mode tokens
  darkCanvas: '#0E1420',
  darkSurface: '#161E2E',
  darkElevated: '#1E293D',
  darkText: '#EBF0F7',
  darkMuted: '#A6B2C7',
  darkAccent: '#8DA5D1',
  // Semantic clinical tones (restrained, calm)
  alertCoral: '#C24D56',
  alertCoralSoft: '#FCEEEF',
  alertAmber: '#B87424',
  alertAmberSoft: '#FDF5EA',
  safeTeal: '#28705C',
  safeTealSoft: '#EBF5F1',
} as const;

export const TENSI_FONT = {
  sans: '"Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, sans-serif',
  serif: '"Playfair Display", Georgia, "Times New Roman", serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
} as const;

export interface VoSceneTiming {
  from: number;
  duration: number;
  audioFile: string;
  audioStartOffset: number;
  audioDurationFrames: number;
  audioDurationSec: number;
  subtitle: string;
}

export const VO_MANIFEST = voManifest;

export const VIDEO_SPECS = {
  fps: 30,
  width: 1920,
  height: 1080,
  verticalWidth: 1080,
  verticalHeight: 1920,
  introFrames: VO_MANIFEST.TensiCareIntro.durationInFrames,
  patientFrames: VO_MANIFEST.TensiCarePatientGuide.durationInFrames,
  pharmacyFrames: VO_MANIFEST.TensiCarePharmacySafety.durationInFrames,
} as const;

export const SCENE_WINDOWS = VO_MANIFEST.TensiCareIntro.scenes;
export const PATIENT_GUIDE_WINDOWS = VO_MANIFEST.TensiCarePatientGuide.scenes;
export const PHARMACY_SAFETY_WINDOWS = VO_MANIFEST.TensiCarePharmacySafety.scenes;
