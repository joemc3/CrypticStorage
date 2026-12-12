import React from 'react';

/** The few drawings every sketch shares. Token colours only, so light and dark both hold. */

type Tone = 'accent' | 'ink' | 'muted' | 'info' | 'warn';
const toneClass: Record<Tone, string> = {
  accent: 'bg-accent-soft text-accent-text ring-accent',
  ink: 'bg-surface text-ink ring-line-strong',
  muted: 'bg-surface-2 text-ink-3 ring-line',
  info: 'bg-info-soft text-info-text ring-info-text',
  warn: 'bg-warn-soft text-warn-text ring-warn-line',
};

/** A person: a round initial with the name under it. */
export const Person: React.FC<{ name: string; initial: string; tone?: Tone; size?: number; label?: React.ReactNode; dim?: boolean }> = ({
  name,
  initial,
  tone = 'ink',
  size = 48,
  label,
  dim,
}) => (
  <div className={`flex flex-col items-center gap-1.5 transition-opacity duration-300 ${dim ? 'opacity-40' : ''}`}>
    <div
      className={`flex items-center justify-center rounded-full font-semibold ring-1 ${toneClass[tone]}`}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {initial}
    </div>
    <span className="text-[13px] font-medium text-ink">{name}</span>
    {label && <span className="text-[12px] text-ink-3">{label}</span>}
  </div>
);

/** One piece of the release key. Every piece looks the same: any of them will do. */
export const KeyPiece: React.FC<{ size?: number; className?: string; title?: string }> = ({ size = 28, className = '', title }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" className={`text-accent ${className}`} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
    {title && <title>{title}</title>}
    <path d="M6 4h14l6 6v14a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="currentColor" opacity=".16" />
    <path d="M6 4h14l6 6v14a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <circle cx="11" cy="16" r="3.6" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M14.6 16h7.4m-2.6 0v3.2m-2.8-3.2v2.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** A whole key, for the moment the pieces have come together. */
export const Key: React.FC<{ size?: number; className?: string }> = ({ size = 40, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" className={`text-accent ${className}`} aria-hidden="true">
    <circle cx="12" cy="20" r="7" fill="none" stroke="currentColor" strokeWidth="3" />
    <path d="M19 20h17m-5 0v6m-5-6v4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

/** The safe's lock, shut or open. */
export const Lock: React.FC<{ open?: boolean; size?: number; className?: string }> = ({ open, size = 56, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 56 56" className={className} aria-hidden="true">
    <path
      d={open ? 'M18 26v-8a10 10 0 0 1 19.6-2.8' : 'M18 26v-8a10 10 0 0 1 20 0v8'}
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      style={{ transition: 'd .35s ease' }}
    />
    <rect x="11" y="25" width="34" height="25" rx="6" fill="currentColor" />
    <circle cx="28" cy="35.5" r="3.4" fill="var(--surface)" />
    <rect x="26.6" y="36" width="2.8" height="7" rx="1.4" fill="var(--surface)" />
  </svg>
);

/** A document: the thing in the safe. */
export const Doc: React.FC<{ size?: number; className?: string; open?: boolean }> = ({ size = 44, className = '', open }) => (
  <svg width={size} height={size} viewBox="0 0 44 44" className={className} aria-hidden="true">
    <path d="M10 4h17l9 9v25a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" fill="var(--surface)" stroke="currentColor" strokeWidth="2" />
    <path d="M27 4v9h9" fill="none" stroke="currentColor" strokeWidth="2" />
    {open ? (
      <path d="M13 21h17M13 26h17M13 31h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    ) : (
      <path d="M13 21h17M13 26h17M13 31h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 3" opacity=".45" />
    )}
  </svg>
);

/** A crossed eye: "cannot read it". */
export const NoRead: React.FC<{ size?: number; className?: string }> = ({ size = 18, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M4 20 20 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
