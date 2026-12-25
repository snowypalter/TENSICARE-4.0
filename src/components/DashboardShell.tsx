import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  HelpCircle,
  Home,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { TextZoomIcon } from './TextZoomIcon';
import type { AppTheme, FontScale } from './PatientLayout';

export interface DashboardNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badgeCount?: number;
  section?: 'primary' | 'secondary';
}

export interface SidebarProgressCard {
  title: string;
  description: string;
  percent: number; // 0..100
  ctaLabel: string;
  onCtaClick: () => void;
}

interface DashboardShellProps {
  roleLabel: string;
  userName: string;
  userSubtitle: string;
  navItems: DashboardNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onLogout: () => void;
  onGoHome?: () => void;
  onOpenSettings?: () => void;
  onOpenHelp?: () => void;
  primarySectionLabel?: string;
  secondarySectionLabel?: string;
  progressCard?: SidebarProgressCard;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  fontScale: FontScale;
  onChangeFontScale: (scale: FontScale) => void;
  pageTitle: string;
  breadcrumbParent: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

const RAIL_WIDTH = 72;
const DRAWER_WIDTH = 268;
const WAVE_BULGE = 22;
const WAVE_HALF_SPAN = 46;
const ACTIVE_EMBLEM_SHIFT_X = 24;

const SPRING_PANEL = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 34,
  mass: 0.82,
};

const SPRING_WAVE = {
  stiffness: 380,
  damping: 30,
  mass: 0.76,
};

const SPRING_ICON = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 30,
  mass: 0.76,
};

function buildWaveRailPath(
  w: number,
  h: number,
  cy: number,
  bulge = WAVE_BULGE,
  half = WAVE_HALF_SPAN
): string {
  const safeH = Math.max(200, h);
  if (bulge <= 0.4) {
    return `M 0 0 L ${w} 0 L ${w} ${safeH} L 0 ${safeH} Z`;
  }
  const clampedCy = Math.max(half + 10, Math.min(safeH - half - 10, cy));
  const y0 = clampedCy - half;
  const y1 = clampedCy + half;
  const c1 = half * 0.56;
  const c2 = half * 0.42;
  return [
    `M 0 0`,
    `L ${w} 0`,
    `L ${w} ${y0}`,
    `C ${w} ${y0 + c1}, ${w + bulge} ${clampedCy - c2}, ${w + bulge} ${clampedCy}`,
    `C ${w + bulge} ${clampedCy + c2}, ${w} ${y1 - c1}, ${w} ${y1}`,
    `L ${w} ${safeH}`,
    `L 0 ${safeH}`,
    `Z`,
  ].join(' ');
}

function buildWaveEdgeStrokePath(
  w: number,
  h: number,
  cy: number,
  bulge = WAVE_BULGE,
  half = WAVE_HALF_SPAN
): string {
  const safeH = Math.max(200, h);
  if (bulge <= 0.4) {
    return `M ${w} 0 L ${w} ${safeH}`;
  }
  const clampedCy = Math.max(half + 10, Math.min(safeH - half - 10, cy));
  const y0 = clampedCy - half;
  const y1 = clampedCy + half;
  const c1 = half * 0.56;
  const c2 = half * 0.42;
  return [
    `M ${w} 0`,
    `L ${w} ${y0}`,
    `C ${w} ${y0 + c1}, ${w + bulge} ${clampedCy - c2}, ${w + bulge} ${clampedCy}`,
    `C ${w + bulge} ${clampedCy + c2}, ${w} ${y1 - c1}, ${w} ${y1}`,
    `L ${w} ${safeH}`,
  ].join(' ');
}

const CircularProgressRing: React.FC<{ percent: number }> = ({ percent }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const r = 19;
  const circumference = 2 * Math.PI * r;
  return (
    <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
      <svg className="w-11 h-11 -rotate-90" viewBox="0 0 46 46" aria-hidden="true">
        <circle
          cx="23"
          cy="23"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.8"
          className="text-[#DCE6F7] dark:text-[#27354D]"
        />
        <motion.circle
          cx="23"
          cy="23"
          r={r}
          fill="none"
          stroke="url(#tc-progress-ring)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - clamped / 100) }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
        <defs>
          <linearGradient id="tc-progress-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8DA5D1" />
            <stop offset="100%" stopColor="#2F3A55" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute text-[0.65625rem] font-bold text-[#2F3A55] dark:text-[#DCE6F7] tabular-nums">
        {clamped}%
      </span>
    </div>
  );
};

interface WaveGradientRailProps {
  navItems: DashboardNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  expanded: boolean;
  onToggleExpand: () => void;
  onLogout: () => void;
  onOpenSettings?: () => void;
  userName: string;
  roleLabel: string;
  initials: string;
  scope: 'desktop' | 'mobile';
  gradientId: string;
}

const WaveGradientRail: React.FC<WaveGradientRailProps> = ({
  navItems,
  activeId,
  onSelect,
  expanded,
  onToggleExpand,
  onLogout,
  onOpenSettings,
  userName,
  roleLabel,
  initials,
  scope,
  gradientId,
}) => {
  const railRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [railHeight, setRailHeight] = useState(720);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const hasSettingsInNav = navItems.some((item) => item.id === 'settings');

  const waveTargetY = useSpring(180, SPRING_WAVE);
  const bulgeAmount = useSpring(expanded ? 0 : WAVE_BULGE, SPRING_WAVE);

  const syncWavePosition = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const h = rail.clientHeight || 720;
    setRailHeight(h);

    const activeBtn = btnRefs.current[activeId];
    if (activeBtn) {
      // Compute center Y from layout offsets so hover/active scale animations never jitter the wave curve
      let offsetY = activeBtn.offsetHeight / 2;
      let node: HTMLElement | null = activeBtn;
      while (node && node !== rail) {
        offsetY += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      if (node === rail) {
        waveTargetY.set(offsetY);
        return;
      }
      const railRect = rail.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      waveTargetY.set(btnRect.top - railRect.top + btnRect.height / 2);
    }
  }, [activeId, waveTargetY]);

  useLayoutEffect(() => {
    bulgeAmount.set(expanded ? 0 : WAVE_BULGE);
  }, [expanded, bulgeAmount]);

  useLayoutEffect(() => {
    syncWavePosition();
    const raf = requestAnimationFrame(syncWavePosition);
    const ro = new ResizeObserver(() => syncWavePosition());
    if (railRef.current) ro.observe(railRef.current);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [syncWavePosition, navItems.length, expanded]);

  const wavePath = useTransform([waveTargetY, bulgeAmount], ([cy, b]) =>
    buildWaveRailPath(RAIL_WIDTH, railHeight, Number(cy), Number(b), WAVE_HALF_SPAN)
  );
  const waveEdgePath = useTransform([waveTargetY, bulgeAmount], ([cy, b]) =>
    buildWaveEdgeStrokePath(RAIL_WIDTH, railHeight, Number(cy), Number(b), WAVE_HALF_SPAN)
  );

  return (
    <div
      ref={railRef}
      style={{ width: RAIL_WIDTH }}
      className="relative h-full shrink-0 flex flex-col items-center justify-between select-none z-20 overflow-visible"
    >
      {/* Seamless Liquid Wave Gradient Background SVG */}
      <svg
        aria-hidden="true"
        width={RAIL_WIDTH + WAVE_BULGE + 12}
        height={railHeight}
        viewBox={`0 0 ${RAIL_WIDTH + WAVE_BULGE + 12} ${railHeight}`}
        className="pointer-events-none absolute top-0 left-0 h-full overflow-visible drop-shadow-[4px_0_16px_rgba(25,34,54,0.22)]"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4F5E7E" />
            <stop offset="35%" stopColor="#354463" />
            <stop offset="72%" stopColor="#2A354F" />
            <stop offset="100%" stopColor="#192236" />
          </linearGradient>
        </defs>
        <motion.path d={wavePath} fill={`url(#${gradientId})`} />
        <motion.path
          d={waveEdgePath}
          fill="none"
          stroke="rgba(220, 230, 247, 0.2)"
          strokeWidth="1.25"
        />
      </svg>

      {/* Top Hamburger / Close Toggle aligned with h-16 header */}
      <div className="relative z-10 h-14 sm:h-16 flex items-center justify-center w-full shrink-0">
        <motion.button
          type="button"
          onClick={onToggleExpand}
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.92 }}
          transition={SPRING_ICON}
          aria-label={expanded ? 'Tutup panel menu' : 'Perluas menu lengkap'}
          title={expanded ? 'Lipat ke mode ikon' : 'Buka label menu lengkap'}
          aria-expanded={expanded}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white/90 hover:text-white hover:bg-white/14 active:bg-white/22 transition-colors cursor-pointer"
        >
          <motion.span
            key={expanded ? 'rail-close' : 'rail-menu'}
            initial={{ rotate: -90, opacity: 0, scale: 0.78 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            transition={SPRING_ICON}
            className="flex items-center justify-center"
          >
            {expanded ? <X className="w-5 h-5 stroke-[2.2]" /> : <Menu className="w-5 h-5 stroke-[2.2]" />}
          </motion.span>
        </motion.button>
      </div>

      {/* Centered Emblem Buttons with overflow-visible so active medallion & tooltips never clip */}
      <nav
        aria-label={`Menu cepat ${roleLabel}`}
        className={`relative z-10 w-full flex flex-col items-center justify-center overflow-visible py-1 ${
          navItems.length > 7 ? 'gap-1.5' : 'gap-2.5'
        }`}
      >
        {navItems.map((item) => {
          const isActive = activeId === item.id;
          const isHovered = hoveredId === item.id;
          const shiftX = isActive && !expanded ? ACTIVE_EMBLEM_SHIFT_X : 0;

          return (
            <div
              key={item.id}
              className="relative flex items-center justify-center w-full shrink-0 overflow-visible"
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <motion.button
                ref={(el) => {
                  btnRefs.current[item.id] = el;
                }}
                type="button"
                onClick={() => onSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                initial={false}
                animate={{
                  x: shiftX,
                  scale: isActive && !expanded ? 1.08 : isActive ? 1.02 : 1,
                }}
                whileHover={{
                  x: shiftX + (isActive ? 1 : expanded ? 2 : 3),
                  scale: isActive && !expanded ? 1.12 : 1.06,
                }}
                whileTap={{ scale: 0.93 }}
                transition={SPRING_ICON}
                className={`relative w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-200 ${
                  isActive
                    ? 'bg-white text-[#2F3A55] shadow-[0_8px_20px_-4px_rgba(15,23,42,0.45)] ring-[3px] ring-[#DCE6F7]/75'
                    : 'bg-white/12 hover:bg-white/22 text-white/90 hover:text-white border border-white/16 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.2)]'
                }`}
              >
                <span className="flex items-center justify-center [&>svg]:w-[18px] [&>svg]:h-[18px]">
                  {item.icon}
                </span>

                {/* Unread Badge Dot */}
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    aria-label={`${item.badgeCount} belum dibaca`}
                    className={`absolute -top-1 -right-1 min-w-[1.0625rem] h-[1.0625rem] px-1 rounded-full bg-rose-600 text-white text-[0.59375rem] font-bold flex items-center justify-center ring-2 tabular-nums ${
                      isActive ? 'ring-white' : 'ring-[#2A354F]'
                    }`}
                  >
                    {item.badgeCount > 9 ? '9+' : item.badgeCount}
                  </motion.span>
                )}
              </motion.button>

              {/* Floating Dark Tooltip when collapsed on desktop */}
              <AnimatePresence>
                {!expanded && scope === 'desktop' && isHovered && (
                  <motion.div
                    role="tooltip"
                    initial={{ opacity: 0, x: -6, scale: 0.96 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -4, scale: 0.96 }}
                    transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    style={{ left: isActive ? RAIL_WIDTH + WAVE_BULGE + 10 : RAIL_WIDTH + 10 }}
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 z-50 px-3 py-1.5 rounded-xl bg-[#192236] dark:bg-[#1E293D] text-[#F5F6F3] text-xs font-semibold shadow-xl border border-[#DCE6F7]/25 whitespace-nowrap"
                  >
                    <span>{item.label}</span>
                    {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                      <span className="ml-1.5 text-rose-300 tabular-nums">({item.badgeCount})</span>
                    )}
                    <span
                      aria-hidden="true"
                      className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 bg-[#192236] dark:bg-[#1E293D] border-l border-b border-[#DCE6F7]/25"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </nav>

      {/* Bottom Compact Actions (deduplicated settings + profile initials) */}
      <div className="relative z-10 pb-3.5 pt-2 flex flex-col items-center gap-2 w-full shrink-0">
        <span aria-hidden="true" className="w-6 h-px rounded-full bg-white/15 mb-0.5" />
        {onOpenSettings && !expanded && !hasSettingsInNav && (
          <motion.button
            type="button"
            whileHover={{ scale: 1.07, rotate: 20 }}
            whileTap={{ scale: 0.92 }}
            transition={SPRING_ICON}
            onClick={onOpenSettings}
            title="Pengaturan Akun"
            aria-label="Pengaturan Akun"
            className="w-9 h-9 rounded-full bg-white/14 hover:bg-white/24 text-white/90 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <Settings className="w-4 h-4" />
          </motion.button>
        )}

        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.92 }}
          transition={SPRING_ICON}
          onClick={expanded ? onLogout : onOpenSettings || onLogout}
          title={expanded ? 'Keluar dari akun' : `${userName} (${roleLabel})`}
          aria-label={expanded ? 'Keluar dari akun' : `Profil ${userName}`}
          className="w-9 h-9 rounded-full bg-white text-[#2F3A55] text-[0.6875rem] font-extrabold flex items-center justify-center shadow-md ring-2 ring-[#DCE6F7]/50 cursor-pointer"
        >
          {expanded ? <LogOut className="w-4 h-4 text-rose-600" /> : initials}
        </motion.button>
      </div>
    </div>
  );
};

export const DashboardShell: React.FC<DashboardShellProps> = ({
  roleLabel,
  userName,
  userSubtitle,
  navItems,
  activeId,
  onSelect,
  onLogout,
  onGoHome,
  onOpenSettings,
  onOpenHelp,
  primarySectionLabel = 'Menu Utama',
  secondarySectionLabel = 'Fitur Tambahan',
  progressCard,
  theme,
  onChangeTheme,
  fontScale,
  onChangeFontScale,
  pageTitle,
  breadcrumbParent,
  headerActions,
  children,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [progressDismissed, setProgressDismissed] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredItems = useMemo(() => {
    if (!normalizedQuery) return navItems;
    return navItems.filter((item) => item.label.toLowerCase().includes(normalizedQuery));
  }, [navItems, normalizedQuery]);

  const primaryItems = filteredItems.filter((item) => item.section !== 'secondary');
  const secondaryItems = filteredItems.filter((item) => item.section === 'secondary');
  const hasSettingsInNav = navItems.some((item) => item.id === 'settings');

  const nextScale: Record<FontScale, FontScale> = {
    normal: 'large',
    large: 'xlarge',
    xlarge: 'normal',
  };
  const scaleTitle: Record<FontScale, string> = {
    normal: 'Perbesar ukuran tulisan (Standar)',
    large: 'Perbesar lagi ukuran tulisan (Besar)',
    xlarge: 'Kembalikan ukuran tulisan normal (Ekstra Besar)',
  };

  const handleNav = (id: string) => {
    onSelect(id);
    setMobileOpen(false);
  };

  const initials =
    userName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'TC';

  const renderExpandedPanelContent = (isMobile: boolean) => {
    const scope = isMobile ? 'mobile' : 'desktop';
    return (
      <div
        style={{ width: DRAWER_WIDTH }}
        className="flex flex-col h-full bg-white dark:bg-[#161E2E] border-r border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 overflow-hidden"
      >
        {/* Clean Brand Header aligned with top bar (no duplicate close X) */}
        <div className="h-16 px-4 flex items-center justify-between gap-2 shrink-0 border-b border-[#2F3A55]/8 dark:border-[#8DA5D1]/12">
          <button
            type="button"
            onClick={() => (onGoHome ? onGoHome() : handleNav(primaryItems[0]?.id || activeId))}
            className="text-left flex items-center gap-2 min-w-0 cursor-pointer rounded-lg py-1"
            aria-label="Kembali ke Beranda TensiCare"
          >
            <BrandMark variant="auto" size="sm" />
          </button>
        </div>

        {/* Live Search */}
        <div className="px-3.5 pt-3 pb-2.5 shrink-0">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[#6E6F73] dark:text-[#A6B2C7] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari menu..."
              aria-label="Cari menu navigasi"
              className="w-full h-9 pl-8.5 pr-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/8 dark:border-[#8DA5D1]/12 focus:border-[#5C6B8A]/55 focus:bg-white dark:focus:bg-[#161E2E] text-[0.8125rem] text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Full Labeled Navigation with sleek custom slim scrollbar */}
        <nav
          aria-label={`Menu lengkap ${roleLabel}`}
          className="flex-1 min-h-0 overflow-y-auto tc-slim-scroll px-3 py-1 space-y-3"
        >
          {primaryItems.length > 0 && (
            <div className="space-y-0.5">
              <p className="px-2.5 pb-1 text-[0.65625rem] font-bold tracking-wider uppercase text-[#6E6F73]/80 dark:text-[#8DA5D1]/70">
                {primarySectionLabel}
              </p>
              {primaryItems.map((item) => {
                const isActive = activeId === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileHover={{ x: 2 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => handleNav(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative w-full flex items-center gap-2.5 px-3 min-h-[38px] rounded-xl text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'text-[#2F3A55] dark:text-[#EBF0F7] font-bold'
                        : 'text-[#6E6F73] dark:text-[#A6B2C7] hover:bg-[#F5F6F3] dark:hover:bg-[#1E293D]/60 hover:text-[#2F3A55] dark:hover:text-white font-medium'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`expanded-pill-${scope}`}
                        transition={SPRING_ICON}
                        className="absolute inset-0 rounded-xl bg-[#DCE6F7]/60 dark:bg-[#8DA5D1]/18 border border-[#5C6B8A]/25 dark:border-[#8DA5D1]/30"
                      />
                    )}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="relative z-10 w-1 h-4 rounded-full bg-[#2F3A55] dark:bg-[#8DA5D1] shrink-0"
                      />
                    )}
                    <span className="relative z-10 text-[0.84375rem] truncate flex-1">{item.label}</span>
                    {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                      <span className="relative z-10 tabular-nums text-[0.65625rem] font-bold px-1.5 py-0.5 rounded-md bg-rose-600 text-white shrink-0">
                        {item.badgeCount > 9 ? '9+' : item.badgeCount}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          )}

          {secondaryItems.length > 0 && (
            <div className="space-y-0.5 pt-2.5 border-t border-[#2F3A55]/8 dark:border-[#8DA5D1]/12">
              <p className="px-2.5 pb-1 text-[0.65625rem] font-bold tracking-wider uppercase text-[#6E6F73]/80 dark:text-[#8DA5D1]/70">
                {secondarySectionLabel}
              </p>
              {secondaryItems.map((item) => {
                const isActive = activeId === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileHover={{ x: 2 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => handleNav(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative w-full flex items-center gap-2.5 px-3 min-h-[38px] rounded-xl text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'text-[#2F3A55] dark:text-[#EBF0F7] font-bold'
                        : 'text-[#6E6F73] dark:text-[#A6B2C7] hover:bg-[#F5F6F3] dark:hover:bg-[#1E293D]/60 hover:text-[#2F3A55] dark:hover:text-white font-medium'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`expanded-pill-${scope}`}
                        transition={SPRING_ICON}
                        className="absolute inset-0 rounded-xl bg-[#DCE6F7]/60 dark:bg-[#8DA5D1]/18 border border-[#5C6B8A]/25 dark:border-[#8DA5D1]/30"
                      />
                    )}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="relative z-10 w-1 h-4 rounded-full bg-[#2F3A55] dark:bg-[#8DA5D1] shrink-0"
                      />
                    )}
                    <span className="relative z-10 text-[0.84375rem] truncate flex-1">{item.label}</span>
                  </motion.button>
                );
              })}
            </div>
          )}

          {primaryItems.length === 0 && secondaryItems.length === 0 && (
            <p className="px-3 py-4 text-xs text-[#6E6F73] text-center">
              Menu &ldquo;{query}&rdquo; tidak ditemukan.
            </p>
          )}
        </nav>

        {/* Compact Progress Ring Card */}
        <AnimatePresence>
          {progressCard && !progressDismissed && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className="mx-3 mt-2 mb-2.5 p-3 rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/20 relative shrink-0"
            >
              <button
                type="button"
                onClick={() => setProgressDismissed(true)}
                aria-label="Tutup kartu ringkasan"
                className="absolute top-2 right-2 w-6 h-6 rounded-lg text-[#6E6F73] hover:text-[#2F3A55] dark:hover:text-[#EBF0F7] flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-2.5 pr-4">
                <CircularProgressRing percent={progressCard.percent} />
                <div className="min-w-0">
                  <p className="text-[0.78125rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight">
                    {progressCard.title}
                  </p>
                  <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5 leading-snug">
                    {progressCard.description}
                  </p>
                </div>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.975 }}
                onClick={() => {
                  progressCard.onCtaClick();
                  setMobileOpen(false);
                }}
                className="mt-2.5 w-full min-h-[34px] rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BBE0] text-white dark:text-[#0E1420] text-xs font-bold shadow-sm cursor-pointer transition-all"
              >
                {progressCard.ctaLabel}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Clean Bottom Utility Links (deduplicated) + User Profile Footer */}
        <div className="px-3 pb-3 pt-2 border-t border-[#2F3A55]/8 dark:border-[#8DA5D1]/12 space-y-0.5 shrink-0">
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="w-full flex items-center gap-2.5 px-3 min-h-[36px] rounded-xl text-[#6E6F73] dark:text-[#A6B2C7] hover:bg-[#F5F6F3] dark:hover:bg-[#1E293D] hover:text-[#2F3A55] dark:hover:text-white text-[0.8125rem] font-medium cursor-pointer transition-colors"
            >
              <Home className="w-4 h-4 shrink-0" />
              <span className="truncate">Halaman Beranda</span>
            </button>
          )}
          {onOpenSettings && !hasSettingsInNav && (
            <button
              type="button"
              onClick={() => {
                onOpenSettings();
                setMobileOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 min-h-[36px] rounded-xl text-[#6E6F73] dark:text-[#A6B2C7] hover:bg-[#F5F6F3] dark:hover:bg-[#1E293D] hover:text-[#2F3A55] dark:hover:text-white text-[0.8125rem] font-medium cursor-pointer transition-colors"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span className="truncate">Pengaturan Akun</span>
            </button>
          )}
          {onOpenHelp && (
            <button
              type="button"
              onClick={() => {
                onOpenHelp();
                setMobileOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 min-h-[36px] rounded-xl text-[#6E6F73] dark:text-[#A6B2C7] hover:bg-[#F5F6F3] dark:hover:bg-[#1E293D] hover:text-[#2F3A55] dark:hover:text-white text-[0.8125rem] font-medium cursor-pointer transition-colors"
            >
              <HelpCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">Bantuan</span>
            </button>
          )}

          <div className="mt-2 pt-2.5 border-t border-[#2F3A55]/8 dark:border-[#8DA5D1]/12 flex items-center gap-2.5 px-1.5">
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-full bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] text-[0.6875rem] font-bold flex items-center justify-center shrink-0"
            >
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.78125rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight truncate">
                {userName}
              </p>
              <p className="text-[0.6875rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-tight truncate mt-0.5">
                {userSubtitle || roleLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Keluar dari akun"
              title="Keluar"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer shrink-0 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full flex bg-[#F5F6F3] dark:bg-[#0E1420] text-[#2F3A55] dark:text-[#EBF0F7] transition-colors">
        {/* Desktop Signature Liquid Wave Left Sidebar */}
        <aside className="hidden lg:flex sticky top-0 h-[100dvh] shrink-0 z-30 overflow-visible">
          <WaveGradientRail
            navItems={navItems}
            activeId={activeId}
            onSelect={handleNav}
            expanded={expanded}
            onToggleExpand={() => setExpanded((prev) => !prev)}
            onLogout={onLogout}
            onOpenSettings={onOpenSettings}
            userName={userName}
            roleLabel={roleLabel}
            initials={initials}
            scope="desktop"
            gradientId="tc-wave-rail-desktop"
          />

          {/* Expandable Full-Label Drawer attached to the right of the liquid rail */}
          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                key="desktop-expanded-panel"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: DRAWER_WIDTH, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={SPRING_PANEL}
                className="h-full overflow-hidden shadow-xl z-10"
              >
                {renderExpandedPanelContent(false)}
              </motion.div>
            )}
          </AnimatePresence>
        </aside>

        {/* Mobile Wave-Rail + Full Drawer Overlay */}
        <AnimatePresence>
          {mobileOpen && (
            <div className="lg:hidden fixed inset-0 z-50 flex">
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setMobileOpen(false)}
                className="fixed inset-0 bg-[#0E1420]/55 backdrop-blur-[2px]"
              />
              <motion.aside
                initial={{ x: '-105%' }}
                animate={{ x: 0 }}
                exit={{ x: '-105%' }}
                transition={SPRING_PANEL}
                className="relative h-[100dvh] max-w-[92vw] flex z-10 shadow-2xl overflow-hidden"
              >
                <WaveGradientRail
                  navItems={navItems}
                  activeId={activeId}
                  onSelect={handleNav}
                  expanded={true}
                  onToggleExpand={() => setMobileOpen(false)}
                  onLogout={onLogout}
                  onOpenSettings={onOpenSettings}
                  userName={userName}
                  roleLabel={roleLabel}
                  initials={initials}
                  scope="mobile"
                  gradientId="tc-wave-rail-mobile"
                />
                {renderExpandedPanelContent(true)}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Column */}
        <div
          className={`flex-1 min-w-0 flex flex-col transition-[padding] duration-300 ${
            expanded ? '' : 'lg:pl-7'
          }`}
        >
          <header className="sticky top-0 z-20 min-h-[64px] bg-[#F5F6F3]/92 dark:bg-[#0E1420]/92 backdrop-blur-md border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 px-[12px] sm:px-[24px] py-[6px] flex items-center justify-between gap-[12px]">
            <div className="flex items-center gap-[10px] sm:gap-[12px] min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka menu navigasi"
                className="lg:hidden w-[40px] h-[40px] rounded-xl bg-gradient-to-br from-[#5C6B8A] to-[#2F3A55] text-white flex items-center justify-center shrink-0 cursor-pointer shadow-md"
              >
                <Menu className="w-[20px] h-[20px]" />
              </button>
              <div className="min-w-0">
                <div className="hidden sm:flex items-center gap-[6px] text-[0.75rem] text-[#6E6F73] dark:text-[#A6B2C7]">
                  <span>{breadcrumbParent}</span>
                  <span aria-hidden="true">/</span>
                  <span className="text-[#2F3A55] dark:text-[#8DA5D1] font-semibold truncate">
                    {pageTitle}
                  </span>
                </div>
                <h1 className="text-[1rem] sm:text-[1.125rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] truncate">
                  {pageTitle}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-[8px] shrink-0">
              {headerActions}
              <button
                type="button"
                onClick={() => onChangeFontScale(nextScale[fontScale])}
                aria-label={scaleTitle[fontScale]}
                title={scaleTitle[fontScale]}
                className={`w-[40px] h-[40px] rounded-xl border transition-colors cursor-pointer flex items-center justify-center shrink-0 ${
                  fontScale === 'normal'
                    ? 'bg-white dark:bg-[#161E2E] border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D]'
                    : 'bg-[#2F3A55] dark:bg-[#8DA5D1] border-[#2F3A55] dark:border-[#8DA5D1] text-white dark:text-[#0E1420]'
                }`}
              >
                <TextZoomIcon scale={fontScale} className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
                aria-label={theme === 'dark' ? 'Tema Terang' : 'Tema Gelap'}
                title={theme === 'dark' ? 'Tema Terang' : 'Tema Gelap'}
                className="w-[40px] h-[40px] rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                {theme === 'dark' ? (
                  <Sun className="w-[16px] h-[16px] text-amber-300" />
                ) : (
                  <Moon className="w-[16px] h-[16px]" />
                )}
              </button>
            </div>
          </header>

          <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7">
            <motion.div
              key={activeId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
};
