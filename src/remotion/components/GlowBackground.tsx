import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { TENSI_COLORS } from '../theme';

interface GlowBackgroundProps {
  mode?: 'dark' | 'light';
  accentIntensity?: number;
  showGrid?: boolean;
  showPulseTrail?: boolean;
}

/**
 * Refined minimalist-modern background for TensiCare videos:
 * Clean 5-color palette, ultra-subtle radial warmth, restrained geometry, zero noisy particles.
 */
export const GlowBackground: React.FC<GlowBackgroundProps> = ({
  mode = 'dark',
  accentIntensity = 1,
  showGrid = false,
  showPulseTrail = false,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const isDark = mode === 'dark';
  const baseBg = isDark
    ? `linear-gradient(150deg, ${TENSI_COLORS.blueberryNight} 0%, ${TENSI_COLORS.blueberryDeep} 52%, ${TENSI_COLORS.blueberry} 100%)`
    : `linear-gradient(165deg, ${TENSI_COLORS.plate} 0%, ${TENSI_COLORS.plate} 66%, #ECE8E4 100%)`;

  const driftX = interpolate(Math.sin(frame * 0.014), [-1, 1], [-45, 45]);
  const driftY = interpolate(Math.cos(frame * 0.012), [-1, 1], [-30, 30]);
  const pulseOffset = interpolate(frame, [0, 140], [1200, 0]);

  return (
    <AbsoluteFill style={{ background: baseBg, overflow: 'hidden' }}>
      {/* Soft single ambient radial glow */}
      <div
        style={{
          position: 'absolute',
          left: width * 0.18 + driftX,
          top: height * 0.06 + driftY,
          width: width * 0.56,
          height: width * 0.56,
          borderRadius: '9999px',
          background: isDark
            ? `radial-gradient(circle, rgba(92, 107, 138, ${0.28 * accentIntensity}) 0%, rgba(92, 107, 138, 0) 68%)`
            : `radial-gradient(circle, rgba(92, 107, 138, ${0.08 * accentIntensity}) 0%, rgba(92, 107, 138, 0) 68%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Restrained hairline grid (off by default for maximal minimalism) */}
      {showGrid && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: isDark
              ? 'linear-gradient(to right, rgba(231,226,222,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(231,226,222,0.03) 1px, transparent 1px)'
              : 'linear-gradient(to right, rgba(47,58,85,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(47,58,85,0.03) 1px, transparent 1px)',
            backgroundSize: '120px 120px',
            maskImage: 'radial-gradient(circle at center, rgba(0,0,0,0.6) 10%, rgba(0,0,0,0) 80%)',
            WebkitMaskImage:
              'radial-gradient(circle at center, rgba(0,0,0,0.6) 10%, rgba(0,0,0,0) 80%)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Calm subtle ECG horizon line */}
      {showPulseTrail && (
        <svg
          width={width}
          height={height * 0.28}
          viewBox="0 0 1920 300"
          fill="none"
          style={{
            position: 'absolute',
            left: 0,
            top: height * 0.36,
            opacity: isDark ? 0.16 : 0.1,
            pointerEvents: 'none',
          }}
        >
          <path
            d="M0 160 H520 L558 160 L584 114 L614 212 L646 84 L678 192 L704 160 H1220 L1254 160 L1278 124 L1304 202 L1334 94 L1364 186 L1390 160 H1920"
            stroke={isDark ? TENSI_COLORS.yogurt : TENSI_COLORS.berry}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1200"
            strokeDashoffset={pulseOffset}
          />
        </svg>
      )}
    </AbsoluteFill>
  );
};
