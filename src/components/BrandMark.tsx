import React from 'react';

interface BrandMarkProps {
  variant?: 'dark' | 'light' | 'auto';
  size?: 'sm' | 'md' | 'lg';
  layout?: 'horizontal' | 'stacked';
  showTagline?: boolean;
}

export const TensiCareEmblem: React.FC<{
  variant?: 'dark' | 'light' | 'auto';
  size?: number;
  className?: string;
}> = ({ variant = 'dark', size = 40, className = '' }) => {
  const isLightOnDark = variant === 'light';

  const primaryFillClass = isLightOnDark
    ? 'fill-[#F5F6F3]'
    : variant === 'auto'
      ? 'fill-[#203253] dark:fill-[#EBF0F7]'
      : 'fill-[#203253]';

  const secondaryFillClass = isLightOnDark
    ? 'fill-[#A6BCE0]'
    : variant === 'auto'
      ? 'fill-[#5C6B8A] dark:fill-[#8DA5D1]'
      : 'fill-[#5C6B8A]';

  const secondaryStrokeClass = isLightOnDark
    ? 'stroke-[#A6BCE0]'
    : variant === 'auto'
      ? 'stroke-[#5C6B8A] dark:stroke-[#8DA5D1]'
      : 'stroke-[#5C6B8A]';

  const pulseStrokeClass = isLightOnDark
    ? 'stroke-[#DCE6F7]'
    : variant === 'auto'
      ? 'stroke-[#5C6B8A] dark:stroke-[#9EB5DD]'
      : 'stroke-[#5C6B8A]';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 310 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Outer orbital arcs with dots */}
      <path
        d="M 106 24 C 155 4, 228 15, 273 74"
        className={secondaryStrokeClass}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <circle cx="274" cy="75" r="5.2" className={secondaryFillClass} />
      <path
        d="M 75 250 C 128 295, 198 292, 245 246"
        className={secondaryStrokeClass}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <circle cx="75" cy="250" r="5.2" className={secondaryFillClass} />

      {/* Top center figure */}
      <circle cx="155" cy="50" r="16.5" className={primaryFillClass} />
      <path
        d="M 91 107 C 119 67, 191 67, 220 106 C 216 109, 214 111, 213 111 C 193 101, 169 108, 156 132 C 143 106, 116 101, 91 107 Z"
        className={primaryFillClass}
      />

      {/* Left figure */}
      <circle cx="57" cy="89" r="14.5" className={secondaryFillClass} />
      <path
        d="M 111 129 C 82 115, 58 125, 50 152 C 44 174, 52 199, 67 223 C 42 205, 26 178, 28 149 C 30 115, 62 99, 88 111 C 98 115, 106 122, 111 129 Z"
        className={secondaryFillClass}
      />
      <path
        d="M 76 127 C 64 148, 63 174, 79 199 C 95 222, 121 237, 146 254 C 122 243, 96 232, 78 214 C 57 193, 52 162, 66 133 C 69 129, 73 127, 76 127 Z"
        className={secondaryFillClass}
      />

      {/* Right figure */}
      <circle cx="253" cy="91" r="14.5" className={secondaryFillClass} />
      <path
        d="M 199 130 C 228 116, 252 126, 260 153 C 266 175, 258 200, 243 224 C 268 206, 284 179, 282 150 C 280 116, 248 100, 222 112 C 212 116, 204 123, 199 130 Z"
        className={secondaryFillClass}
      />
      <path
        d="M 234 127 C 246 148, 247 174, 231 199 C 215 222, 189 237, 164 254 C 188 243, 214 232, 232 214 C 253 193, 258 162, 244 133 C 241 129, 237 127, 234 127 Z"
        className={primaryFillClass}
      />

      {/* Heartbeat ECG pulse wave */}
      <path
        d="M 99 178 L 130 178 L 134 182 L 139 170 L 145 181 L 154 145 L 161 208 L 166 173 L 172 178 L 211 178"
        className={pulseStrokeClass}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const TensiCareWordmark: React.FC<{
  variant?: 'dark' | 'light' | 'auto';
  height?: number;
  className?: string;
}> = ({ variant = 'dark', height = 30, className = '' }) => {
  const isLightOnDark = variant === 'light';
  const strokeClass = isLightOnDark
    ? 'stroke-[#F5F6F3]'
    : variant === 'auto'
      ? 'stroke-[#203253] dark:stroke-[#EBF0F7]'
      : 'stroke-[#203253]';
  const fillClass = isLightOnDark
    ? 'fill-[#F5F6F3]'
    : variant === 'auto'
      ? 'fill-[#203253] dark:fill-[#EBF0F7]'
      : 'fill-[#203253]';

  const width = Math.round(height * (664 / 168));

  return (
    <svg
      width={width}
      height={height}
      viewBox="-4 -10 664 168"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* T */}
      <path
        d="M 14 24 C 82 12, 162 2, 238 0"
        className={strokeClass}
        strokeWidth="6.8"
        strokeLinecap="round"
      />
      <path
        d="M 150 2 C 122 42, 96 90, 71 134"
        className={strokeClass}
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* e */}
      <path
        d="M 127 92 C 148 88, 164 74, 159 64 C 154 56, 135 66, 130 84 C 125 101, 139 108, 166 94"
        className={strokeClass}
        strokeWidth="6.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* n */}
      <path
        d="M 166 94 C 180 82, 191 68, 194 63 C 187 78, 181 92, 178 101 C 188 83, 207 67, 215 69 C 221 71, 211 92, 213 101 C 216 108, 232 96, 250 83"
        className={strokeClass}
        strokeWidth="6.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* s */}
      <path
        d="M 250 83 C 261 72, 269 62, 271 58 C 266 68, 273 82, 269 96 C 265 109, 249 120, 245 115 C 241 110, 259 97, 298 84"
        className={strokeClass}
        strokeWidth="6.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* i */}
      <path
        d="M 298 84 C 308 77, 316 69, 318 65 C 311 81, 305 94, 310 101 C 316 108, 338 95, 366 78"
        className={strokeClass}
        strokeWidth="6.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="328" cy="43" r="4.6" className={fillClass} />
      {/* C */}
      <path
        d="M 455 22 C 470 4, 468 -4, 452 0 C 428 6, 382 54, 366 94 C 352 130, 370 144, 396 130 C 422 116, 454 84, 471 62"
        className={strokeClass}
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* a */}
      <path
        d="M 488 74 C 484 65, 468 69, 459 83 C 452 95, 457 104, 469 97 C 479 91, 489 77, 492 69 C 487 82, 486 95, 493 97 C 500 99, 519 86, 534 74"
        className={strokeClass}
        strokeWidth="6.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* r */}
      <path
        d="M 534 74 C 542 66, 547 57, 544 54 C 540 51, 533 58, 537 65 C 540 70, 547 68, 549 70 C 542 83, 534 97, 539 102 C 545 106, 565 89, 583 76"
        className={strokeClass}
        strokeWidth="6.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* e */}
      <path
        d="M 583 76 C 596 74, 609 64, 606 57 C 602 51, 583 61, 577 81 C 572 99, 587 108, 614 91 C 625 84, 635 76, 641 70"
        className={strokeClass}
        strokeWidth="6.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const BrandMark: React.FC<BrandMarkProps> = ({
  variant = 'dark',
  size = 'md',
  layout = 'horizontal',
  showTagline = false,
}) => {
  const isLightOnDark = variant === 'light';

  const dividerColor = isLightOnDark
    ? 'bg-white/25'
    : variant === 'auto'
      ? 'bg-[#203253]/20 dark:bg-white/20'
      : 'bg-[#203253]/20';

  const taglineColor = isLightOnDark
    ? 'text-[#DCE6F7]'
    : variant === 'auto'
      ? 'text-[#5C6B8A] dark:text-[#8DA5D1]'
      : 'text-[#5C6B8A]';

  if (layout === 'stacked') {
    const emblemSize = size === 'lg' ? 76 : size === 'sm' ? 48 : 62;
    const wordHeight = size === 'lg' ? 42 : size === 'sm' ? 28 : 34;

    return (
      <span className="inline-flex flex-col items-center gap-2 select-none">
        <TensiCareEmblem variant={variant} size={emblemSize} />
        <TensiCareWordmark variant={variant} height={wordHeight} />
        <span className="sr-only">TensiCare</span>
        {showTagline && (
          <span className={`inline-flex items-center gap-2 text-[0.6875rem] sm:text-xs font-medium tracking-wide ${taglineColor}`}>
            <span className={`w-4 h-px ${dividerColor}`} aria-hidden="true" />
            <span>Pahami • Kendalikan • Hidup Lebih Sehat</span>
            <span className={`w-4 h-px ${dividerColor}`} aria-hidden="true" />
          </span>
        )}
      </span>
    );
  }

  if (size === 'md') {
    return (
      <span className="inline-flex items-center gap-[6px] sm:gap-[10px] whitespace-nowrap shrink-0 select-none">
        <TensiCareEmblem
          variant={variant}
          size={38}
          className="w-[26px] h-[26px] sm:w-[38px] sm:h-[38px] shrink-0"
        />
        <span
          aria-hidden="true"
          className={`w-px h-[20px] sm:h-[28px] ${dividerColor} shrink-0`}
        />
        <span className="inline-flex flex-col items-start justify-center">
          <TensiCareWordmark
            variant={variant}
            height={29}
            className="h-[18px] sm:h-[29px] w-auto shrink-0"
          />
          {showTagline && (
            <span className={`text-[0.625rem] font-medium tracking-wide leading-tight mt-0.5 ${taglineColor}`}>
              Pahami • Kendalikan • Hidup Lebih Sehat
            </span>
          )}
        </span>
        <span className="sr-only">TensiCare</span>
      </span>
    );
  }

  const emblemSize = size === 'lg' ? 44 : 30;
  const wordHeight = size === 'lg' ? 34 : 24;
  const dividerH = size === 'lg' ? 'h-8' : 'h-5';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <TensiCareEmblem variant={variant} size={emblemSize} />
      <span aria-hidden="true" className={`w-px ${dividerH} ${dividerColor} shrink-0`} />
      <span className="inline-flex flex-col items-start justify-center">
        <TensiCareWordmark variant={variant} height={wordHeight} />
        {showTagline && (
          <span className={`text-[0.625rem] font-medium tracking-wide leading-tight mt-0.5 ${taglineColor}`}>
            Pahami • Kendalikan • Hidup Lebih Sehat
          </span>
        )}
      </span>
      <span className="sr-only">TensiCare</span>
    </span>
  );
};

export const BotanicalCorner: React.FC<{ className?: string; flip?: boolean }> = ({
  className = '',
  flip = false,
}) => (
  <svg
    viewBox="0 0 180 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={`pointer-events-none select-none ${flip ? 'scale-x-[-1] scale-y-[-1]' : ''} ${className}`}
  >
    <path
      d="M12 168C48 126 88 86 154 34"
      stroke="#5C6B8A"
      strokeOpacity="0.28"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M44 134C22 126 16 104 34 86C52 94 58 116 44 134Z"
      fill="#5C6B8A"
      fillOpacity="0.18"
    />
    <path
      d="M78 102C60 80 68 54 92 48C104 68 98 92 78 102Z"
      fill="#2F3A55"
      fillOpacity="0.13"
    />
    <path
      d="M106 82C128 84 148 70 150 48C130 46 112 60 106 82Z"
      fill="#5C6B8A"
      fillOpacity="0.20"
    />
    <path
      d="M52 146C76 156 102 144 108 120C84 114 60 124 52 146Z"
      fill="#E7E2DE"
      fillOpacity="0.9"
    />
  </svg>
);
