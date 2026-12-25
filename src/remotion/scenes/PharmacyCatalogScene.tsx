import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlowBackground } from '../components/GlowBackground';
import { REMOTION_ASSETS } from '../assets';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

interface PharmacyCatalogSceneProps {
  duration: number;
}

const GROUPS = [
  { group: 'CCB', meds: 'Amlodipine · Nifedipine OROS', img: REMOTION_ASSETS.tabletCcbImg, note: 'Telan utuh lepas lambat' },
  { group: 'ACE Inhibitor', meds: 'Captopril · Lisinopril', img: REMOTION_ASSETS.tabletAceiImg, note: 'Pantau batuk kering' },
  { group: 'ARB', meds: 'Candesartan · Valsartan', img: REMOTION_ASSETS.tabletArbImg, note: 'Hindari saat hamil' },
  { group: 'Kombinasi & Diuretik', meds: 'Amlodipine+Valsartan · HCT', img: REMOTION_ASSETS.tabletBetaDiureticImg, note: 'Sinergi 2 golongan' },
];

export const PharmacyCatalogScene: React.FC<PharmacyCatalogSceneProps> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;

  const entry = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exit = interpolate(frame, [duration - 16, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const activeDetailTab = Math.min(3, Math.floor((frame / Math.max(1, duration - 24)) * 4));

  return (
    <AbsoluteFill style={{ opacity: Math.min(entry, exit), fontFamily: TENSI_FONT.sans }}>
      <GlowBackground mode="light" accentIntensity={0.85} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '108px 54px 176px' : '86px 104px 128px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 28,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.16em', color: TENSI_COLORS.berry }}>
              KATALOG OBAT · 3 TAB RINGKAS
            </div>
            <div
              style={{
                fontSize: isPortrait ? 40 : 48,
                fontWeight: 700,
                letterSpacing: '-0.03em',
                color: TENSI_COLORS.blueberry,
                marginTop: 6,
                lineHeight: 1.15,
              }}
            >
              Panduan Obat &amp; Cara Kerja
            </div>
          </div>

          {/* 3-Tab Catalog Pills */}
          <div
            style={{
              display: 'flex',
              gap: 6,
              padding: 6,
              borderRadius: 16,
              backgroundColor: TENSI_COLORS.yogurt,
            }}
          >
            {['Daftar Obat', 'Cek Interaksi', 'Lupa Minum'].map((t, i) => (
              <div
                key={t}
                style={{
                  padding: '9px 18px',
                  borderRadius: 12,
                  fontSize: 15,
                  fontWeight: 700,
                  backgroundColor: i === 0 ? TENSI_COLORS.blueberry : 'transparent',
                  color: i === 0 ? TENSI_COLORS.plate : TENSI_COLORS.blueberry,
                }}
              >
                {t}
              </div>
            ))}
          </div>
        </div>

        {/* 4 Medication Group Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isPortrait ? '1fr 1fr' : 'repeat(4, 1fr)',
            gap: 20,
          }}
        >
          {GROUPS.map((item, i) => {
            const s = spring({ frame: Math.max(0, frame - (6 + i * 6)), fps, config: { damping: 20, stiffness: 110 } });
            return (
              <div
                key={item.group}
                style={{
                  backgroundColor: TENSI_COLORS.white,
                  borderRadius: 26,
                  overflow: 'hidden',
                  border: '1px solid rgba(47,58,85,0.1)',
                  boxShadow: '0 18px 44px -20px rgba(47,58,85,0.18)',
                  transform: `translateY(${interpolate(s, [0, 1], [24, 0])}px)`,
                  opacity: interpolate(s, [0, 0.45], [0, 1], { extrapolateRight: 'clamp' }),
                }}
              >
                <div style={{ height: 196, overflow: 'hidden', backgroundColor: TENSI_COLORS.yogurt }}>
                  <Img src={item.img} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ padding: '20px 22px' }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: TENSI_COLORS.berry, textTransform: 'uppercase' }}>
                    {item.group}
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: TENSI_COLORS.blueberry, marginTop: 4, lineHeight: 1.25 }}>
                    {item.meds}
                  </div>
                  <div style={{ fontSize: 15, color: TENSI_COLORS.stem, marginTop: 6 }}>{item.note}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 4-Tab Medication Detail Preview Bar */}
        <div
          style={{
            backgroundColor: TENSI_COLORS.white,
            borderRadius: 22,
            padding: '14px 20px',
            border: '1px solid rgba(47,58,85,0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <span style={{ fontSize: 15, fontWeight: 700, color: TENSI_COLORS.berry }}>Detail Obat · 4 Tab:</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {['Cara Kerja & 3D', 'Jika Lupa Minum', 'Efek & Tanda IGD', 'Interaksi & Larangan'].map((tab, idx) => (
              <div
                key={tab}
                style={{
                  padding: '9px 18px',
                  borderRadius: 999,
                  fontSize: 15,
                  fontWeight: 700,
                  backgroundColor: idx === activeDetailTab ? TENSI_COLORS.blueberry : TENSI_COLORS.plate,
                  color: idx === activeDetailTab ? TENSI_COLORS.plate : TENSI_COLORS.blueberry,
                }}
              >
                {tab}
              </div>
            ))}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
