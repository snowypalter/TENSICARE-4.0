import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlowBackground } from '../components/GlowBackground';
import { TensiCareCrest } from '../components/TensiCareCrest';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

export interface OpeningSceneProps {
  duration: number;
  title?: string;
  subtitle?: string;
  tags?: string[];
}

export const OpeningScene: React.FC<OpeningSceneProps> = ({
  duration,
  title,
  subtitle = 'Edukasi Hipertensi · Panduan Obat · Pantau Tensi',
  tags = [],
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;

  const entry = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exit = interpolate(frame, [duration - 16, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subSpring = spring({ frame: Math.max(0, frame - 22), fps, config: { damping: 22, stiffness: 100 } });
  const ringScale = interpolate(frame, [0, Math.min(duration, 150)], [0.65, 1.35], {
    extrapolateRight: 'clamp',
  });
  const ringOpacity = interpolate(frame, [0, 28, Math.min(duration, 150)], [0, 0.28, 0.08], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(entry, exit),
        fontFamily: TENSI_FONT.sans,
      }}
    >
      <GlowBackground mode="dark" accentIntensity={1} showPulseTrail />

      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          padding: isPortrait ? '120px 64px 180px' : '80px 140px 128px',
          textAlign: 'center',
        }}
      >
        {/* Subtle single pulse ring */}
        <div
          style={{
            position: 'absolute',
            width: isPortrait ? 420 : 520,
            height: isPortrait ? 420 : 520,
            borderRadius: '9999px',
            border: '1px solid rgba(231, 226, 222, 0.35)',
            transform: `scale(${ringScale})`,
            opacity: ringOpacity,
            pointerEvents: 'none',
          }}
        />

        <TensiCareCrest variant="light" scale={isPortrait ? 0.88 : 1.05} startFrame={4} />

        {title && (
          <div
            style={{
              marginTop: 40,
              fontSize: isPortrait ? 44 : 52,
              fontWeight: 700,
              letterSpacing: '-0.025em',
              color: TENSI_COLORS.plate,
              lineHeight: 1.15,
              maxWidth: 980,
              opacity: interpolate(subSpring, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' }),
              transform: `translateY(${interpolate(subSpring, [0, 1], [16, 0])}px)`,
            }}
          >
            {title}
          </div>
        )}

        <div
          style={{
            marginTop: title ? 18 : 34,
            fontSize: isPortrait ? 24 : 24,
            fontWeight: 400,
            color: 'rgba(231, 226, 222, 0.84)',
            maxWidth: 820,
            lineHeight: 1.45,
            opacity: interpolate(frame, [26, 44], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          {subtitle}
        </div>

        {tags.length > 0 && (
          <div
            style={{
              marginTop: 38,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 18,
              fontSize: 16,
              fontWeight: 600,
              letterSpacing: '0.04em',
              color: 'rgba(231, 226, 222, 0.72)',
              opacity: interpolate(frame, [42, 62], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            {tags.map((tag, idx) => (
              <React.Fragment key={tag}>
                {idx > 0 && <span style={{ opacity: 0.35 }}>·</span>}
                <span>{tag}</span>
              </React.Fragment>
            ))}
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
