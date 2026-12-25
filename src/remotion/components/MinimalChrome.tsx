import React from 'react';
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { TENSI_COLORS, TENSI_FONT } from '../theme';

interface MinimalChromeProps {
  /** Total video frames (for bottom progress line) */
  totalFrames: number;
  /** Video series label (top-left) */
  seriesLabel: string;
  /** 0-based active scene index */
  activeStep: number;
  /** Total steps (5) */
  totalSteps?: number;
  /** Current scene subtitle text */
  subtitle: string;
  /** Dark or light scene surface */
  mode?: 'dark' | 'light';
  /** Current scene duration frames (for local fade) */
  sceneDuration: number;
  /** Audio clip relative to public/ */
  audioFile: string;
  /** Delay frames before voice-over plays */
  audioStartOffset: number;
}

export const MinimalChrome: React.FC<MinimalChromeProps> = ({
  totalFrames,
  seriesLabel,
  activeStep,
  totalSteps = 5,
  subtitle,
  mode = 'light',
  sceneDuration,
  audioFile,
  audioStartOffset,
}) => {
  const frame = useCurrentFrame(); // Local frame inside Sequence
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;
  const isDark = mode === 'dark';

  // Estimate global frame approximately for timeline progress? Passed scenes know their index,
  // better to render the global bar from the parent composition! Here we only handle scene audio + subtitle.
  const subFadeIn = interpolate(frame, [Math.max(0, audioStartOffset - 4), audioStartOffset + 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subFadeOut = interpolate(frame, [sceneDuration - 16, sceneDuration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subOpacity = Math.min(subFadeIn, subFadeOut);

  const labelOpacity = interpolate(frame, [0, 12, sceneDuration - 10, sceneDuration], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Suppress unused variable warning while keeping API explicit
  void totalFrames;

  return (
    <>
      <Sequence from={audioStartOffset} layout="none">
        <Audio src={staticFile(audioFile)} volume={1} />
      </Sequence>

      {/* Top minimal header bar */}
      <div
        style={{
          position: 'absolute',
          top: isPortrait ? 44 : 30,
          left: isPortrait ? 44 : 64,
          right: isPortrait ? 44 : 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: labelOpacity,
          fontFamily: TENSI_FONT.sans,
          pointerEvents: 'none',
          zIndex: 20,
        }}
      >
        <div
          style={{
            fontSize: isPortrait ? 16 : 14,
            fontWeight: 700,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: isDark ? 'rgba(231, 226, 222, 0.72)' : TENSI_COLORS.berry,
          }}
        >
          {seriesLabel}
        </div>

        {/* Minimal chapter step dots */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {Array.from({ length: totalSteps }).map((_, i) => {
            const isActive = i === activeStep;
            const isPast = i < activeStep;
            return (
              <div
                key={i}
                style={{
                  width: isActive ? 28 : 8,
                  height: 8,
                  borderRadius: 999,
                  backgroundColor: isDark
                    ? isActive
                      ? TENSI_COLORS.plate
                      : isPast
                        ? 'rgba(231,226,222,0.55)'
                        : 'rgba(231,226,222,0.22)'
                    : isActive
                      ? TENSI_COLORS.blueberry
                      : isPast
                        ? TENSI_COLORS.berry
                        : 'rgba(47,58,85,0.18)',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Minimalist Indonesian Subtitle Pill */}
      <div
        style={{
          position: 'absolute',
          left: isPortrait ? 36 : 96,
          right: isPortrait ? 36 : 96,
          bottom: isPortrait ? 58 : 34,
          display: 'flex',
          justifyContent: 'center',
          opacity: subOpacity,
          transform: `translateY(${interpolate(subFadeIn, [0, 1], [10, 0])}px)`,
          pointerEvents: 'none',
          zIndex: 25,
        }}
      >
        <div
          style={{
            maxWidth: isPortrait ? '100%' : 1240,
            padding: isPortrait ? '16px 26px' : '14px 30px',
            borderRadius: 999,
            backgroundColor: isDark ? 'rgba(14, 20, 32, 0.82)' : 'rgba(47, 58, 85, 0.92)',
            border: '1px solid rgba(231, 226, 222, 0.2)',
            boxShadow: '0 14px 34px -12px rgba(15, 23, 42, 0.35)',
            fontFamily: TENSI_FONT.sans,
            fontSize: isPortrait ? 24 : 23,
            fontWeight: 500,
            lineHeight: 1.4,
            color: TENSI_COLORS.plate,
            textAlign: 'center',
            letterSpacing: '-0.005em',
          }}
        >
          {subtitle}
        </div>
      </div>
    </>
  );
};

/** Global hairline progress bar rendered once at composition root */
export const GlobalProgressHairline: React.FC<{ totalFrames: number }> = ({ totalFrames }) => {
  const frame = useCurrentFrame();
  const pct = interpolate(frame, [0, Math.max(1, totalFrames - 1)], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 40 }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 5,
          backgroundColor: 'rgba(231, 226, 222, 0.2)',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            backgroundColor: TENSI_COLORS.yogurt,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
