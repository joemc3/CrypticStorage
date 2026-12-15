import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { QuorumScene, type QuorumPerson } from './QuorumScene';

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

const NAMES = ['Ana', 'Ben', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus'];
const people = (n: number, invited = 0): QuorumPerson[] =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: NAMES[i], invited: i >= n - invited }));

const scene = () => document.querySelector('[data-scene="quorum"]')!;
const phase = () => scene().getAttribute('data-phase')!;
const filled = () => scene().querySelectorAll('[data-slot="filled"]').length;
const slots = () => scene().querySelectorAll('[data-slot="filled"], [data-slot="empty"]').length;
// The picture's own description is what a person without sight gets, and it follows the phase at once; the pill under the lock fades.
const released = () => /the lock opens/.test(scene().querySelector('[role="img"]')!.getAttribute('aria-label')!);
const notNeeded = () => screen.queryAllByText('Not needed').length;

/** Plays the picture to its end in small steps, checking each frame on the way. */
function playThrough(each?: (p: string) => void) {
  const seen = [phase()];
  each?.(phase());
  for (let t = 0; t < 40000; t += 100) {
    act(() => {
      vi.advanceTimersByTime(100);
    });
    if (phase() !== seen[seen.length - 1]) seen.push(phase());
    each?.(phase());
  }
  return seen;
}

describe('QuorumScene', () => {
  for (let n = 2; n <= 7; n++) {
    for (let needed = 2; needed <= n; needed++) {
      it(`n=${n}, needed=${needed}: never opens with fewer than needed pieces, rests on the last phase`, () => {
        render(<QuorumScene people={people(n)} needed={needed} />);
        expect(slots()).toBe(needed);
        const seen = playThrough((p) => {
          if (released()) expect(filled()).toBe(needed);
          else expect(filled()).toBeLessThan(needed);
          if (p === 'held') expect(filled()).toBe(0);
          if (p === 'one') expect(filled()).toBe(1);
          if (p === 'all' || p === 'other') {
            expect(released()).toBe(true);
            // Whoever is left over is told they are not needed.
            expect(notNeeded()).toBe(n - needed);
          } else {
            expect(released()).toBe(false);
            expect(notNeeded()).toBe(0);
          }
        });
        expect(seen).toEqual(needed < n ? ['held', 'one', 'all', 'other'] : ['held', 'one', 'all']);
        expect(phase()).toBe(seen[seen.length - 1]);
        expect(released()).toBe(true);
      });
    }
  }

  it('the other set that opens it is not the same set', () => {
    render(<QuorumScene people={people(4)} needed={2} />);
    const holders = () => [...scene().querySelectorAll('[data-person]')].map((el) => el.firstElementChild!.className.includes('opacity-40'));
    playThrough((p) => {
      if (p === 'all') expect(holders()).toEqual([false, false, true, true]);
      if (p === 'other') expect(holders()).toEqual([true, true, false, false]);
    });
  });

  it('says "Still locked" with one piece in, and names no recipient', () => {
    render(<QuorumScene people={people(3)} needed={2} />);
    playThrough((p) => {
      expect(/still locked/.test(scene().querySelector('[role="img"]')!.getAttribute('aria-label')!)).toBe(p === 'one');
    });
    expect(screen.queryByText('Sam')).toBeNull();
    expect(screen.queryByText('Example')).toBeNull();
  });

  it('marks invited people, and they take roles after the accepted ones', () => {
    render(<QuorumScene people={people(5, 2)} needed={3} />);
    const invited = [...scene().querySelectorAll('[data-invited="true"]')].map((el) => el.getAttribute('data-person'));
    expect(invited).toEqual(['p3', 'p4']);
    expect(screen.getAllByText('Invited')).toHaveLength(2);
    expect(screen.queryByText('Once they accept')).toBeNull();
    const seen = playThrough();
    // Three accepted open it, so there is no second set to show: the invited are left over.
    expect(seen).toEqual(['held', 'one', 'all']);
    expect(notNeeded()).toBe(2);
  });

  it('with fewer accepted than needed, still shows how it will work and says so', () => {
    render(<QuorumScene people={people(4, 3)} needed={3} />);
    expect(screen.getByText('Once they accept')).toBeInTheDocument();
    expect(screen.getAllByText('Invited')).toHaveLength(3);
    const seen = playThrough();
    expect(seen).toEqual(['held', 'one', 'all', 'other']);
    expect(filled()).toBe(3);
    expect(released()).toBe(true);
  });

  it('starts over when the number changes', () => {
    const { rerender } = render(<QuorumScene people={people(4)} needed={2} />);
    playThrough();
    expect(phase()).toBe('other');
    rerender(<QuorumScene people={people(4)} needed={3} />);
    expect(phase()).toBe('held');
    expect(slots()).toBe(3);
    expect(filled()).toBe(0);
  });

  it('starts over when the people change', () => {
    const { rerender } = render(<QuorumScene people={people(3)} needed={2} />);
    playThrough();
    rerender(<QuorumScene people={people(3, 1)} needed={2} />);
    expect(phase()).toBe('held');
  });

  it('fits seven email-address names: initials from the name, one row per four at most', () => {
    const emails: QuorumPerson[] = NAMES.map((x, i) => ({ id: `e${i}`, name: `${x.toLowerCase()}.a-long-address@example-mail.com`, invited: false }));
    render(<QuorumScene people={emails} needed={4} />);
    expect(screen.getAllByText(/a-long-address@example-mail.com/)).toHaveLength(7);
    expect(screen.getByText('A')).toBeInTheDocument();
    const tops = new Set([...scene().querySelectorAll<HTMLElement>('[data-person]')].map((el) => el.style.top));
    expect(tops.size).toBe(2);
    for (const el of scene().querySelectorAll<HTMLElement>('[data-person] span')) expect(el.className).toMatch(/truncate|text-\[11px\]/);
  });

  it('is shorter with fewer people', () => {
    const { unmount } = render(<QuorumScene people={people(3)} needed={2} />);
    const h3 = parseInt((scene() as HTMLElement).style.height);
    unmount();
    render(<QuorumScene people={people(7)} needed={2} />);
    expect(parseInt((scene() as HTMLElement).style.height)).toBeGreaterThan(h3);
  });

  it('reaches the same end state with reduced motion', () => {
    const { unmount } = render(<QuorumScene people={people(5)} needed={3} />);
    playThrough();
    const state = () => ({ phase: phase(), filled: filled(), released: released(), notNeeded: notNeeded() });
    const normal = state();
    unmount();

    setReduced(true);
    render(<QuorumScene people={people(5)} needed={3} />);
    expect(playThrough()).toEqual(['held', 'one', 'all', 'other']);
    expect(state()).toEqual(normal);
  });
});
