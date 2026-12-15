import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { KeyholderScene } from './KeyholderScene';

// framer-motion reads this once, then follows changes through the listener.
const listeners: Array<() => void> = [];
const mq = {
  matches: false,
  media: '(prefers-reduced-motion)',
  addListener: (fn: () => void) => listeners.push(fn),
  removeListener: () => {},
  addEventListener: (_: string, fn: () => void) => listeners.push(fn),
  removeEventListener: () => {},
};
const setReduced = (on: boolean) => {
  mq.matches = on;
  listeners.forEach((fn) => fn());
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'] });
  window.matchMedia = (() => mq) as unknown as typeof window.matchMedia;
});
afterEach(() => {
  setReduced(false);
  vi.useRealTimers();
});

const phase = () => document.querySelector('[data-scene="keyholder"]')!.getAttribute('data-phase')!;
const label = () => document.querySelector('[data-scene="keyholder"] [role="img"]')!.getAttribute('aria-label')!;

/** Plays the picture to its end in small steps, noting each phase as it first appears. */
function playThrough() {
  const seen = [phase()];
  for (let t = 0; t < 40000; t += 100) {
    act(() => {
      vi.advanceTimersByTime(100);
    });
    if (phase() !== seen[seen.length - 1]) seen.push(phase());
  }
  return seen;
}

describe('KeyholderScene', () => {
  it('goes whole, split, alone, together and rests on the last', () => {
    render(<KeyholderScene />);
    expect(playThrough()).toEqual(['whole', 'split', 'alone', 'together']);
    expect(phase()).toBe('together');
  });

  it('never shows an open lock before two pieces are at it', () => {
    render(<KeyholderScene />);
    for (let t = 0; t < 12000; t += 100) {
      act(() => {
        vi.advanceTimersByTime(100);
      });
      if (phase() === 'alone') {
        expect(screen.getByText('Still locked')).toBeInTheDocument();
        expect(label()).toMatch(/alone is at the lock\. Still locked/);
        expect(label()).not.toMatch(/open the lock/);
      }
      if (phase() !== 'together') expect(label()).not.toMatch(/open the lock/);
    }
  });

  it('rests with the third keyholder not needed and the recovery codes going to Sam', () => {
    render(<KeyholderScene />);
    playThrough();
    expect(screen.getAllByText('Not needed')).toHaveLength(1);
    expect(screen.getByText('Recovery codes')).toBeInTheDocument();
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(label()).toMatch(/Ana's and Ben's pieces together open the lock, and Recovery codes go to Sam/);
    expect(label()).not.toMatch(/Still locked/);
  });

  it('tells the same story from a keyholder, with You first and the owner\'s things under the lock', () => {
    render(<KeyholderScene as="keyholder" ownerName="Dana" />);
    expect(screen.getByText('Dana')).toBeInTheDocument();
    expect(screen.getByText("'s things")).toBeInTheDocument();
    expect(screen.getByText('You')).toBeInTheDocument();
    expect(screen.queryByText('Ana')).toBeNull();
    expect(screen.getByText('Ben')).toBeInTheDocument();
    expect(screen.getByText('Cy')).toBeInTheDocument();
    const seen = playThrough();
    expect(seen).toEqual(['whole', 'split', 'alone', 'together']);
    expect(label()).toMatch(/Your piece and Ben's together open the lock/);
    expect(screen.getAllByText('Not needed')).toHaveLength(1);
  });

  it('says a keyholder\'s piece alone opens nothing', () => {
    render(<KeyholderScene as="keyholder" ownerName="Dana" />);
    for (let t = 0; t < 6000 && phase() !== 'alone'; t += 100) {
      act(() => {
        vi.advanceTimersByTime(100);
      });
    }
    expect(label()).toMatch(/^Example\. Your piece alone is at the lock\. Still locked\./);
  });

  it('marks it as an example', () => {
    render(<KeyholderScene />);
    expect(screen.getByText('Example')).toBeInTheDocument();
  });

  it('reaches the same end state with reduced motion', () => {
    const { unmount } = render(<KeyholderScene />);
    playThrough();
    const normal = { phase: phase(), label: label(), notNeeded: screen.getAllByText('Not needed').length };
    unmount();

    setReduced(true);
    render(<KeyholderScene />);
    expect(playThrough()).toEqual(['whole', 'split', 'alone', 'together']);
    expect({ phase: phase(), label: label(), notNeeded: screen.getAllByText('Not needed').length }).toEqual(normal);
  });
});
