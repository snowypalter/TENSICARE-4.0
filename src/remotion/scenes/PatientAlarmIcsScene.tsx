import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlowBackground } from '../components/GlowBackground';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

interface PatientAlarmIcsSceneProps {
  duration: number;
}

const SOUND_LIST = [
  'Alarm Ring Bell',
  'Bel Suara Burung',
  'Chime Lembut',
  'Melodi Pagi',
  'Gong Tenang',
  'Kotak Musik',
  'Piano Tenang',
  'Marimba Hangat',
  'Bel Klasik',
  'Beep Digital',
  'Pulsa Halus',
];

export const PatientAlarmIcsScene: React.FC<PatientAlarmIcsSceneProps> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;

  const entry = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exit = interpolate(frame, [duration - 16, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const selectedSound = frame >= Math.floor(duration * 0.42) ? 1 : 0;
  const icsSaved = frame >= Math.floor(duration * 0.68);
  const bellRotate = Math.sin(frame * 0.32) * 8;
  const cardSpring = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 20, stiffness: 105 } });

  return (
    <AbsoluteFill style={{ opacity: Math.min(entry, exit), fontFamily: TENSI_FONT.sans }}>
      <GlowBackground mode="dark" accentIntensity={1.05} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '110px 54px 176px' : '88px 104px 128px',
          display: 'grid',
          gridTemplateColumns: isPortrait ? '1fr' : '0.96fr 1.04fr',
          gap: isPortrait ? 40 : 72,
          alignItems: 'center',
        }}
      >
        {/* Left: Copy + Animated Bell / Soundwave */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.16em', color: TENSI_COLORS.darkAccent }}>
            TAB ATUR ALARM · 11 PILIHAN NADA
          </div>
          <div
            style={{
              fontSize: isPortrait ? 44 : 54,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              lineHeight: 1.12,
              color: TENSI_COLORS.plate,
            }}
          >
            Alarm Ring Bell, Suara Burung &amp; Kalender HP
          </div>
          <div style={{ fontSize: 21, lineHeight: 1.5, color: TENSI_COLORS.darkMuted, maxWidth: 600 }}>
            Pilih nada yang paling nyaman didengar di rumah, lengkap dengan tombol stop instan dan ekspor file <strong>.ics</strong> agar alarm tetap berbunyi walau web ditutup.
          </div>

          {/* Minimalist Audio Wave Display */}
          <div
            style={{
              marginTop: 10,
              padding: '20px 26px',
              borderRadius: 24,
              backgroundColor: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(231,226,222,0.16)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 20,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 16,
                  backgroundColor: TENSI_COLORS.plate,
                  color: TENSI_COLORS.blueberry,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: `rotate(${bellRotate}deg)`,
                  flexShrink: 0,
                }}
              >
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </div>
              <div>
                <div style={{ fontSize: 13, color: TENSI_COLORS.darkMuted, fontWeight: 600 }}>Sedang Dicoba</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: TENSI_COLORS.plate }}>
                  {SOUND_LIST[selectedSound]}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36 }}>
              {[0.5, 0.9, 1, 0.6, 0.85, 0.45, 0.75].map((amp, i) => {
                const h = 10 + Math.abs(Math.sin(frame * 0.24 + i * 0.8)) * 26 * amp;
                return (
                  <div
                    key={i}
                    style={{
                      width: 5,
                      height: h,
                      borderRadius: 999,
                      backgroundColor: TENSI_COLORS.yogurt,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Clean 11-sound grid + ICS export confirmation */}
        <div
          style={{
            backgroundColor: TENSI_COLORS.white,
            borderRadius: 34,
            padding: 32,
            boxShadow: '0 30px 70px -22px rgba(0,0,0,0.45)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            transform: `translateY(${interpolate(cardSpring, [0, 1], [28, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: TENSI_COLORS.blueberry }}>
              11 Nada Alarm Tersedia
            </span>
            <span
              style={{
                fontFamily: TENSI_FONT.mono,
                fontSize: 13.5,
                fontWeight: 700,
                padding: '6px 14px',
                borderRadius: 999,
                backgroundColor: TENSI_COLORS.yogurt,
                color: TENSI_COLORS.blueberry,
              }}
            >
              Web Audio · Stop Instan
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {SOUND_LIST.map((sound, idx) => {
              const isSelected = idx === selectedSound;
              return (
                <div
                  key={sound}
                  style={{
                    padding: '12px 16px',
                    borderRadius: 14,
                    fontSize: 15.5,
                    fontWeight: isSelected ? 700 : 500,
                    backgroundColor: isSelected ? TENSI_COLORS.blueberry : TENSI_COLORS.plate,
                    color: isSelected ? TENSI_COLORS.plate : TENSI_COLORS.blueberry,
                    border: isSelected ? `1.5px solid ${TENSI_COLORS.blueberry}` : '1px solid rgba(47,58,85,0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>{sound}</span>
                  {isSelected && <span style={{ fontSize: 13 }}>●</span>}
                </div>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 4,
              padding: '16px 22px',
              borderRadius: 18,
              backgroundColor: icsSaved ? TENSI_COLORS.safeTeal : TENSI_COLORS.blueberry,
              color: TENSI_COLORS.plate,
              fontSize: 17,
              fontWeight: 700,
              textAlign: 'center',
            }}
          >
            {icsSaved ? '✓ Jadwal Tersimpan ke Kalender HP (.ics)' : 'Ekspor ke Kalender HP (.ics)'}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
