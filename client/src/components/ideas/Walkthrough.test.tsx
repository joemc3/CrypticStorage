import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock('framer-motion', async (orig) => ({ ...(await orig<typeof import('framer-motion')>()), useReducedMotion: () => motion.reduced }));

import { Walkthrough } from './Walkthrough';

/** Word for word from the plan. */
const SENTENCES = [
  "You put the few things you can't lose in your safe, and choose Sam to receive them.",
  'A key to them splits: Ana, Ben and Cy each keep a piece, but can read nothing.',
  'Each time you sign in, the clock starts over.',
  'Then you go quiet: the clock runs down, and the reminders go unanswered.',
  'Ana and Ben agree not to wait, and their two pieces go to Sam.',
  'Sam puts the two pieces together and opens your things.',
  'Either way Sam gets them: when the clock runs out, or sooner if 2 of your 3 keyholders agree.',
];
const NAMES = ['safe', 'pieces', 'checkin', 'quiet', 'confirm', 'open', 'either'];
const THINGS = ['Wallet seed', 'Recovery codes', 'Passport scan'];

const scene = (c: HTMLElement) => c.querySelector('[data-scene="walkthrough"]') as HTMLElement;
const phase = (c: HTMLElement) => scene(c).getAttribute('data-phase');
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
/** Time passing in small steps, so a scene's next timer is set before the one after it is due. */
const pass = (ms: number) => {
  for (let t = 0; t < ms; t += 100) tick(100);
};
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const dot = (n: number) => click(`Scene ${n} of 7`);
const sentence = () => document.querySelector('p[aria-live]')!.textContent;

describe('Walkthrough', () => {
  beforeEach(() => {
    motion.reduced = false;
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('says each sentence word for word, in 9 to 20 words, one per scene', () => {
    SENTENCES.forEach((s, i) => {
      const words = s.split(/\s+/).length;
      expect(words).toBeGreaterThanOrEqual(9);
      expect(words).toBeLessThanOrEqual(20);
      const { container, unmount } = render(<Walkthrough />);
      dot(i + 1);
      expect(sentence()).toBe(s);
      expect(phase(container)).toBe(NAMES[i]);
      unmount();
    });
  });

  it('plays once on its own and rests on the last scene', () => {
    const { container } = render(<Walkthrough />);
    const seen = [phase(container)];
    for (let t = 0; t < 40_000; t += 200) {
      tick(200);
      if (phase(container) !== seen[seen.length - 1]) seen.push(phase(container));
    }
    expect(seen).toEqual(NAMES);
    expect(sentence()).toBe(SENTENCES[6]);
    pass(60_000);
    expect(phase(container)).toBe('either');
  });

  it('steps by hand with Next, Back and the dots, and then stops playing on its own', () => {
    const { container } = render(<Walkthrough />);
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
    click('Next');
    expect(phase(container)).toBe('pieces');
    pass(60_000);
    expect(phase(container)).toBe('pieces');
    click('Back');
    expect(phase(container)).toBe('safe');
    dot(4);
    expect(phase(container)).toBe('quiet');
    expect(screen.getByRole('button', { name: 'Scene 4 of 7' })).toHaveAttribute('aria-current', 'step');
    pass(60_000);
    expect(phase(container)).toBe('quiet');
  });

  it('pauses, plays on, and replays from the start at the end', () => {
    const { container } = render(<Walkthrough />);
    click('Pause the walk-through');
    pass(60_000);
    expect(phase(container)).toBe('safe');
    click('Play the walk-through');
    pass(4_000);
    expect(phase(container)).not.toBe('safe');
    pass(60_000);
    expect(phase(container)).toBe('either');
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    click('Replay');
    expect(phase(container)).toBe('safe');
    pass(4_000);
    expect(phase(container)).toBe('pieces');
  });

  it('shows the three things in the safe, as small labelled drawings', () => {
    render(<Walkthrough />);
    THINGS.forEach((t) => expect(screen.getAllByText(t)).toHaveLength(1));
  });

  it('tells Sam nothing of what is in the rules until Sam opens it', () => {
    render(<Walkthrough />);
    [1, 2, 3, 4, 5].forEach((n) => {
      dot(n);
      // only the owner's safe names the things
      THINGS.forEach((t) => expect(screen.getAllByText(t)).toHaveLength(1));
    });
    dot(6);
    THINGS.forEach((t) => expect(screen.getAllByText(t)).toHaveLength(2));
  });

  it('keeps one height for the picture and for the sentence box in every scene', () => {
    const { container } = render(<Walkthrough />);
    const heights = new Set<string>();
    const reserved = new Set<number>();
    [1, 2, 3, 4, 5, 6, 7].forEach((n) => {
      dot(n);
      heights.add(scene(container).style.height);
      // the other six sentences are always there, unseen, holding the box's height
      reserved.add(container.querySelectorAll('[data-reserve]').length);
    });
    expect(heights.size).toBe(1);
    expect([...reserved]).toEqual([6]);
  });

  it('has exactly two keyholders agree and the third not needed', () => {
    render(<Walkthrough />);
    dot(5);
    expect(screen.getAllByText('Agrees')).toHaveLength(2);
    expect(screen.getAllByText('Not needed')).toHaveLength(1);
    expect(screen.getAllByText(/^(Ana|Ben|Cy)$/)).toHaveLength(3);
  });

  it('opens all three things for Sam while the owner keeps theirs', () => {
    render(<Walkthrough />);
    dot(6);
    expect(screen.getByText('Still yours too')).toBeInTheDocument();
    THINGS.forEach((t) => expect(screen.getAllByText(t)).toHaveLength(2));
    expect(screen.queryByText('Agrees')).toBeNull();
  });

  it('ends on the two roads with "or" between them, and on the clock\'s road no pieces', () => {
    const { container } = render(<Walkthrough />);
    dot(7);
    expect(screen.getByText('or')).toBeInTheDocument();
    expect(screen.getByText('Keyholders')).toBeInTheDocument();
    expect(screen.getAllByText('Not needed')).toHaveLength(1);
    THINGS.forEach((t) => expect(screen.getAllByText(t)).toHaveLength(2));
    // the key pieces: two, all on the keyholders' road (the second column of the grid)
    const columns = container.querySelectorAll('[data-scene] .grid > div');
    expect(columns).toHaveLength(3);
    expect(columns[0].querySelectorAll('svg path[d^="M6 4h14"]')).toHaveLength(0);
    expect(columns[2].querySelectorAll('svg path[d^="M6 4h14"]').length).toBeGreaterThanOrEqual(2);
  });

  it('draws a footer under the controls', () => {
    render(<Walkthrough footer={<button type="button">Choose your keyholders</button>} />);
    const controls = screen.getByRole('group', { name: 'Scenes' });
    const footer = screen.getByRole('button', { name: 'Choose your keyholders' });
    expect(controls.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('with reduced motion reaches the same end, each scene held longer', () => {
    motion.reduced = true;
    const { container } = render(<Walkthrough />);
    tick(3_400);
    expect(phase(container)).toBe('safe');
    const seen = [phase(container)];
    for (let t = 0; t < 70_000; t += 200) {
      tick(200);
      if (phase(container) !== seen[seen.length - 1]) seen.push(phase(container));
    }
    expect(seen).toEqual(NAMES);
    expect(sentence()).toBe(SENTENCES[6]);
  });
});
