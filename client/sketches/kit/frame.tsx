import React from 'react';
import { WordsSwitch } from './words';

/**
 * Page and frame for a sketch. A sketch page shows one idea, two or more ways side by side,
 * each inside a stand-in for the real screen where the idea first appears.
 */
export const SketchPage: React.FC<{ title: string; answers: string; children: React.ReactNode }> = ({ title, answers, children }) => (
  <div className="min-h-screen bg-bg text-ink">
    <header className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 pb-2 pt-6">
      <div className="flex flex-col gap-1">
        <a href="#/" className="text-[13px] font-medium text-accent-text hover:underline">
          ← All sketches
        </a>
        <h1 className="text-2xl font-semibold tracking-[-.01em]">{title}</h1>
        <p className="max-w-[70ch] text-[13px] text-ink-3">{answers}</p>
      </div>
      <WordsSwitch />
    </header>
    <main className="mx-auto grid max-w-[1200px] gap-6 px-6 py-6 lg:grid-cols-2">{children}</main>
  </div>
);

/** One way of showing the idea. `label` names the approach for the owner; it is not part of the screen. */
export const Variant: React.FC<{ id: string; label: string; approach: string; children: React.ReactNode }> = ({ id, label, approach, children }) => {
  const only = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('only');
  if (only && only !== id) return null;
  return (
    <section aria-label={label} data-variant={id} className={`flex flex-col gap-3 ${only ? 'lg:col-span-2 mx-auto w-full max-w-[600px]' : ''}`}>
      <div className="flex items-baseline gap-2 px-1">
        <span className="rounded bg-sunk px-1.5 py-0.5 font-mono text-[12px] text-ink-2">{id.toUpperCase()}</span>
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-[13px] text-ink-3">{approach}</span>
      </div>
      {children}
    </section>
  );
};

/** A stand-in for a screen of the app: its breadcrumb and title, then the sketch inside. */
export const StandIn: React.FC<{ crumbs: string[]; title?: string; children: React.ReactNode; data?: string }> = ({ crumbs, title, children, data }) => (
  <div data-standin={data ?? ''} className="flex flex-col gap-4 rounded-[14px] border border-line bg-surface p-5 shadow-sm">
    <nav aria-label="Where this is" className="flex items-center gap-1.5 text-[12px] text-ink-3">
      {crumbs.map((c, i) => (
        <React.Fragment key={c}>
          {i > 0 && <span aria-hidden="true">›</span>}
          <span>{c}</span>
        </React.Fragment>
      ))}
    </nav>
    {title && <h2 className="text-xl font-semibold leading-7 tracking-[-.01em]">{title}</h2>}
    {children}
  </div>
);

/** The one sentence a screen says. Serif, because it states a consequence. */
export const Sentence: React.FC<{ children: React.ReactNode; small?: boolean }> = ({ children, small }) => (
  <p aria-live="polite" className={`font-serif font-medium text-ink ${small ? 'text-[19px] leading-[26px]' : 'text-[22px] leading-[29px]'}`}>
    {children}
  </p>
);

/** Everything beyond the one sentence. */
export const HowItWorks: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <details className="group rounded-lg border border-line bg-surface-2 px-3.5 py-2.5 text-[13px] leading-5 text-ink-2">
    <summary className="cursor-pointer list-none font-medium text-ink-2 marker:hidden">
      <span className="inline-block transition-transform group-open:rotate-90" aria-hidden="true">
        ›
      </span>{' '}
      How it works
    </summary>
    <div className="mt-2 flex flex-col gap-1.5">{children}</div>
  </details>
);

/** The animated picture area inside a stand-in. Fixed height so the phases do not shift the page. */
export const Scene: React.FC<{ children: React.ReactNode; height?: number; label: string }> = ({ children, height = 220, label }) => (
  <div role="img" aria-label={label} className="relative overflow-hidden rounded-xl bg-surface-2" style={{ height }}>
    {children}
  </div>
);
