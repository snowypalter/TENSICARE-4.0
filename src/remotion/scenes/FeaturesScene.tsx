import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlowBackground } from '../components/GlowBackground';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

interface FeaturesSceneProps {
  duration: number;
}

const PILLARS = [
  {
    num: '01',
    title: 'Edukasi & Kuis',
    subtitle: '6 modul edukasi ringkas + pembahasan kuis langsung',
    detail: 'Bahasa ramah pasien & acuan PERHI / Kemenkes',
  },
  {
    num: '02',
    title: 'Katalog Obat',
    subtitle: '9 monografi, simulasi 3D, cek interaksi & lupa minum',
    detail: '3 tab ringkas agar cepat dicari saat perlu',
  },
  {
    num: '03',
    title: 'Pantau & Alarm',
    subtitle: '3 tab harian, 11 nada alarm & ekspor kalender (.ics)',
    detail: 'Postur ukur tensi + ringkasan WhatsApp keluarga',
  },
  {
    num: '04',
    title: 'Tanya AI Terpandu',
    subtitle: 'Sitasi buku acuan resmi & penyamaran privasi otomatis',
    detail: 'Peringatan darurat 119 untuk kondisi kritis',
  },
];

export const FeaturesScene: React.FC<FeaturesSceneProps> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;

  const entry = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exit = interpolate(frame, [duration - 16, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const activeIdx = Math.min(3, Math.floor((frame / Math.max(1, duration - 24)) * 4));

  return (
    <AbsoluteFill style={{ opacity: Math.min(entry, exit), fontFamily: TENSI_FONT.sans }}>
      <GlowBackground mode="light" accentIntensity={0.85} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '112px 54px 176px' : '90px 104px 128px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 38,
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: 920, margin: '0 auto' }}>
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.16em', color: TENSI_COLORS.berry }}>
            EKOSISTEM LENGKAP DALAM SATU PORTAL
          </div>
          <div
            style={{
              fontSize: isPortrait ? 44 : 52,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: TENSI_COLORS.blueberry,
              marginTop: 10,
              lineHeight: 1.15,
            }}
          >
            Empat Menu Utama untuk Pasien &amp; Keluarga
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isPortrait ? '1fr' : '1fr 1fr',
            gap: 24,
            maxWidth: 1360,
            width: '100%',
            margin: '0 auto',
          }}
        >
          {PILLARS.map((item, idx) => {
            const s = spring({ frame: Math.max(0, frame - (6 + idx * 6)), fps, config: { damping: 20, stiffness: 110 } });
            const isActive = idx === activeIdx;
            return (
              <div
                key={item.num}
                style={{
                  backgroundColor: isActive ? TENSI_COLORS.blueberry : TENSI_COLORS.white,
                  color: isActive ? TENSI_COLORS.plate : TENSI_COLORS.blueberry,
                  borderRadius: 30,
                  padding: '34px 36px',
                  border: isActive
                    ? `1.5px solid ${TENSI_COLORS.blueberry}`
                    : '1px solid rgba(47,58,85,0.1)',
                  boxShadow: isActive
                    ? '0 26px 56px -22px rgba(47,58,85,0.34)'
                    : '0 12px 32px -20px rgba(47,58,85,0.14)',
                  transform: `translateY(${interpolate(s, [0, 1], [24, 0])}px) scale(${isActive ? 1.015 : 1})`,
                  opacity: interpolate(s, [0, 0.45], [0, 1], { extrapolateRight: 'clamp' }),
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span
                    style={{
                      fontFamily: TENSI_FONT.mono,
                      fontSize: 16,
                      fontWeight: 700,
                      color: isActive ? TENSI_COLORS.yogurt : TENSI_COLORS.berry,
                    }}
                  >
                    MENU {item.num}
                  </span>
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 999,
                      backgroundColor: isActive ? TENSI_COLORS.yogurt : 'rgba(47,58,85,0.16)',
                    }}
                  />
                </div>
                <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.02em' }}>{item.title}</div>
                <div
                  style={{
                    fontSize: 19,
                    lineHeight: 1.45,
                    color: isActive ? 'rgba(245,246,243,0.9)' : TENSI_COLORS.blueberryDeep,
                  }}
                >
                  {item.subtitle}
                </div>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 600,
                    color: isActive ? TENSI_COLORS.yogurt : TENSI_COLORS.berry,
                    marginTop: 4,
                  }}
                >
                  {item.detail}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
