/**
 * Concept sketches: proposals for showing a keyholder, k-of-n and the timer with motion and few
 * words, for the owner's reaction. Not part of the product. The production build never sees this
 * folder: it has its own entry (sketches/index.html) and its own Vite config (vite.sketches.config.ts).
 * Made-up data only; nothing here talks to a server.
 */
import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import '../src/index.css';
import { WordsProvider } from './kit/words';
import WitnessSketch from './witness/WitnessSketch';
import QuorumSketch from './quorum/QuorumSketch';
import TimerSketch from './timer/TimerSketch';
import Walkthrough from './walkthrough/Walkthrough';

export const SKETCHES = [
  { path: 'witness', title: 'A keyholder', point: '"People aren\'t even going to realize what a witness is."', Component: WitnessSketch },
  { path: 'k-of-n', title: '2 of 3', point: '"2 of 3" as text means nothing to a newcomer.', Component: QuorumSketch },
  { path: 'timer', title: 'The timer and the check-in', point: 'The timer as a clock you reset by checking in.', Component: TimerSketch },
  { path: 'walkthrough', title: 'A release, acted out', point: 'A first-run walk-through: the owner goes quiet, the keyholders confirm, the recipient opens the item.', Component: Walkthrough },
] as const;

const route = () => window.location.hash.replace(/^#\/?/, '').split('?')[0];

const Index: React.FC = () => (
  <div className="min-h-screen bg-bg text-ink">
    <main className="mx-auto flex max-w-[760px] flex-col gap-8 px-6 py-12">
      <div className="flex flex-col gap-3">
        <span className="font-mono text-xs text-ink-3">Sketches · proposals, not the product</span>
        <h1 className="font-serif text-[40px] font-medium leading-[44px] tracking-[-0.015em]">The ideas shown, not described.</h1>
        <p className="max-w-[56ch] text-ink-2">
          Each sketch shows one idea on a stand-in for the screen where it first appears, two ways side by side. Made-up people, no server. Turn on reduced motion in the
          system to see the still version.
        </p>
      </div>
      <ul role="list" className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {SKETCHES.map((s) => (
          <li key={s.path}>
            <a href={`#/${s.path}`} className="flex flex-col gap-0.5 px-5 py-4 hover:bg-surface-2">
              <span className="font-medium">{s.title}</span>
              <span className="text-[13px] text-ink-3">{s.point}</span>
            </a>
          </li>
        ))}
      </ul>
    </main>
  </div>
);

const App: React.FC = () => {
  const [path, setPath] = useState(route());
  useEffect(() => {
    const on = () => setPath(route());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const found = SKETCHES.find((s) => s.path === path);
  // A new key per route, so each sketch starts its story from the top.
  return <WordsProvider>{found ? <found.Component key={found.path} /> : <Index />}</WordsProvider>;
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
