import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

interface LogoRevealProps {
  variant?: 'light' | 'dark';
  scale?: number;
  showWordmark?: boolean;
  subtitle?: string;
  startFrame?: number;
}

export const LogoReveal: React.FC<LogoRevealProps> = ({
  variant = 'light',
  scale = 1,
  showWordmark = true,
  subtitle,
  startFrame = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = Math.max(0, frame - startFrame);

  const emblemSpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 110, mass: 0.9 },
  });

  const pulseProgress = interpolate(localFrame, [8, 36], [60, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const wordmarkReveal = spring({
    frame: Math.max(0, localFrame - 10),
    fps,
    config: { damping: 18, stiffness: 100 },
  });

  const subtitleOpacity = interpolate(localFrame, [18, 34], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const ringScale = interpolate(emblemSpring, [0, 1], [0.7, 1]);
  const ringOpacity = interpolate(localFrame, [0, 22, 48], [0, 0.55, 0.2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const isLight = variant === 'light';
  const heartFill = isLight ? TENSI_COLORS.plate : TENSI_COLORS.blueberry;
  const pulseStroke = isLight ? TENSI_COLORS.blueberry : TENSI_COLORS.plate;
  const textColor = isLight ? TENSI_COLORS.plate : TENSI_COLORS.blueberry;
  const subColor = isLight ? 'rgba(231, 226, 222, 0.84)' : TENSI_COLORS.berry;

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `scale(${scale})`,
        fontFamily: TENSI_FONT.sans,
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 24,
        }}
      >
        {/* Emblem with concentric glow ring */}
        <div
          style={{
            position: 'relative',
            width: 96,
            height: 96,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `scale(${interpolate(emblemSpring, [0, 1], [0.72, 1])})`,
            opacity: interpolate(emblemSpring, [0, 0.4], [0, 1], { extrapolateRight: 'clamp' }),
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: -14,
              borderRadius: '9999px',
              border: `1.5px solid ${isLight ? 'rgba(231,226,222,0.35)' : 'rgba(92,107,138,0.28)'}`,
              transform: `scale(${ringScale * 1.15})`,
              opacity: ringOpacity,
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '28px',
              background: isLight ? 'rgba(255,255,255,0.08)' : 'rgba(231,226,222,0.55)',
              border: `1px solid ${isLight ? 'rgba(231,226,222,0.22)' : 'rgba(47,58,85,0.12)'}`,
              boxShadow: isLight
                ? '0 24px 48px -12px rgba(0, 0, 0, 0.45)'
                : '0 20px 44px -14px rgba(47, 58, 85, 0.22)',
            }}
          />

          {/* Exact BrandMark Heart-ECG Geometry */}
          <svg
            width="64"
            height="64"
            viewBox="0 0 40 40"
            fill="none"
            style={{ position: 'relative', zIndex: 2 }}
          >
            <path
              d="M20 34.5C20 34.5 5.5 25.3 5.5 14.8C5.5 10.1 9.2 6.5 13.8 6.5C16.6 6.5 19.1 7.9 20 10C20.9 7.9 23.4 6.5 26.2 6.5C30.8 6.5 34.5 10.1 34.5 14.8C34.5 25.3 20 34.5 20 34.5Z"
              fill={heartFill}
            />
            <path
              d="M10.5 19.5H15L17.3 14.2L20.5 24.5L23.2 17.5L25.1 19.5H29.5"
              stroke={pulseStroke}
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="60"
              strokeDashoffset={pulseProgress}
            />
          </svg>
        </div>

        {/* Wordmark */}
        {showWordmark && (
          <div style={{ overflow: 'hidden' }}>
            <div
              style={{
                transform: `translateY(${interpolate(wordmarkReveal, [0, 1], [48, 0])}px)`,
                opacity: interpolate(wordmarkReveal, [0, 0.5], [0, 1], {
                  extrapolateRight: 'clamp',
                }),
              }}
            >
              <div
                style={{
                  fontSize: 64,
                  fontWeight: 700,
                  letterSpacing: `${interpolate(wordmarkReveal, [0, 1], [0.06, -0.02])}em`,
                  color: textColor,
                  lineHeight: 1.05,
                  whiteSpace: 'nowrap',
                }}
              >
                TENSI CARE
              </div>
            </div>
          </div>
        )}
      </div>

      {subtitle && (
        <div
          style={{
            marginTop: 22,
            opacity: subtitleOpacity,
            transform: `translateY(${interpolate(subtitleOpacity, [0, 1], [12, 0])}px)`,
            fontSize: 22,
            fontWeight: 500,
            color: subColor,
            letterSpacing: '0.02em',
            textAlign: 'center',
          }}
        >
          {subtitle}
        </div>
      )}
    </div>
  );
};
