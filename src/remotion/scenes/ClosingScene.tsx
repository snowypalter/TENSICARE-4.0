import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlowBackground } from '../components/GlowBackground';
import { TensiCareCrest } from '../components/TensiCareCrest';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

export interface ClosingSceneProps {
  duration: number;
  headline?: string;
  subheadline?: string;
  ctaLabel?: string;
  badgeText?: string;
}

export const ClosingScene: React.FC<ClosingSceneProps> = ({
  duration,
  headline = 'Kenali Tekanan Darahmu, Jaga Kesehatanmu',
  subheadline = 'Jadikan hidup sehat sebagai kebiasaan setiap hari.',
  ctaLabel = 'TensiCare · Kemenkes · PERHI · WHO',
  badgeText,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;

  const entry = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exit = interpolate(frame, [duration - 22, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const textSpring = spring({ frame: Math.max(0, frame - 14), fps, config: { damping: 20, stiffness: 100 } });
  const dividerW = interpolate(textSpring, [0, 1], [0, 180]);

  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(entry, exit),
        fontFamily: TENSI_FONT.sans,
      }}
    >
      <GlowBackground mode="dark" accentIntensity={1.05} showPulseTrail />

      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          padding: isPortrait ? '120px 64px 180px' : '80px 160px 128px',
          textAlign: 'center',
        }}
      >
        <TensiCareCrest variant="light" scale={isPortrait ? 0.86 : 0.98} startFrame={4} />

        <div
          style={{
            width: dividerW,
            height: 1.5,
            backgroundColor: 'rgba(231, 226, 222, 0.36)',
            marginTop: 38,
            marginBottom: 32,
          }}
        />

        <div
          style={{
            fontSize: isPortrait ? 40 : 46,
            fontWeight: 700,
            letterSpacing: '-0.025em',
            color: TENSI_COLORS.plate,
            lineHeight: 1.2,
            maxWidth: 960,
            opacity: interpolate(textSpring, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' }),
            transform: `translateY(${interpolate(textSpring, [0, 1], [14, 0])}px)`,
          }}
        >
          {headline}
        </div>

        <div
          style={{
            marginTop: 14,
            fontSize: isPortrait ? 22 : 23,
            fontWeight: 400,
            color: 'rgba(231, 226, 222, 0.82)',
            maxWidth: 760,
            lineHeight: 1.45,
            opacity: interpolate(frame, [24, 42], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          {subheadline}
        </div>

        {badgeText && (
          <div
            style={{
              marginTop: 32,
              padding: '12px 26px',
              borderRadius: 999,
              backgroundColor: 'rgba(245, 246, 243, 0.12)',
              border: '1px solid rgba(231, 226, 222, 0.28)',
              fontSize: 18,
              fontWeight: 600,
              color: TENSI_COLORS.plate,
              opacity: interpolate(frame, [32, 50], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            {badgeText}
          </div>
        )}

        <div
          style={{
            marginTop: 34,
            fontSize: 16,
            fontWeight: 500,
            letterSpacing: '0.06em',
            color: 'rgba(231, 226, 222, 0.62)',
            opacity: interpolate(frame, [36, 54], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          {ctaLabel}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
