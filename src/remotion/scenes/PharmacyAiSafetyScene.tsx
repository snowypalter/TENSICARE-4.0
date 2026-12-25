import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlowBackground } from '../components/GlowBackground';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

interface PharmacyAiSafetySceneProps {
  duration: number;
}

export const PharmacyAiSafetyScene: React.FC<PharmacyAiSafetySceneProps> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;

  const entry = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exit = interpolate(frame, [duration - 16, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const replyAlpha = interpolate(frame, [28, 48], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const guardAlpha = interpolate(frame, [Math.floor(duration * 0.5), Math.floor(duration * 0.62)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cardSpring = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 20, stiffness: 105 } });

  return (
    <AbsoluteFill style={{ opacity: Math.min(entry, exit), fontFamily: TENSI_FONT.sans }}>
      <GlowBackground mode="dark" accentIntensity={1.05} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '110px 54px 176px' : '88px 104px 128px',
          display: 'grid',
          gridTemplateColumns: isPortrait ? '1fr' : '0.9fr 1.1fr',
          gap: isPortrait ? 38 : 72,
          alignItems: 'center',
        }}
      >
        {/* Left: 3 calm pillars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.16em', color: TENSI_COLORS.darkAccent }}>
            TANYA AI · AMAN &amp; TERPANDU
          </div>
          <div
            style={{
              fontSize: isPortrait ? 42 : 52,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              lineHeight: 1.12,
              color: TENSI_COLORS.plate,
            }}
          >
            Edukasi Berbasis Pedoman Resmi
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 6 }}>
            {[
              { num: '01', text: 'Sitasi Kemenkes RI, PERHI/InaSH & BPOM PIO Nas' },
              { num: '02', text: 'Privasi terlindung (nama & NIK disamarkan otomatis)' },
              { num: '03', text: 'Deteksi darurat ≥180/120 mmHg → arahkan IGD / 119' },
            ].map((p) => (
              <div
                key={p.num}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  padding: '16px 20px',
                  borderRadius: 18,
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(231,226,222,0.14)',
                }}
              >
                <span style={{ fontFamily: TENSI_FONT.mono, fontWeight: 700, fontSize: 16, color: TENSI_COLORS.yogurt }}>
                  {p.num}
                </span>
                <span style={{ fontSize: 18, fontWeight: 500, color: TENSI_COLORS.plate }}>{p.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Minimalist Chat Preview */}
        <div
          style={{
            backgroundColor: TENSI_COLORS.white,
            borderRadius: 34,
            padding: 34,
            boxShadow: '0 30px 70px -22px rgba(0,0,0,0.45)',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
            transform: `translateY(${interpolate(cardSpring, [0, 1], [28, 0])}px)`,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: 14,
              borderBottom: '1px solid rgba(47,58,85,0.1)',
            }}
          >
            <div style={{ fontSize: 22, fontWeight: 700, color: TENSI_COLORS.blueberry }}>Tanya AI TensiCare</div>
            <span
              style={{
                fontSize: 13.5,
                fontWeight: 700,
                padding: '6px 14px',
                borderRadius: 999,
                backgroundColor: TENSI_COLORS.plate,
                color: TENSI_COLORS.berry,
              }}
            >
              Privasi Aktif
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div
              style={{
                backgroundColor: TENSI_COLORS.blueberry,
                color: TENSI_COLORS.plate,
                padding: '16px 22px',
                borderRadius: 20,
                fontSize: 18.5,
                maxWidth: '88%',
                lineHeight: 1.4,
              }}
            >
              Tensi saya sudah 120/80, boleh berhenti minum obat dan ganti jamu saja?
            </div>
          </div>

          <div
            style={{
              opacity: replyAlpha,
              backgroundColor: TENSI_COLORS.plate,
              borderRadius: 20,
              padding: '20px 22px',
              fontSize: 18,
              lineHeight: 1.5,
              color: TENSI_COLORS.blueberry,
            }}
          >
            <strong>Jangan menghentikan obat tanpa arahan dokter.</strong> Angka 120/80 menandakan obat sedang bekerja menjaga pembuluh darah Anda tetap stabil.
            <div style={{ marginTop: 10, fontSize: 14, fontWeight: 700, color: TENSI_COLORS.berry }}>
              Sumber: PERHI/InaSH · BPOM PIO Nas
            </div>
          </div>

          <div
            style={{
              opacity: guardAlpha,
              padding: '14px 20px',
              borderRadius: 16,
              backgroundColor: TENSI_COLORS.alertCoralSoft,
              border: `1.5px solid ${TENSI_COLORS.alertCoral}`,
              color: TENSI_COLORS.alertCoral,
              fontSize: 16,
              fontWeight: 700,
              textAlign: 'center',
            }}
          >
            Guardrail Aktif: Kondisi Kritis ≥ 180/120 → Segera IGD / 119
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
