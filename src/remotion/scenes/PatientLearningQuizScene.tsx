import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlowBackground } from '../components/GlowBackground';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

interface PatientLearningQuizSceneProps {
  duration: number;
}

const SLOTS = [
  { time: 'Pagi · 06:30', drug: 'Captopril 25 mg', rule: '1 jam sebelum makan', doneAt: 0.34 },
  { time: 'Pagi · 07:30', drug: 'Amlodipine 5 mg', rule: 'Sesudah sarapan · jam tetap', doneAt: 0.56 },
  { time: 'Malam · 20:00', drug: 'Candesartan 8 mg', rule: 'Bebas sebelum / sesudah makan', doneAt: 0.78 },
];

export const PatientLearningQuizScene: React.FC<PatientLearningQuizSceneProps> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;

  const entry = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exit = interpolate(frame, [duration - 16, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cardSpring = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 20, stiffness: 105 } });

  return (
    <AbsoluteFill style={{ opacity: Math.min(entry, exit), fontFamily: TENSI_FONT.sans }}>
      <GlowBackground mode="light" accentIntensity={0.85} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '110px 54px 176px' : '88px 104px 128px',
          display: 'grid',
          gridTemplateColumns: isPortrait ? '1fr' : '0.92fr 1.08fr',
          gap: isPortrait ? 40 : 72,
          alignItems: 'center',
        }}
      >
        {/* Left: Copy */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.16em', color: TENSI_COLORS.berry }}>
            HALAMAN PANTAU · 3 TAB RINGKAS
          </div>
          <div
            style={{
              fontSize: isPortrait ? 44 : 54,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              lineHeight: 1.12,
              color: TENSI_COLORS.blueberry,
            }}
          >
            Checklist Harian Pagi, Siang &amp; Malam
          </div>
          <div style={{ fontSize: 21, lineHeight: 1.5, color: TENSI_COLORS.stem, maxWidth: 580 }}>
            Semua jadwal obat hari ini tampil bersih di tab <strong>Hari Ini</strong> lengkap dengan ikon petunjuk makan dan tombol <strong>Baca Suara</strong> ramah lansia.
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
            {['Hari Ini', 'Atur Alarm', 'Tensi & Grafik'].map((tab, i) => (
              <div
                key={tab}
                style={{
                  padding: '11px 22px',
                  borderRadius: 999,
                  fontSize: 16,
                  fontWeight: 700,
                  backgroundColor: i === 0 ? TENSI_COLORS.blueberry : TENSI_COLORS.yogurt,
                  color: i === 0 ? TENSI_COLORS.plate : TENSI_COLORS.blueberry,
                }}
              >
                {tab}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Clean 3-tab checklist card */}
        <div
          style={{
            backgroundColor: TENSI_COLORS.white,
            borderRadius: 34,
            border: '1px solid rgba(47,58,85,0.1)',
            boxShadow: '0 28px 64px -22px rgba(47,58,85,0.2)',
            padding: 32,
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
            transform: `translateY(${interpolate(cardSpring, [0, 1], [28, 0])}px)`,
          }}
        >
          {/* Mini 3-tab bar */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 6,
              padding: 6,
              borderRadius: 16,
              backgroundColor: TENSI_COLORS.plate,
            }}
          >
            {['Hari Ini', 'Atur Alarm', 'Tensi & Grafik'].map((tab, i) => (
              <div
                key={tab}
                style={{
                  textAlign: 'center',
                  padding: '10px 8px',
                  borderRadius: 12,
                  fontSize: 15,
                  fontWeight: 700,
                  backgroundColor: i === 0 ? TENSI_COLORS.blueberry : 'transparent',
                  color: i === 0 ? TENSI_COLORS.plate : TENSI_COLORS.berry,
                }}
              >
                {tab}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {SLOTS.map((slot) => {
              const checked = frame >= Math.floor(duration * slot.doneAt);
              return (
                <div
                  key={slot.time}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                    padding: '18px 22px',
                    borderRadius: 20,
                    backgroundColor: checked ? TENSI_COLORS.safeTealSoft : TENSI_COLORS.plate,
                    border: checked
                      ? `1.5px solid ${TENSI_COLORS.safeTeal}`
                      : '1px solid rgba(47,58,85,0.08)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 999,
                        backgroundColor: checked ? TENSI_COLORS.safeTeal : TENSI_COLORS.white,
                        border: checked ? 'none' : '2px solid rgba(47,58,85,0.28)',
                        color: TENSI_COLORS.white,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 18,
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {checked ? '✓' : ''}
                    </div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: TENSI_COLORS.berry, fontFamily: TENSI_FONT.mono }}>
                        {slot.time}
                      </div>
                      <div style={{ fontSize: 21, fontWeight: 700, color: TENSI_COLORS.blueberry }}>{slot.drug}</div>
                      <div style={{ fontSize: 15, color: TENSI_COLORS.stem, marginTop: 2 }}>{slot.rule}</div>
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 700,
                      color: checked ? TENSI_COLORS.safeTeal : TENSI_COLORS.berry,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {checked ? 'Sudah Diminum' : 'Belum'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
