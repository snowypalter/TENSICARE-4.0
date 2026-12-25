import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlowBackground } from '../components/GlowBackground';
import { REMOTION_ASSETS } from '../assets';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

interface WebsiteSceneProps {
  duration: number;
}

export const WebsiteScene: React.FC<WebsiteSceneProps> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;

  const entry = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exit = interpolate(frame, [duration - 16, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const phoneSpring = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 20, stiffness: 100 } });
  const isElderlyMode = frame >= Math.floor(duration * 0.3);
  const activeMediaTab = frame >= Math.floor(duration * 0.62) ? 1 : 0;

  return (
    <AbsoluteFill style={{ opacity: Math.min(entry, exit), fontFamily: TENSI_FONT.sans }}>
      <GlowBackground mode="light" accentIntensity={0.85} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '110px 54px 176px' : '88px 110px 128px',
          display: 'grid',
          gridTemplateColumns: isPortrait ? '1fr' : '1fr 0.88fr',
          gap: isPortrait ? 40 : 84,
          alignItems: 'center',
        }}
      >
        {/* Left: Minimalist Mobile Experience Highlight */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.16em', color: TENSI_COLORS.berry }}>
            DIRANCANG RINGKAS UNTUK PONSEL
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
            Lebih Sedikit Gulir, Lebih Cepat Dimengerti
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 10 }}>
            {[
              {
                num: '01',
                title: 'Mode Ringkas Lansia',
                desc: 'Menyembunyikan konten sekunder agar tombol utama lebih besar dan fokus.',
                active: isElderlyMode,
              },
              {
                num: '02',
                title: 'Tab Poster & Artikel di HP',
                desc: 'Pilih bacaan visual atau artikel tanpa harus menggulir halaman panjang.',
                active: activeMediaTab === 1,
              },
              {
                num: '03',
                title: 'Jarak Bawah HP Proporsional',
                desc: 'Footer rapat dan rapi di layar ponsel kecil maupun desktop lebar.',
                active: !isElderlyMode && activeMediaTab === 0,
              },
            ].map((item) => (
              <div
                key={item.num}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 18,
                  padding: '20px 24px',
                  borderRadius: 22,
                  backgroundColor: item.active ? TENSI_COLORS.white : 'rgba(255,255,255,0.52)',
                  border: item.active
                    ? `1.5px solid ${TENSI_COLORS.blueberry}`
                    : '1px solid rgba(47,58,85,0.08)',
                  boxShadow: item.active ? '0 16px 38px -18px rgba(47,58,85,0.2)' : 'none',
                }}
              >
                <span
                  style={{
                    fontFamily: TENSI_FONT.mono,
                    fontSize: 16,
                    fontWeight: 700,
                    color: item.active ? TENSI_COLORS.plate : TENSI_COLORS.blueberry,
                    backgroundColor: item.active ? TENSI_COLORS.blueberry : TENSI_COLORS.yogurt,
                    padding: '6px 12px',
                    borderRadius: 12,
                    flexShrink: 0,
                  }}
                >
                  {item.num}
                </span>
                <div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: TENSI_COLORS.blueberry }}>{item.title}</div>
                  <div style={{ fontSize: 17, color: TENSI_COLORS.stem, lineHeight: 1.45, marginTop: 4 }}>
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Clean Mobile Phone Mockup */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            transform: `translateY(${interpolate(phoneSpring, [0, 1], [32, 0])}px)`,
          }}
        >
          <div
            style={{
              width: isPortrait ? 460 : 410,
              backgroundColor: TENSI_COLORS.blueberry,
              borderRadius: 48,
              padding: 14,
              boxShadow: '0 36px 80px -22px rgba(47,58,85,0.34)',
            }}
          >
            <div
              style={{
                backgroundColor: TENSI_COLORS.plate,
                borderRadius: 36,
                overflow: 'hidden',
                padding: '24px 20px 22px',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
                minHeight: 650,
              }}
            >
              {/* Status Notch */}
              <div style={{ width: 92, height: 6, borderRadius: 999, backgroundColor: 'rgba(47,58,85,0.16)', margin: '0 auto' }} />

              {/* Elderly Mode Toggle Card */}
              <div
                style={{
                  backgroundColor: isElderlyMode ? TENSI_COLORS.blueberry : TENSI_COLORS.white,
                  color: isElderlyMode ? TENSI_COLORS.plate : TENSI_COLORS.blueberry,
                  borderRadius: 20,
                  padding: '16px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid rgba(47,58,85,0.1)',
                }}
              >
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>Mode Ringkas Lansia</div>
                  <div style={{ fontSize: 12.5, opacity: 0.8 }}>
                    {isElderlyMode ? 'Aktif · Layar lebih tenang' : 'Ketuk untuk menyederhanakan'}
                  </div>
                </div>
                <div
                  style={{
                    width: 48,
                    height: 28,
                    borderRadius: 999,
                    backgroundColor: isElderlyMode ? TENSI_COLORS.safeTeal : TENSI_COLORS.yogurt,
                    padding: 3,
                    display: 'flex',
                    justifyContent: isElderlyMode ? 'flex-end' : 'flex-start',
                  }}
                >
                  <div style={{ width: 22, height: 22, borderRadius: '9999px', backgroundColor: '#FFFFFF' }} />
                </div>
              </div>

              {/* Mobile Media Switcher Tabs */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 6,
                  padding: 5,
                  borderRadius: 16,
                  backgroundColor: TENSI_COLORS.yogurt,
                }}
              >
                {['Poster Edukasi', 'Artikel Kesehatan'].map((tab, idx) => (
                  <div
                    key={tab}
                    style={{
                      textAlign: 'center',
                      padding: '10px 8px',
                      borderRadius: 12,
                      fontSize: 13.5,
                      fontWeight: 700,
                      backgroundColor: activeMediaTab === idx ? TENSI_COLORS.white : 'transparent',
                      color: TENSI_COLORS.blueberry,
                      boxShadow: activeMediaTab === idx ? '0 4px 12px -4px rgba(47,58,85,0.16)' : 'none',
                    }}
                  >
                    {tab}
                  </div>
                ))}
              </div>

              {/* Active Card Preview */}
              <div
                style={{
                  backgroundColor: TENSI_COLORS.white,
                  borderRadius: 24,
                  overflow: 'hidden',
                  border: '1px solid rgba(47,58,85,0.1)',
                }}
              >
                <div style={{ height: 250, overflow: 'hidden' }}>
                  <Img
                    src={activeMediaTab === 0 ? REMOTION_ASSETS.posterUkurImg : REMOTION_ASSETS.articleDietImg}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <div style={{ padding: '16px 18px' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: TENSI_COLORS.berry, textTransform: 'uppercase' }}>
                    {activeMediaTab === 0 ? 'Poster Visual 01 / 04' : 'Artikel Singkat · 2 Menit'}
                  </div>
                  <div style={{ fontSize: 19, fontWeight: 700, color: TENSI_COLORS.blueberry, marginTop: 4 }}>
                    {activeMediaTab === 0
                      ? 'Cara Mengukur Tensi yang Benar'
                      : 'Pola Makan Rendah Garam Harian'}
                  </div>
                </div>
              </div>

              {/* Bottom compact 4-nav dock */}
              <div
                style={{
                  marginTop: 'auto',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 6,
                  padding: '10px 8px',
                  borderRadius: 20,
                  backgroundColor: TENSI_COLORS.white,
                  border: '1px solid rgba(47,58,85,0.08)',
                  textAlign: 'center',
                  fontSize: 12,
                  fontWeight: 700,
                  color: TENSI_COLORS.berry,
                }}
              >
                <span style={{ color: TENSI_COLORS.blueberry }}>Beranda</span>
                <span>Edukasi</span>
                <span>Pantau</span>
                <span>Obat</span>
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
