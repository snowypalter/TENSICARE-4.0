import React from 'react';
import type { FontScale } from './PatientLayout';

interface TextZoomIconProps {
  scale: FontScale;
  className?: string;
}

/**
 * Custom intuitive SVG icon for text zoom / font enlargement:
 * horizontal paragraph text lines paired with a magnifying glass (+ / -).
 */
export const TextZoomIcon: React.FC<TextZoomIconProps> = ({ scale, className = 'w-[18px] h-[18px]' }) => {
  const lineWidth = scale === 'xlarge' ? 2.3 : scale === 'large' ? 2.1 : 1.9;
  const isMax = scale === 'xlarge';

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {/* Text paragraph lines */}
      <path d="M3.5 6.5h11" strokeWidth={lineWidth} />
      <path d="M3.5 11.5h6" strokeWidth={lineWidth} />
      <path d="M3.5 16.5h4.5" strokeWidth={lineWidth} />

      {/* Magnifying glass lens & handle */}
      <circle cx="15" cy="15" r="4.6" strokeWidth="1.9" />
      <path d="M18.4 18.4l2.4 2.4" strokeWidth="2.1" />

      {/* Plus (zoom in) or Minus (reset back to normal when at max) */}
      {isMax ? (
        <path d="M13.2 15h3.6" strokeWidth="2" />
      ) : (
        <path d="M15 13.2v3.6M13.2 15h3.6" strokeWidth="2" />
      )}
    </svg>
  );
};
