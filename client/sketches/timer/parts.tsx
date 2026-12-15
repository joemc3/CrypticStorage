import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/** Drawings and helpers for the timer sketch only. Token colours only, so light and dark both hold. */

/** A reminder email. Amber: it is a warning. */
export const Envelope: React.FC<{ size?: number; className?: string; final?: boolean }> = ({ size = 26, className = '', final }) => (
  <svg width={size} height={size * 0.78} viewBox="0 0 32 25" className={`text-warn-text ${className}`} aria-hidden="true">
    <rect x="1.5" y="1.5" width="29" height="22" rx="3.5" fill="var(--warn-soft)" stroke="currentColor" strokeWidth="1.8" />
    <path d="M3 4l13 10L29 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    {final && <circle cx="27.5" cy="4.5" r="4.5" fill="currentColor" />}
  </svg>
);

/** The deadline flag on the track. */
export const Flag: React.FC<{ size?: number; className?: string }> = ({ size = 34, className = '' }) => (
  <svg width={size * 0.8} height={size} viewBox="0 0 24 30" className={className} aria-hidden="true">
    <path d="M3 2v28" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M4 3h16l-4 5 4 5H4z" fill="currentColor" />
  </svg>
);

type Tone = 'accent' | 'warn' | 'info' | 'muted';
const chipTone: Record<Tone, string> = {
  accent: 'bg-accent-soft text-accent-text ring-accent',
  warn: 'bg-warn-soft text-warn-text ring-warn-line',
  info: 'bg-info-soft text-info-text ring-info-text',
  muted: 'bg-surface text-ink-3 ring-line',
};

/** A tiny status label inside a picture. It swaps with a fade, never moves. */
export const Status: React.FC<{ id: string; tone: Tone; children: React.ReactNode; className?: string }> = ({ id, tone, children, className = '' }) => (
  <div className={`pointer-events-none absolute flex justify-center ${className}`}>
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ring-1 ${chipTone[tone]}`}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  </div>
);

/** The period chips of the rule sheet. 90 days is chosen; the others are there to be seen, not used. */
export const PeriodChips: React.FC = () => (
  <div role="radiogroup" aria-label="Release if I have not signed in for" className="flex flex-wrap gap-1.5">
    {['30 days', '90 days', '180 days', '1 year', 'Custom'].map((c) => {
      const on = c === '90 days';
      return (
        <span
          key={c}
          role="radio"
          aria-checked={on}
          className={`rounded-full px-3 py-1.5 text-[13px] font-medium ring-1 ${on ? 'bg-accent text-accent-ink ring-accent' : 'bg-surface text-ink-2 ring-line'}`}
        >
          {c}
        </span>
      );
    })}
  </div>
);

/**
 * A number that runs from `from` to `to` while a phase lasts: the days going by.
 * Frozen or with reduced motion, it is simply at `to` (nothing slides).
 */
export interface Ramp {
  from: number;
  to: number;
  ms: number;
  ease?: boolean;
}

export function useRamp(key: number, ramp: Ramp, still: boolean): number {
  const [v, setV] = useState(still ? ramp.to : ramp.from);
  useEffect(() => {
    if (still || ramp.from === ramp.to) {
      setV(ramp.to);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ramp.ms);
      const e = ramp.ease ? (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2) : k;
      setV(ramp.from + (ramp.to - ramp.from) * e);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    setV(ramp.from);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, still]);
  return v;
}
