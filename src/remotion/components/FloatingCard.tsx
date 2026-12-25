import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { TENSI_COLORS } from '../theme';

interface FloatingCardProps {
  children: React.ReactNode;
  startFrame?: number;
  fromX?: number;
  fromY?: number;
  floatAmp?: number;
  floatSpeed?: number;
  floatPhase?: number;
  style?: React.CSSProperties;
}

export const FloatingCard: React.FC<FloatingCardProps> = ({
  children,
  startFrame = 0,
  fromX = 0,
  fromY = 48,
  floatAmp = 6,
  floatSpeed = 0.045,
  floatPhase = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = Math.max(0, frame - startFrame);

  const entrance = spring({
    frame: localFrame,
    fps,
    config: { damping: 18, stiffness: 105, mass: 0.9 },
  });

  const tx = interpolate(entrance, [0, 1], [fromX, 0]);
  const ty =
    interpolate(entrance, [0, 1], [fromY, 0]) +
    Math.sin(frame * floatSpeed + floatPhase) * floatAmp;
  const opacity = interpolate(entrance, [0, 0.35], [0, 1], { extrapolateRight: 'clamp' });
  const scale = interpolate(entrance, [0, 1], [0.95, 1]);

  return (
    <div
      style={{
        backgroundColor: TENSI_COLORS.white,
        borderRadius: 24,
        border: '1px solid rgba(47, 58, 85, 0.12)',
        boxShadow: '0 24px 56px -18px rgba(47, 58, 85, 0.22)',
        opacity,
        transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
