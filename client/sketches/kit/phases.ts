import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * A sketch is a loop of named phases. Each phase holds for its own time, then the next begins.
 *
 *   ?phase=<name>   freezes every sketch on the page that has a phase of that name (used to capture frames)
 *   ?still=1        freezes every sketch on its last phase
 *
 * With reduced motion on, phases still advance (that is how the story is told), but each holds
 * twice as long, and components swap states with a fade instead of moving things.
 */
export interface Phase<N extends string = string> {
  name: N;
  ms: number;
}

const params = () => new URLSearchParams(window.location.hash.split('?')[1] ?? window.location.search);

export function frozenPhase(): string | null {
  return params().get('phase');
}

export function usePhases<N extends string>(phases: ReadonlyArray<Phase<N>>, opts: { loop?: boolean } = {}) {
  const reduced = useReducedMotion() ?? false;
  const frozen = frozenPhase();
  const still = params().get('still') === '1';
  const fixed = still ? phases.length - 1 : frozen ? phases.findIndex((p) => p.name === frozen) : -1;
  const [index, setIndex] = useState(fixed >= 0 ? fixed : 0);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (fixed >= 0) return;
    const p = phases[index];
    const last = index === phases.length - 1;
    if (last && opts.loop === false) return;
    const t = window.setTimeout(() => setIndex(last ? 0 : index + 1), p.ms * (reduced ? 2 : 1));
    return () => window.clearTimeout(t);
  }, [index, run, fixed, reduced, phases, opts.loop]);

  const name = phases[index].name;
  return {
    name,
    index,
    reduced,
    frozen: fixed >= 0,
    /** True once the named phase has begun in this loop. */
    reached: (n: N) => index >= phases.findIndex((p) => p.name === n),
    restart: () => {
      setIndex(0);
      setRun((r) => r + 1);
    },
    go: (n: N) => setIndex(Math.max(0, phases.findIndex((p) => p.name === n))),
  };
}
