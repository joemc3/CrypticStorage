import React from 'react';
import { ArrowPathIcon, PauseIcon, PlayIcon } from '@heroicons/react/24/outline';
import type { SceneState } from './useScene';

/** The one sentence of explanation a screen carries. Serif, because it states a consequence. */
export const Sentence: React.FC<{ children: React.ReactNode; live?: boolean; className?: string }> = ({ children, live, className = '' }) => (
  <p aria-live={live ? 'polite' : undefined} className={`break-words font-serif text-[20px] font-medium leading-[27px] text-ink md:text-[22px] md:leading-[29px] ${className}`}>
    {children}
  </p>
);

/** Everything beyond the one sentence, folded away. */
export const HowItWorks: React.FC<{ children: React.ReactNode; label?: string }> = ({ children, label = 'How it works' }) => (
  <details className="group rounded-lg border border-line bg-surface-2 px-3.5 py-2.5 text-sm leading-5 text-ink-2">
    <summary className="cursor-pointer list-none rounded font-medium text-ink-2 marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      <span className="inline-block transition-transform group-open:rotate-90" aria-hidden="true">
        ›
      </span>{' '}
      {label}
    </summary>
    <div className="mt-2 flex flex-col gap-1.5">{children}</div>
  </details>
);

export interface SceneProps {
  /** Names the picture for tests and captures: data-scene, with data-phase beside it. */
  id: string;
  /** What the picture shows right now, for someone who cannot see it. */
  label: string;
  height: number;
  scene: Pick<SceneState<string>, 'name' | 'ended' | 'playing' | 'toggle' | 'ref'>;
  /** The picture uses made-up people or things. */
  example?: boolean;
  /** Hide the pause / play again button, for a picture with its own controls. */
  bare?: boolean;
  children: React.ReactNode;
}

const controlClass =
  'absolute bottom-2 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-lg text-ink-3 hover:bg-surface hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent';

/** The picture area. Fixed height, so the phases never move the page. */
export const Scene: React.FC<SceneProps> = ({ id, label, height, scene, example, bare, children }) => (
  <div ref={scene.ref} data-scene={id} data-phase={scene.name} className="relative overflow-hidden rounded-xl bg-surface-2" style={{ height }}>
    <div role="img" aria-label={example ? `Example. ${label}` : label} className="absolute inset-0">
      {children}
    </div>
    {example && <span className="absolute bottom-2.5 left-3 text-[11px] font-medium text-ink-3">Example</span>}
    {!bare && (
      <button type="button" onClick={scene.toggle} aria-label={scene.ended ? 'Play the picture again' : scene.playing ? 'Pause the picture' : 'Play the picture'} className={controlClass}>
        {scene.ended ? <ArrowPathIcon className="h-4 w-4" /> : scene.playing ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
      </button>
    )}
  </div>
);
