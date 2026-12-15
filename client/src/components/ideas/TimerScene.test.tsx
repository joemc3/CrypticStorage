import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock('framer-motion', async (orig) => ({ ...(await orig<typeof import('framer-motion')>()), useReducedMotion: () => motion.reduced }));

import { TimerScene } from './TimerScene';

const ORDER = ['start', 'signed-in', 'again', 'quiet', 'reminder', 'final', 'released'];
/** Marks of the last stretch, as the product sends its reminders. */
const MARKS = [0.75, 0.9, 0.95];

const scene = (c: HTMLElement) => c.querySelector('[data-scene="timer"]') as HTMLElement;
const phase = (c: HTMLElement) => scene(c).getAttribute('data-phase');
const track = (c: HTMLElement) => c.querySelector('[data-today]') as HTMLElement;
const num = (el: HTMLElement, a: string) => Number(el.getAttribute(a));
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
/** Time passing in small steps, so a scene's next timer is set before the one after it is due. */
const pass = (ms: number) => {
  for (let t = 0; t < ms; t += 100) tick(100);
};

/** Plays the picture in 100 ms steps, calling `each` after every one. */
const run = (total: number, each: () => void) => {
  for (let t = 0; t < total; t += 100) {
    tick(100);
    each();
  }
};

const props = { periodDays: 90, periodLabel: '90 days', recipientName: null as string | null };

describe('TimerScene', () => {
  beforeEach(() => {
    motion.reduced = false;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('goes through its phases in order and rests on released', () => {
    const { container } = render(<TimerScene {...props} />);
    const seen = [phase(container)];
    run(20_000, () => {
      if (phase(container) !== seen[seen.length - 1]) seen.push(phase(container));
    });
    expect(seen).toEqual(ORDER);
    pass(60_000);
    expect(phase(container)).toBe('released');
    expect(screen.getByText('Sent to Sam')).toBeInTheDocument();
  });

  it('never releases before Today is at the flag, nor shows a reminder before its mark', () => {
    const { container } = render(<TimerScene {...props} />);
    let sentAt: string | null = null;
    run(20_000, () => {
      const t = track(container);
      const today = num(t, 'data-today');
      const flag = num(t, 'data-flag');
      const sent = screen.queryByText('Sent to Sam') !== null;
      if (sent) {
        expect(today).toBeGreaterThanOrEqual(flag);
        sentAt ??= phase(container);
      }
      // each envelope on the line sits only once Today is past its own mark
      container.querySelectorAll('[data-reminder]').forEach((el) => {
        const i = Number(el.getAttribute('data-reminder'));
        expect(today).toBeGreaterThanOrEqual(flag - 1 + MARKS[i]);
      });
      // the words follow the same rule
      if (screen.queryByText('Final warning')) expect(today).toBeGreaterThanOrEqual(flag - 1 + MARKS[2]);
      if (screen.queryByText('Reminder sent')) expect(today).toBeGreaterThanOrEqual(flag - 1 + MARKS[0]);
      if (!['reminder', 'final', 'released'].includes(phase(container)!)) expect(container.querySelectorAll('[data-reminder]')).toHaveLength(0);
    });
    expect(sentAt).toBe('released');
    expect(container.querySelectorAll('[data-reminder]')).toHaveLength(3);
  });

  it('moves the flag on with each sign-in, and says what is happening', () => {
    const { container } = render(<TimerScene {...props} />);
    expect(screen.getByText('You signed in')).toBeInTheDocument();
    expect(num(track(container), 'data-flag')).toBeCloseTo(1, 5);
    run(8_000, () => {});
    expect(phase(container)).toBe('quiet');
    // two sign-ins later the flag stands one period after the last one
    expect(num(track(container), 'data-flag')).toBeCloseTo(1.55, 5);
    expect(screen.getByText('No sign-in')).toBeInTheDocument();
    run(4_000, () => {});
    expect(screen.getByText('Reminder sent')).toBeInTheDocument();
  });

  it('shows the label of the period chosen, or the words for no period yet', () => {
    const { rerender } = render(<TimerScene periodDays={1} periodLabel="1 year" recipientName={null} />);
    expect(screen.getByText('1 year')).toBeInTheDocument();
    rerender(<TimerScene periodDays={45} periodLabel="45 days" recipientName={null} />);
    expect(screen.getByText('45 days')).toBeInTheDocument();
    rerender(<TimerScene periodDays={null} periodLabel={null} recipientName={null} />);
    expect(screen.getByText('the time you choose')).toBeInTheDocument();
  });

  it('is an Example with Sam until a real recipient is named, then carries the real name and no tag', () => {
    const { rerender } = render(<TimerScene {...props} />);
    expect(screen.getByText('Example')).toBeInTheDocument();
    expect(screen.getByText('Sam')).toBeInTheDocument();
    rerender(<TimerScene {...props} recipientName="Priya" />);
    expect(screen.queryByText('Example')).toBeNull();
    expect(screen.getByText('Priya')).toBeInTheDocument();
    expect(screen.queryByText('Sam')).toBeNull();
    rerender(<TimerScene {...props} recipientName="somebody.with.a.long@example.org" />);
    expect(screen.queryByText('somebody.with.a.long@example.org')).toBeNull();
    expect(screen.getByText(/^some.*…$/)).toBeInTheDocument();
  });

  it('cuts a name by the width there is: a full name when there is room, an ellipsis when there is not', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get');
    width.mockReturnValue(600);
    const wide = render(<TimerScene {...props} recipientName="Daniel Hale" />);
    expect(screen.getByText('Daniel Hale')).toBeInTheDocument();
    wide.unmount();
    width.mockReturnValue(0); // no layout: the 288 px fallback
    render(<TimerScene {...props} recipientName="Daniel Hale" />);
    expect(screen.queryByText('Daniel Hale')).toBeNull();
    expect(screen.getByText(/^Daniel.*…$/)).toBeInTheDocument();
    width.mockRestore();
  });

  it('starts over when the period or the recipient changes', () => {
    const { container, rerender } = render(<TimerScene {...props} />);
    run(12_000, () => {});
    expect(['reminder', 'final', 'released']).toContain(phase(container));
    rerender(<TimerScene {...props} periodLabel="1 year" periodDays={365} />);
    expect(phase(container)).toBe('start');
    expect(num(track(container), 'data-today')).toBe(0);
    run(12_000, () => {});
    expect(phase(container)).not.toBe('start');
    rerender(<TimerScene {...props} periodLabel="1 year" periodDays={365} recipientName="Ana" />);
    expect(phase(container)).toBe('start');
  });

  it('keeps your own side in view at the end, with the thing still there', () => {
    const { container } = render(<TimerScene {...props} />);
    pass(30_000);
    expect(phase(container)).toBe('released');
    expect(screen.getByText('You')).toBeInTheDocument();
    expect(screen.getByText('Still yours')).toBeInTheDocument();
  });

  it('plays again from the start on the play button once it has rested', () => {
    const { container } = render(<TimerScene {...props} />);
    pass(30_000);
    act(() => screen.getByRole('button', { name: 'Play the picture again' }).click());
    expect(phase(container)).toBe('start');
    expect(screen.queryByText('Sent to Sam')).toBeNull();
  });

  it('with reduced motion reaches the same end, with the same rules', () => {
    motion.reduced = true;
    const { container } = render(<TimerScene {...props} />);
    const seen = [phase(container)];
    run(40_000, () => {
      const t = track(container);
      if (screen.queryByText('Sent to Sam')) expect(num(t, 'data-today')).toBeGreaterThanOrEqual(num(t, 'data-flag'));
      if (phase(container) !== seen[seen.length - 1]) seen.push(phase(container));
    });
    expect(seen).toEqual(ORDER);
    expect(screen.getByText('Sent to Sam')).toBeInTheDocument();
    expect(num(track(container), 'data-today')).toBeCloseTo(num(track(container), 'data-flag'), 5);
  });
});
