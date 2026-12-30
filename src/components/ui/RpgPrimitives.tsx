import { useEffect, useState, type ReactNode } from 'react';

interface PageHeaderProps {
  kicker?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  compact?: boolean;
}

export function PageHeader({ kicker, title, subtitle, right, compact }: PageHeaderProps) {
  return (
    <div className={compact ? 'mb-5' : 'mb-6'}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {kicker && (
            <div className="mb-1 text-[10px] font-bold tracking-[0.22em] text-[#d9a441] uppercase">
              {kicker}
            </div>
          )}
          <h1
            className={`font-fantasy font-bold text-[#efe9dc] ${
              compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
            }`}
          >
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#9d95a8] sm:text-sm">
              {subtitle}
            </p>
          )}
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
      <div className="rpg-divider mt-4" />
    </div>
  );
}

interface SegmentedBarProps {
  value: number;
  max: number;
  fillClass: string;
  heightClass?: string;
  showTrail?: boolean;
  alignRight?: boolean;
}

/**
 * Beveled RPG meter with optional delayed damage ghost trail.
 */
export function SegmentedBar({
  value,
  max,
  fillClass,
  heightClass = 'h-2.5',
  showTrail = false,
  alignRight = false,
}: SegmentedBarProps) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  const [trailPct, setTrailPct] = useState(pct);

  useEffect(() => {
    if (!showTrail) return;
    if (pct >= trailPct) {
      setTrailPct(pct);
      return;
    }
    const id = window.setTimeout(() => {
      setTrailPct(pct);
    }, 260);
    return () => window.clearTimeout(id);
  }, [pct, showTrail, trailPct]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[3px] border border-[#d9a441]/25 bg-[#0d0c10] shadow-inner ${heightClass}`}
    >
      {showTrail && (
        <div
          className={`absolute inset-y-0 bg-[#f0e3c0]/75 transition-all duration-500 ease-out ${
            alignRight ? 'right-0' : 'left-0'
          }`}
          style={{ width: `${trailPct}%` }}
        />
      )}
      <div
        className={`relative h-full transition-all duration-150 ${fillClass} ${
          alignRight ? 'ml-auto' : ''
        }`}
        style={{ width: `${pct}%` }}
      />
      {/* Subtle vertical notches for tactile RPG meter feel */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, transparent, transparent 19%, rgba(13,12,16,0.9) 19%, rgba(13,12,16,0.9) 20%)',
        }}
      />
    </div>
  );
}

interface StatBadgeProps {
  label: string;
  value: string | number;
  accent?: string;
}

export function StatBadge({ label, value, accent = '#efe9dc' }: StatBadgeProps) {
  return (
    <div className="rpg-card px-3 py-2 text-center">
      <div className="text-[10px] font-semibold tracking-wider text-[#9d95a8] uppercase">
        {label}
      </div>
      <div className="font-mono-game mt-0.5 text-lg font-bold" style={{ color: accent }}>
        {value}
      </div>
    </div>
  );
}
