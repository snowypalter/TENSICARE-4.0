import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlowBackground } from '../components/GlowBackground';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

interface PatientHbpmSceneProps {
  duration: number;
}

const POSTURE_STEPS = [
  { num: '1', label: 'Duduk Tegak', desc: 'Sandarkan punggung' },
  { num: '2', label: 'Kaki Menapak', desc: 'Jangan menyilang' },
  { num: '3', label: 'Sejajar Jantung', desc: 'Lengan di atas meja' },
  { num: '4', label: 'Diam 5 Menit', desc: 'Tenang sebelum ukur' },
];

const ZONES = [
  { label: 'Optimal', range: '< 120/80', color: TENSI_COLORS.safeTeal },
  { label: 'Normal-Tinggi', range: '120–139', color: TENSI_COLORS.berry },
  { label: 'Hipertensi', range: '140–179', color: TENSI_COLORS.alertAmber },
  { label: 'Kritis IGD', range: '≥ 180/120', color: TENSI_COLORS.alertCoral },
];

export const PatientHbpmScene: React.FC<PatientHbpmSceneProps> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;

  const entry = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exit = interpolate(frame, [duration - 16, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Live animated marker sweeping calmly across meter
  const bpSys = Math.round(interpolate(frame, [20, Math.floor(duration * 0.65)], [152, 124], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  }));
  const bpDia = Math.round(interpolate(frame, [20, Math.floor(duration * 0.65)], [94, 80], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  }));
  const markerPct = interpolate(bpSys, [100, 190], [8, 92], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cardSpring = spring({ frame: Math.max(0, frame - 10), fps, config: { damping: 20, stiffness: 105 } });

  return (
    <AbsoluteFill style={{ opacity: Math.min(entry, exit), fontFamily: TENSI_FONT.sans }}>
      <GlowBackground mode="light" accentIntensity={0.85} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '110px 54px 176px' : '86px 104px 128px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 32,
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: 920, margin: '0 auto' }}>
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.16em', color: TENSI_COLORS.berry }}>
            TAB TENSI &amp; GRAFIK
          </div>
          <div
            style={{
              fontSize: isPortrait ? 42 : 52,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: TENSI_COLORS.blueberry,
              marginTop: 8,
              lineHeight: 1.15,
            }}
          >
            4 Langkah Ukur Benar &amp; Meteran 4 Zona Otomatis
          </div>
        </div>

        {/* 4-Step Posture Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isPortrait ? '1fr 1fr' : 'repeat(4, 1fr)',
            gap: 18,
            maxWidth: 1380,
            width: '100%',
            margin: '0 auto',
          }}
        >
          {POSTURE_STEPS.map((st, i) => {
            const s = spring({ frame: Math.max(0, frame - (4 + i * 7)), fps, config: { damping: 20, stiffness: 115 } });
            return (
              <div
                key={st.num}
                style={{
                  backgroundColor: TENSI_COLORS.white,
                  borderRadius: 24,
                  padding: '24px 22px',
                  border: '1px solid rgba(47,58,85,0.1)',
                  boxShadow: '0 14px 36px -20px rgba(47,58,85,0.16)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 10,
                  transform: `translateY(${interpolate(s, [0, 1], [20, 0])}px)`,
                  opacity: interpolate(s, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' }),
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 999,
                    backgroundColor: TENSI_COLORS.blueberry,
                    color: TENSI_COLORS.plate,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: TENSI_FONT.mono,
                    fontSize: 18,
                    fontWeight: 700,
                  }}
                >
                  {st.num}
                </div>
                <div style={{ fontSize: 21, fontWeight: 700, color: TENSI_COLORS.blueberry }}>{st.label}</div>
                <div style={{ fontSize: 15.5, color: TENSI_COLORS.stem }}>{st.desc}</div>
              </div>
            );
          })}
        </div>

        {/* Live 4-Zone BP Meter Card */}
        <div
          style={{
            maxWidth: 1380,
            width: '100%',
            margin: '0 auto',
            backgroundColor: TENSI_COLORS.white,
            borderRadius: 32,
            padding: '32px 38px',
            border: '1px solid rgba(47,58,85,0.1)',
            boxShadow: '0 24px 56px -22px rgba(47,58,85,0.18)',
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
            transform: `translateY(${interpolate(cardSpring, [0, 1], [24, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '0.1em', color: TENSI_COLORS.berry }}>
                KLASIFIKASI OTOMATIS PERHI / InaSH
              </div>
              <div style={{ fontSize: 24, fontWeight: 700, color: TENSI_COLORS.blueberry, marginTop: 4 }}>
                {bpSys >= 140 ? 'Hipertensi · Pantau Rutin & Konsultasi' : 'Normal-Tinggi · Pertahankan Pola Sehat'}
              </div>
            </div>
            <div
              style={{
                padding: '12px 24px',
                borderRadius: 18,
                backgroundColor: TENSI_COLORS.blueberry,
                color: TENSI_COLORS.plate,
                fontFamily: TENSI_FONT.mono,
                fontSize: 32,
                fontWeight: 700,
              }}
            >
              {bpSys}/{bpDia} <span style={{ fontSize: 16, fontWeight: 500, opacity: 0.8 }}>mmHg</span>
            </div>
          </div>

          {/* 4-zone bar with moving needle */}
          <div style={{ position: 'relative', paddingTop: 18 }}>
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: `${markerPct}%`,
                transform: 'translateX(-50%)',
                width: 18,
                height: 18,
                borderRadius: 999,
                backgroundColor: TENSI_COLORS.blueberry,
                border: '3px solid #FFFFFF',
                boxShadow: '0 4px 10px rgba(15,23,42,0.3)',
              }}
            />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, height: 18, borderRadius: 999, overflow: 'hidden' }}>
              {ZONES.map((z) => (
                <div key={z.label} style={{ backgroundColor: z.color }} />
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, textAlign: 'center' }}>
            {ZONES.map((z) => (
              <div key={z.label}>
                <div style={{ fontSize: 16, fontWeight: 700, color: TENSI_COLORS.blueberry }}>{z.label}</div>
                <div style={{ fontSize: 14, fontFamily: TENSI_FONT.mono, color: TENSI_COLORS.stem, marginTop: 2 }}>
                  {z.range}
                </div>
              </div>
            ))}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
