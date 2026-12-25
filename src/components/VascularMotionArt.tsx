import React, { useId } from 'react';
import { useReducedMotion } from 'motion/react';

/**
 * Architectural deep-blue bloodstream & arterial current backdrop for the landing hero.
 * Crafted cleanly in TENSI CARE's signature navy-blue & soft slate-blue spectrum.
 */
export const HeroBloodstreamBackdrop: React.FC<{ className?: string }> = ({ className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const reducedMotion = useReducedMotion();

  const streamGrad1 = `tc-hero-vessel-1-${uid}`;
  const streamGrad2 = `tc-hero-vessel-2-${uid}`;
  const orbGrad = `tc-hero-orb-${uid}`;
  const pathAId = `tc-vessel-path-a-${uid}`;
  const pathBId = `tc-vessel-path-b-${uid}`;
  const pathCId = `tc-vessel-path-c-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {/* Atmospheric soft blue luminous washes */}
      <div
        className="tc-float-soft absolute -top-28 -left-24 w-[440px] h-[440px] rounded-full opacity-55"
        style={{
          background:
            'radial-gradient(circle at center, rgba(114, 138, 184, 0.34) 0%, rgba(47, 58, 85, 0) 70%)',
        }}
      />
      <div
        className="tc-float-soft absolute -bottom-32 right-[-6%] w-[520px] h-[520px] rounded-full opacity-60"
        style={{
          animationDelay: '-3s',
          background:
            'radial-gradient(circle at center, rgba(164, 184, 220, 0.28) 0%, rgba(47, 58, 85, 0) 72%)',
        }}
      />

      <svg
        viewBox="0 0 1440 680"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id={streamGrad1} x1="0%" y1="50%" x2="100%" y2="30%">
            <stop offset="0%" stopColor="#6D84B0" stopOpacity="0.14" />
            <stop offset="45%" stopColor="#9DB3D8" stopOpacity="0.45" />
            <stop offset="85%" stopColor="#D6E1F2" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#5C6B8A" stopOpacity="0.12" />
          </linearGradient>

          <linearGradient id={streamGrad2} x1="100%" y1="20%" x2="0%" y2="85%">
            <stop offset="0%" stopColor="#8CA4CF" stopOpacity="0.12" />
            <stop offset="50%" stopColor="#B8C9E8" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#5C6B8A" stopOpacity="0.1" />
          </linearGradient>

          <radialGradient id={orbGrad} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#EAF0FA" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#94ACD6" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#5C6B8A" stopOpacity="0" />
          </radialGradient>

          {/* Primary arterial vessel arcs */}
          <path
            id={pathAId}
            d="M-80 480 C 210 385, 420 555, 740 365 C 1020 198, 1230 295, 1520 130"
          />
          <path
            id={pathBId}
            d="M-60 565 C 280 465, 510 610, 820 445 C 1080 306, 1275 375, 1510 245"
          />
          <path
            id={pathCId}
            d="M-90 195 C 240 275, 465 110, 810 215 C 1095 302, 1290 165, 1520 210"
          />
        </defs>

        {/* Translucent outer vessel sheath */}
        <use
          href={`#${pathAId}`}
          stroke={`url(#${streamGrad1})`}
          strokeWidth="36"
          strokeLinecap="round"
          opacity="0.22"
        />
        <use
          href={`#${pathBId}`}
          stroke={`url(#${streamGrad2})`}
          strokeWidth="26"
          strokeLinecap="round"
          opacity="0.18"
        />

        {/* Crisp inner arterial stream lines */}
        <use
          href={`#${pathAId}`}
          stroke={`url(#${streamGrad1})`}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <use
          href={`#${pathBId}`}
          stroke={`url(#${streamGrad2})`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <use
          href={`#${pathCId}`}
          stroke={`url(#${streamGrad2})`}
          strokeWidth="1.25"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Animated vascular current streams (composite stroke-dashoffset) */}
        <use
          href={`#${pathAId}`}
          stroke="#DCE6F7"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeDasharray="36 124 14 146"
          className="tc-stream-line"
          opacity="0.72"
        />
        <use
          href={`#${pathBId}`}
          stroke="#A8BEE2"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="24 150 10 236"
          className="tc-stream-line-reverse"
          opacity="0.58"
        />
        <use
          href={`#${pathCId}`}
          stroke="#C7D6EE"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="18 142 8 152"
          className="tc-stream-line"
          opacity="0.52"
        />

        {/* Quiet arterial pulse wave along lower horizon */}
        <path
          d="M 40 622 L 320 622 L 348 622 L 364 596 L 382 642 L 398 584 L 414 636 L 428 622 L 1040 622 L 1064 622 L 1078 602 L 1094 638 L 1108 592 L 1122 630 L 1136 622 L 1410 622"
          stroke="#B3C6E6"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.28"
        />

        {/* Flowing blue plasma droplets gliding along vascular curves */}
        {!reducedMotion && (
          <>
            <g>
              <circle r="11" fill={`url(#${orbGrad})`} opacity="0.75" />
              <circle r="3.4" fill="#EFF5FF" opacity="0.95" />
              <animateMotion dur="13s" repeatCount="indefinite" rotate="auto">
                <mpath href={`#${pathAId}`} />
              </animateMotion>
            </g>
            <g>
              <circle r="9" fill={`url(#${orbGrad})`} opacity="0.6" />
              <circle r="2.8" fill="#DCE8FA" opacity="0.9" />
              <animateMotion dur="13s" begin="-6.5s" repeatCount="indefinite" rotate="auto">
                <mpath href={`#${pathAId}`} />
              </animateMotion>
            </g>
            <g>
              <circle r="8.5" fill={`url(#${orbGrad})`} opacity="0.55" />
              <circle r="2.5" fill="#CFE0F7" opacity="0.88" />
              <animateMotion dur="17s" begin="-4s" repeatCount="indefinite" rotate="auto">
                <mpath href={`#${pathBId}`} />
              </animateMotion>
            </g>
            <g>
              <circle r="7" fill={`url(#${orbGrad})`} opacity="0.5" />
              <circle r="2.2" fill="#DCE8FA" opacity="0.85" />
              <animateMotion dur="19s" begin="-9s" repeatCount="indefinite" rotate="auto">
                <mpath href={`#${pathCId}`} />
              </animateMotion>
            </g>
          </>
        )}
      </svg>
    </div>
  );
};

/**
 * Smooth horizontal blue vascular stream wave dividing light homepage sections.
 */
export const BloodstreamDivider: React.FC<{ className?: string }> = ({ className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `tc-div-grad-${uid}`;
  const waveId = `tc-div-wave-${uid}`;
  const reducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden py-0.5 select-none pointer-events-none ${className}`}
    >
      <svg
        viewBox="0 0 1200 46"
        fill="none"
        preserveAspectRatio="none"
        className="w-full h-5 sm:h-7 block"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#5C6B8A" stopOpacity="0.06" />
            <stop offset="28%" stopColor="#5C6B8A" stopOpacity="0.34" />
            <stop offset="50%" stopColor="#2F3A55" stopOpacity="0.48" />
            <stop offset="72%" stopColor="#5C6B8A" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#5C6B8A" stopOpacity="0.06" />
          </linearGradient>
          <path
            id={waveId}
            d="M0 24 C 180 6, 360 40, 560 22 C 760 4, 960 40, 1200 20"
          />
        </defs>

        <use
          href={`#${waveId}`}
          stroke={`url(#${gradId})`}
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.16"
        />
        <use
          href={`#${waveId}`}
          stroke={`url(#${gradId})`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M0 28 C 210 42, 410 8, 630 26 C 850 42, 1030 10, 1200 28"
          stroke={`url(#${gradId})`}
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.7"
        />
        <use
          href={`#${waveId}`}
          stroke="#5C6B8A"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray="24 136 10 150"
          className="tc-stream-line dark:stroke-[#8DA5D1]"
          opacity="0.48"
        />

        {!reducedMotion && (
          <g>
            <circle r="5" fill="#5C6B8A" className="dark:fill-[#8DA5D1]" opacity="0.28" />
            <circle r="2.2" fill="#2F3A55" className="dark:fill-[#DCE6F7]" opacity="0.78" />
            <animateMotion dur="11s" repeatCount="indefinite" rotate="auto">
              <mpath href={`#${waveId}`} />
            </animateMotion>
          </g>
        )}
      </svg>
    </div>
  );
};

/**
 * Refined blue pulse ribbon ornament paired under editorial serif headings.
 */
export const ArterialPulseAccent: React.FC<{ className?: string; tone?: 'dark' | 'light' }> = ({
  className = '',
  tone = 'dark',
}) => {
  const strokeClass =
    tone === 'light'
      ? 'stroke-[#C7D6EE] fill-[#C7D6EE]'
      : 'stroke-[#5C6B8A] fill-[#5C6B8A] dark:stroke-[#8DA5D1] dark:fill-[#8DA5D1]';
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 132 18"
      fill="none"
      className={`w-28 h-4 ${className}`}
    >
      <path
        d="M2 10 L38 10 L46 10 L51 3 L57 15 L63 2 L68 13 L73 10 L130 10"
        className={strokeClass}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.78"
      />
      <circle cx="51" cy="3" r="1.4" className={strokeClass} opacity="0.65" />
    </svg>
  );
};

/**
 * Sculptural blue vascular ribbon sweep for the closing CTA band.
 */
export const ClosingBloodstreamWave: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const gradId = `tc-close-grad-${uid}`;
  const streamId = `tc-close-stream-${uid}`;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 900 320"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 w-full h-full select-none"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#5C6B8A" stopOpacity="0.1" />
          <stop offset="50%" stopColor="#9AB2DC" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#DCE6F7" stopOpacity="0.25" />
        </linearGradient>
        <path
          id={streamId}
          d="M-40 275 C 180 215, 360 295, 580 165 C 720 82, 825 96, 940 35"
        />
      </defs>

      <use
        href={`#${streamId}`}
        stroke={`url(#${gradId})`}
        strokeWidth="34"
        strokeLinecap="round"
        opacity="0.22"
      />
      <use
        href={`#${streamId}`}
        stroke={`url(#${gradId})`}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <use
        href={`#${streamId}`}
        stroke="#DCE8FA"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="28 132 12 148"
        className="tc-stream-line"
        opacity="0.65"
      />
      <path
        d="M-30 310 C 210 250, 420 315, 650 205 C 780 142, 855 155, 940 110"
        stroke={`url(#${gradId})`}
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  );
};
