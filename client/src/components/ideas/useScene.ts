import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * A picture is a short run of named phases. It starts when it scrolls into view, plays once and stays on its
 * last phase, which must make the point by itself. With reduced motion the phases still advance, each held
 * twice as long, and components swap states with a fade instead of moving things.
 */
export interface Phase<N extends string = string> {
  name: N;
  ms: number;
}

export interface SceneState<N extends string> {
  name: N;
  index: number;
  reduced: boolean;
  /** The last phase is on screen. */
  ended: boolean;
  playing: boolean;
  /** True once the named phase has begun. */
  reached: (n: N) => boolean;
  /** Pause, carry on, or play again from the start once it has ended. */
  toggle: () => void;
  replay: () => void;
  /** Step to a phase by hand; the picture stops playing on its own. */
  go: (index: number) => void;
  /** Put this on the picture's outer element, so it waits until someone can see it. */
  ref: React.RefObject<HTMLDivElement>;
}

export function useScene<N extends string>(phases: ReadonlyArray<Phase<N>>): SceneState<N> {
  const reduced = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [index, setIndex] = useState(0);
  const last = phases.length - 1;
  const ended = index >= last;

  useEffect(() => {
    const el = ref.current;
    if (seen || !el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setSeen(true), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);

  useEffect(() => {
    if (!seen || !playing || ended) return;
    const t = window.setTimeout(() => setIndex((i) => Math.min(last, i + 1)), phases[index].ms * (reduced ? 2 : 1));
    return () => window.clearTimeout(t);
  }, [seen, playing, ended, index, last, phases, reduced]);

  const replay = useCallback(() => {
    setIndex(0);
    setPlaying(true);
  }, []);

  return {
    name: phases[index].name,
    index,
    reduced,
    ended,
    playing: playing && !ended,
    reached: (n) => index >= phases.findIndex((p) => p.name === n),
    toggle: () => (ended ? replay() : setPlaying((p) => !p)),
    replay,
    go: (i) => {
      setPlaying(false);
      setIndex(Math.max(0, Math.min(last, i)));
    },
    ref,
  };
}
