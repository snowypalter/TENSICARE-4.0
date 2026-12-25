import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { TENSI_FONT } from '../theme';

interface AnimatedTextProps {
  text: string;
  startFrame?: number;
  style?: React.CSSProperties;
  direction?: 'up' | 'left';
  distance?: number;
}

export const AnimatedText: React.FC<AnimatedTextProps> = ({
  text,
  startFrame = 0,
  style,
  direction = 'up',
  distance = 44,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: { damping: 19, stiffness: 115, mass: 0.85 },
  });

  const opacity = interpolate(progress, [0, 0.45], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const offset = interpolate(progress, [0, 1], [distance, 0]);
  const transform =
    direction === 'up' ? `translate3d(0, ${offset}px, 0)` : `translate3d(${offset}px, 0, 0)`;

  return (
    <div style={{ overflow: 'hidden', display: 'block' }}>
      <div
        style={{
          fontFamily: TENSI_FONT.sans,
          opacity,
          transform,
          ...style,
        }}
      >
        {text}
      </div>
    </div>
  );
};
