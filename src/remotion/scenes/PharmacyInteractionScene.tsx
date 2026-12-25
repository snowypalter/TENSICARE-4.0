import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlowBackground } from '../components/GlowBackground';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

interface PharmacyInteractionSceneProps {
  duration: number;
}

const INTERACTIONS = [
  { pair: 'ACEi / ARB + OAINS (Ibuprofen)', level: 'Waspada Tinggi', tone: 'critical' },
  { pair: 'Antihipertensi + Obat Flu Dekongestan', level: 'Hindari Mandiri', tone: 'critical' },
  { pair: 'Captopril + Antasida Obat Maag', level: 'Beri Jarak 2 Jam', tone: 'safe' },
];

export const PharmacyInteractionScene: React.FC<PharmacyInteractionSceneProps> = ({ duration }) => {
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
          padding: isPortrait ? '108px 54px 176px' : '86px 104px 128px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 32,
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: 940, margin: '0 auto' }}>
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.16em', color: TENSI_COLORS.berry }}>
            CEK INTERAKSI &amp; PANDUAN LUPA MINUM
          </div>
          <div
            style={{
              fontSize: isPortrait ? 40 : 48,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: TENSI_COLORS.blueberry,
              marginTop: 8,
              lineHeight: 1.15,
            }}
          >
            Cegah Interaksi &amp; Hindari Dosis Ganda
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isPortrait ? '1fr' : '1.1fr 0.9fr',
            gap: 28,
            maxWidth: 1380,
            width: '100%',
            margin: '0 auto',
            alignItems: 'stretch',
            transform: `translateY(${interpolate(cardSpring, [0, 1], [24, 0])}px)`,
          }}
        >
          {/* Left: Missed-Dose Visual Comparison Diagram */}
          <div
            style={{
              backgroundColor: TENSI_COLORS.white,
              borderRadius: 30,
              padding: 32,
              border: '1px solid rgba(47,58,85,0.1)',
              boxShadow: '0 22px 54px -22px rgba(47,58,85,0.18)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 20,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '0.1em', color: TENSI_COLORS.berry }}>
              DIAGRAM VISUAL JIKA LUPA MINUM OBAT
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
              {/* Safe 1 Tablet */}
              <div
                style={{
                  borderRadius: 24,
                  padding: '26px 20px',
                  backgroundColor: TENSI_COLORS.safeTealSoft,
                  border: `2px solid ${TENSI_COLORS.safeTeal}`,
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                <div
                  style={{
                    width: 64,
                    height: 36,
                    borderRadius: 999,
                    backgroundColor: TENSI_COLORS.safeTeal,
                    boxShadow: '0 6px 14px -4px rgba(40,112,92,0.4)',
                  }}
                />
                <div style={{ fontSize: 22, fontWeight: 700, color: TENSI_COLORS.safeTeal }}>✓ Minum 1 Tablet</div>
                <div style={{ fontSize: 15, color: TENSI_COLORS.blueberry, lineHeight: 1.4 }}>
                  Bila baru teringat &amp; belum dekat jadwal berikutnya
                </div>
              </div>

              {/* Forbidden 2 Tablets */}
              <div
                style={{
                  borderRadius: 24,
                  padding: '26px 20px',
                  backgroundColor: TENSI_COLORS.alertCoralSoft,
                  border: `2px solid ${TENSI_COLORS.alertCoral}`,
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', gap: 10 }}>
                  <div style={{ width: 46, height: 32, borderRadius: 999, backgroundColor: TENSI_COLORS.alertCoral }} />
                  <div style={{ width: 46, height: 32, borderRadius: 999, backgroundColor: TENSI_COLORS.alertCoral }} />
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, color: TENSI_COLORS.alertCoral }}>✕ Jangan 2 Tablet</div>
                <div style={{ fontSize: 15, color: TENSI_COLORS.blueberry, lineHeight: 1.4 }}>
                  Jangan menggandakan dosis sekaligus untuk mengejar
                </div>
              </div>
            </div>
          </div>

          {/* Right: Clean Interaction Check Rows */}
          <div
            style={{
              backgroundColor: TENSI_COLORS.white,
              borderRadius: 30,
              padding: 32,
              border: '1px solid rgba(47,58,85,0.1)',
              boxShadow: '0 22px 54px -22px rgba(47,58,85,0.18)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 16,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '0.1em', color: TENSI_COLORS.berry }}>
              CEK CEPAT INTERAKSI OBAT &amp; JAMU
            </div>
            {INTERACTIONS.map((item) => {
              const isCrit = item.tone === 'critical';
              return (
                <div
                  key={item.pair}
                  style={{
                    padding: '18px 20px',
                    borderRadius: 18,
                    backgroundColor: TENSI_COLORS.plate,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ fontSize: 18, fontWeight: 700, color: TENSI_COLORS.blueberry }}>{item.pair}</div>
                  <span
                    style={{
                      alignSelf: 'flex-start',
                      fontSize: 13.5,
                      fontWeight: 700,
                      padding: '5px 12px',
                      borderRadius: 999,
                      backgroundColor: isCrit ? TENSI_COLORS.alertCoralSoft : TENSI_COLORS.safeTealSoft,
                      color: isCrit ? TENSI_COLORS.alertCoral : TENSI_COLORS.safeTeal,
                    }}
                  >
                    {item.level}
                  </span>
                </div>
              );
            })}
            <div style={{ fontSize: 15, color: TENSI_COLORS.stem, lineHeight: 1.45, marginTop: 2 }}>
              Waspada jamu pegal linu tanpa izin BPOM yang berisiko menaikkan tensi mendadak.
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
