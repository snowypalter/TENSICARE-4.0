import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlowBackground } from '../components/GlowBackground';
import { TensiCareCrest } from '../components/TensiCareCrest';
import { REMOTION_ASSETS } from '../assets';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

interface BrandSceneProps {
  duration: number;
}

export const BrandScene: React.FC<BrandSceneProps> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;

  const entry = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exit = interpolate(frame, [duration - 16, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Smooth Light -> Dark demonstration halfway through the scene
  const isDarkPreview = frame >= Math.floor(duration * 0.48);
  const activeFontIdx = frame >= Math.floor(duration * 0.72) ? 2 : frame >= Math.floor(duration * 0.4) ? 1 : 0;
  const cardSpring = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 20, stiffness: 100 } });

  const panelBg = isDarkPreview ? TENSI_COLORS.darkSurface : TENSI_COLORS.white;
  const panelBorder = isDarkPreview ? 'rgba(141,165,209,0.22)' : 'rgba(47,58,85,0.12)';
  const inkPrimary = isDarkPreview ? TENSI_COLORS.darkText : TENSI_COLORS.blueberry;
  const inkMuted = isDarkPreview ? TENSI_COLORS.darkMuted : TENSI_COLORS.stem;
  const chipBg = isDarkPreview ? TENSI_COLORS.darkElevated : TENSI_COLORS.plate;

  return (
    <AbsoluteFill style={{ opacity: Math.min(entry, exit), fontFamily: TENSI_FONT.sans }}>
      <GlowBackground mode="light" accentIntensity={0.8} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '112px 54px 176px' : '92px 104px 128px',
          display: 'grid',
          gridTemplateColumns: isPortrait ? '1fr' : '1.05fr 0.95fr',
          gap: isPortrait ? 44 : 76,
          alignItems: 'center',
        }}
      >
        {/* Left: Editorial message + Updated Hero Lockup */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: isPortrait ? 'center' : 'flex-start',
            textAlign: isPortrait ? 'center' : 'left',
            gap: 24,
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.16em', color: TENSI_COLORS.berry }}>
            WAJAH BARU MINIMALIS
          </div>

          <div
            style={{
              fontSize: isPortrait ? 46 : 56,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              lineHeight: 1.12,
              color: TENSI_COLORS.blueberry,
              maxWidth: 720,
            }}
          >
            Lebih Bersih, Nyaman Dibaca Lintas Usia
          </div>

          <div
            style={{
              fontSize: 23,
              lineHeight: 1.5,
              color: TENSI_COLORS.stem,
              maxWidth: 640,
            }}
          >
            Logo hanya tampil sekali di bagian atas, sementara identitas <strong>TensiCare</strong> hadir proporsional di bawah slogan utama.
          </div>

          {/* 3 Clean Comfort Controls */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
            <div
              style={{
                padding: '12px 22px',
                borderRadius: 999,
                backgroundColor: isDarkPreview ? TENSI_COLORS.blueberry : TENSI_COLORS.white,
                color: isDarkPreview ? TENSI_COLORS.plate : TENSI_COLORS.blueberry,
                border: '1px solid rgba(47,58,85,0.14)',
                fontSize: 16,
                fontWeight: 600,
              }}
            >
              {isDarkPreview ? '☾ Mode Gelap Aktif' : '☀ Mode Terang Aktif'}
            </div>

            {['A Standar', 'A+ Besar', 'A++ Ekstra'].map((lbl, idx) => (
              <div
                key={lbl}
                style={{
                  padding: '12px 20px',
                  borderRadius: 999,
                  backgroundColor: idx === activeFontIdx ? TENSI_COLORS.blueberry : TENSI_COLORS.yogurt,
                  color: idx === activeFontIdx ? TENSI_COLORS.plate : TENSI_COLORS.blueberry,
                  fontSize: 16,
                  fontWeight: 600,
                }}
              >
                {lbl}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Clean Hero Card Live Preview (showing exact updated layout) */}
        <div
          style={{
            backgroundColor: panelBg,
            borderRadius: 36,
            border: `1px solid ${panelBorder}`,
            boxShadow: '0 30px 70px -24px rgba(47,58,85,0.22)',
            overflow: 'hidden',
            transform: `translateY(${interpolate(cardSpring, [0, 1], [28, 0])}px)`,
          }}
        >
          {/* Minimal mock top header (logo only here) */}
          <div
            style={{
              height: 62,
              padding: '0 28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: `1px solid ${panelBorder}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  backgroundColor: isDarkPreview ? TENSI_COLORS.darkAccent : TENSI_COLORS.blueberry,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M3 12h4l2.5-5 4 10 2.5-5h5"
                    stroke={isDarkPreview ? TENSI_COLORS.darkCanvas : TENSI_COLORS.plate}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span style={{ fontSize: 15, fontWeight: 700, color: inkPrimary }}>TensiCare</span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: inkMuted }}>
              {isDarkPreview ? 'Gelap · A++' : 'Terang · A'}
            </div>
          </div>

          {/* Updated Hero Preview Body */}
          <div
            style={{
              backgroundColor: isDarkPreview ? TENSI_COLORS.blueberryNight : TENSI_COLORS.blueberry,
              padding: '44px 36px 38px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 20,
            }}
          >
            <TensiCareCrest variant="light" scale={0.62} startFrame={10} />

            <div
              style={{
                fontSize: activeFontIdx === 2 ? 32 : activeFontIdx === 1 ? 28 : 25,
                fontWeight: 700,
                color: TENSI_COLORS.plate,
                lineHeight: 1.25,
                maxWidth: 460,
              }}
            >
              Kenali Tekanan Darahmu, Jaga Kesehatanmu
            </div>

            <div
              style={{
                width: '100%',
                height: 185,
                borderRadius: 22,
                overflow: 'hidden',
                border: '1px solid rgba(231,226,222,0.18)',
                marginTop: 6,
              }}
            >
              <Img
                src={REMOTION_ASSETS.heroLifestyleImg}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            <div style={{ display: 'flex', gap: 12, width: '100%' }}>
              <div
                style={{
                  flex: 1,
                  padding: '13px 0',
                  borderRadius: 999,
                  backgroundColor: TENSI_COLORS.plate,
                  color: TENSI_COLORS.blueberry,
                  fontSize: 15,
                  fontWeight: 700,
                }}
              >
                Mulai Edukasi →
              </div>
              <div
                style={{
                  flex: 1,
                  padding: '13px 0',
                  borderRadius: 999,
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  color: TENSI_COLORS.plate,
                  fontSize: 15,
                  fontWeight: 600,
                }}
              >
                Pantau Tensi
              </div>
            </div>
          </div>

          <div
            style={{
              padding: '16px 28px',
              backgroundColor: chipBg,
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 14,
              fontWeight: 600,
              color: inkMuted,
            }}
          >
            <span>5 Warna Identitas TensiCare</span>
            <span>Kontras Ramah Lansia</span>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
