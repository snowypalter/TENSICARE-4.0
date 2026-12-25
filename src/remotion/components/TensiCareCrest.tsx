import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

interface TensiCareCrestProps {
  variant?: 'light' | 'dark';
  slogan?: string;
  scale?: number;
  startFrame?: number;
  showSloganAbove?: boolean;
}

/**
 * Updated minimalist TensiCare brand crest:
 * Places slogan ABOVE the sculptural 5-color TensiCare wordmark,
 * with NO duplicate emblem icon inside the crest capsule.
 */
export const TensiCareCrest: React.FC<TensiCareCrestProps> = ({
  variant = 'light',
  slogan = 'PAHAMI · KENDALIKAN · HIDUP LEBIH SEHAT',
  scale = 1,
  startFrame = 0,
  showSloganAbove = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);

  const reveal = spring({
    frame: local,
    fps,
    config: { damping: 20, stiffness: 110, mass: 0.9 },
  });

  const sloganOpacity = interpolate(local, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const crestY = interpolate(reveal, [0, 1], [18, 0]);
  const crestOpacity = interpolate(reveal, [0, 0.5], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const isLight = variant === 'light';

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 18,
        transform: `scale(${scale})`,
        fontFamily: TENSI_FONT.sans,
      }}
    >
      {showSloganAbove && (
        <div
          style={{
            opacity: sloganOpacity,
            transform: `translateY(${interpolate(sloganOpacity, [0, 1], [8, 0])}px)`,
            fontSize: 16,
            fontWeight: 600,
            letterSpacing: '0.26em',
            textTransform: 'uppercase',
            color: isLight ? 'rgba(231, 226, 222, 0.86)' : TENSI_COLORS.berry,
            textAlign: 'center',
          }}
        >
          {slogan}
        </div>
      )}

      {/* Sculptural 5-color TensiCare capsule crest (wordmark only, no duplicate logo) */}
      <div
        style={{
          opacity: crestOpacity,
          transform: `translateY(${crestY}px)`,
          position: 'relative',
          padding: '20px 52px',
          borderRadius: 999,
          background: isLight
            ? 'linear-gradient(135deg, rgba(47,58,85,0.92) 0%, rgba(30,39,59,0.96) 100%)'
            : 'linear-gradient(135deg, #2F3A55 0%, #3E4C6E 100%)',
          border: isLight
            ? '1px solid rgba(231, 226, 222, 0.34)'
            : '1px solid rgba(47, 58, 85, 0.16)',
          boxShadow: isLight
            ? '0 22px 54px -18px rgba(0,0,0,0.5), inset 0 1px 0 rgba(245,246,243,0.28), inset 0 -1px 0 rgba(92,107,138,0.45)'
            : '0 18px 42px -18px rgba(47,58,85,0.34), inset 0 1px 0 rgba(245,246,243,0.25)',
        }}
      >
        {/* Subtle bottom metallic glint */}
        <div
          style={{
            position: 'absolute',
            left: '26%',
            right: '26%',
            bottom: -1,
            height: 2,
            borderRadius: 999,
            background:
              'linear-gradient(90deg, transparent 0%, rgba(231,226,222,0.88) 50%, transparent 100%)',
          }}
        />
        <div
          style={{
            fontSize: 64,
            lineHeight: 1,
            letterSpacing: '-0.025em',
            display: 'flex',
            alignItems: 'baseline',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ fontWeight: 800, color: TENSI_COLORS.plate, fontFamily: TENSI_FONT.sans }}>
            Tensi
          </span>
          <span
            style={{
              fontWeight: 500,
              fontStyle: 'italic',
              color: TENSI_COLORS.yogurt,
              fontFamily: TENSI_FONT.serif,
              marginLeft: 2,
            }}
          >
            Care
          </span>
        </div>
      </div>
    </div>
  );
};
