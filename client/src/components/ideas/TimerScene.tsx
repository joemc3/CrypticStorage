import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Doc, Person } from './figures';
import { RECIPIENT, OWNER } from './sample';
import { Scene } from './frame';
import { useScene, type Phase } from './useScene';

/*
 * The timer as a line of days. Every sign-in drops a dot and moves the flag to one period after it; then
 * the sign-ins stop, Today walks toward the flag past the reminders, and at the flag the thing goes to the
 * recipient. Distances are in periods (one period = 1), so the picture is the same whatever period was
 * chosen: only its label changes. Reminders sit at 75 %, 90 % and 95 % of the last stretch, as the product
 * sends them, and one shows as sent only once Today is past its mark.
 */

export interface TimerSceneProps {
  periodDays: number | null;
  periodLabel: string | null;
  recipientName: string | null;
}

const PHASES = [
  { name: 'start', ms: 1500 },
  { name: 'signed-in', ms: 2800 },
  { name: 'again', ms: 2600 },
  { name: 'quiet', ms: 2200 },
  { name: 'reminder', ms: 2600 },
  { name: 'final', ms: 1800 },
  { name: 'released', ms: 3600 },
] as const satisfies ReadonlyArray<Phase>;
type Name = (typeof PHASES)[number]['name'];

/** Days the track shows, in periods: the last sign-in plus one period, with a little room after the flag. */
const SPAN = 1.65;
const VISITS: ReadonlyArray<{ day: number; phase: Name }> = [
  { day: 0, phase: 'start' },
  { day: 0.3, phase: 'signed-in' },
  { day: 0.55, phase: 'again' },
];
const LAST_VISIT = VISITS[VISITS.length - 1].day;
const MARKS = [0.75, 0.9, 0.95] as const;

/** Where Today is, over each phase: a run from one point to the next, ended early so the end of a phase holds still. */
const RAMP: Record<Name, { from: number; to: number; ms: number }> = {
  start: { from: 0, to: 0, ms: 0 },
  'signed-in': { from: 0, to: VISITS[1].day, ms: 1500 },
  again: { from: VISITS[1].day, to: LAST_VISIT, ms: 1200 },
  // quiet stops short of the first mark, reminder ends between the second and third, final between the third and the flag
  quiet: { from: LAST_VISIT, to: LAST_VISIT + 0.6, ms: 1900 },
  reminder: { from: LAST_VISIT + 0.6, to: LAST_VISIT + 0.92, ms: 2200 },
  final: { from: LAST_VISIT + 0.92, to: LAST_VISIT + 0.97, ms: 1000 },
  released: { from: LAST_VISIT + 0.97, to: LAST_VISIT + 1, ms: 500 },
};

const STEP = 33;

/**
 * A number that runs over a phase. It counts its own steps rather than reading the clock, so it stays
 * deterministic under fake timers. Still (reduced motion), it is simply at the end. On the render where a
 * new phase begins it already reads its start, so a replay never shows one frame of the old end.
 */
function useRamp(key: number, from: number, to: number, ms: number, still: boolean): number {
  const [s, setS] = useState({ key, v: still ? to : from });
  useEffect(() => {
    if (still || from === to || ms <= 0) {
      setS({ key, v: to });
      return;
    }
    let t = 0;
    setS({ key, v: from });
    const id = window.setInterval(() => {
      t += STEP;
      const k = Math.min(1, t / ms);
      setS({ key, v: k >= 1 ? to : from + (to - from) * k });
      if (k >= 1) window.clearInterval(id);
    }, STEP);
    return () => window.clearInterval(id);
  }, [key, from, to, ms, still]);
  return s.key === key ? s.v : still ? to : from;
}

const pct = (d: number) => `${(Math.min(d, SPAN) / SPAN) * 100}%`;

/** A reminder email. Amber: it is a warning. The last one carries a dot. */
const Envelope: React.FC<{ size?: number; final?: boolean }> = ({ size = 20, final }) => (
  <svg width={size} height={size * 0.78} viewBox="0 0 32 25" className="text-warn-text" aria-hidden="true">
    <rect x="1.5" y="1.5" width="29" height="22" rx="3.5" fill="var(--warn-soft)" stroke="currentColor" strokeWidth="1.8" />
    <path d="M3 4l13 10L29 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    {final && <circle cx="27.5" cy="4.5" r="4.5" fill="currentColor" />}
  </svg>
);

const Flag: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <svg width={size * 0.8} height={size} viewBox="0 0 24 30" aria-hidden="true">
    <path d="M3 2v28" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M4 3h16l-4 5 4 5H4z" fill="currentColor" />
  </svg>
);

type Tone = 'accent' | 'warn' | 'info' | 'muted';
const chipTone: Record<Tone, string> = {
  accent: 'bg-accent-soft text-accent-text ring-accent',
  warn: 'bg-warn-soft text-warn-text ring-warn-line',
  info: 'bg-info-soft text-info-text ring-info-text',
  muted: 'bg-surface text-ink-3 ring-line',
};

/** The status of the moment. A new one fades in where the old one was; nothing moves. */
const Status: React.FC<{ id: string; tone: Tone; children: React.ReactNode }> = ({ id, tone, children }) => (
  <div className="pointer-events-none absolute inset-x-0 flex justify-center" style={{ top: 186 }}>
    <motion.span
      key={id}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className={`inline-flex max-w-[60%] items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ring-1 ${chipTone[tone]}`}
    >
      {children}
    </motion.span>
  </div>
);

const trunc = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

const TRACK_Y = 118;
const HEIGHT = 272;
/** Where the two people and their copies stand, from the picture's edge. */
/** Width to lay out for when nothing can be measured (tests have no layout). */
const FALLBACK_WIDTH = 288;
/** Rough width of one character of a name at 13 px, a little generous so a name never runs into the line. */
const CHAR_PX = 7.4;

/** The width of the picture, followed as it changes. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(FALLBACK_WIDTH);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => el.clientWidth > 0 && setW(el.clientWidth);
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, w };
}
const DOC_TOP = 182;

const Inner: React.FC<TimerSceneProps> = ({ periodLabel, periodDays, recipientName }) => {
  const scene = useScene(PHASES);
  const { ref: box, w: W } = useWidth();
  // A name gets what the width allows: a column at each end, and the line between them.
  const nameMax = Math.min(130, Math.max(66, Math.round(W * 0.22)));
  const margin = nameMax + 26;
  const SIDE = nameMax / 2 + 6;
  const { name, index, reduced, reached } = scene;
  const r = RAMP[name];
  const today = useRamp(index, r.from, r.to, r.ms, reduced);

  const example = recipientName === null;
  const sam = example ? RECIPIENT.name : trunc(recipientName, Math.max(5, Math.floor(nameMax / CHAR_PX)));
  const initial = (example ? RECIPIENT.initial : recipientName.trim().charAt(0).toUpperCase()) || '?';
  const span = periodLabel ?? (periodDays !== null ? `${periodDays} days` : 'the time you choose');

  const visits = VISITS.filter((v) => today >= v.day);
  const last = visits[visits.length - 1].day;
  const prev = visits.length > 1 ? visits[visits.length - 2].day : null;
  const deadline = last + 1;
  const released = today >= deadline;
  const quiet = reached('quiet');
  const passed = MARKS.map((m) => quiet && today >= last + m);
  const warn = passed[0];
  const pushing = prev !== null && (name === 'signed-in' || name === 'again');
  const spring = reduced ? { duration: 0 } : { type: 'spring' as const, stiffness: 90, damping: 13 };
  const barColor = released ? 'bg-info-text' : warn ? 'bg-warn-text' : 'bg-accent';
  const flagColor = released ? 'text-info-text' : warn ? 'text-warn-text' : 'text-accent';

  let status: { id: string; tone: Tone; text: React.ReactNode } | null = null;
  if (released) status = { id: 'released', tone: 'info', text: `Sent to ${sam}` };
  else if (passed[2]) status = { id: 'final', tone: 'warn', text: <><Envelope size={15} final /> Final warning</> };
  else if (passed[0]) status = { id: 'reminder', tone: 'warn', text: <><Envelope size={15} /> Reminder sent</> };
  else if (quiet) status = { id: 'quiet', tone: 'muted', text: 'No sign-in' };
  else if (visits.length > 0 && (name === 'start' || today >= RAMP[name].to)) status = { id: `in${visits.length}`, tone: 'accent', text: 'You signed in' };

  const label = `A line of days. Each time you sign in, a dot marks the day and the flag moves to ${span} after it. Then the sign-ins stop: today moves toward the flag, reminders arrive on the way, and when today reaches the flag ${sam} receives it. You keep your own copy.`;

  return (
    <Scene id="timer" label={label} height={HEIGHT} scene={scene} example={example}>
      <div ref={box} className="absolute inset-0">
      {/* You and the recipient at the two ends, each with their copy under them */}
      <div className="absolute -translate-x-1/2" style={{ left: SIDE, top: TRACK_Y - 26 }}>
        <Person name={OWNER.name} initial={OWNER.initial} tone={!quiet ? 'accent' : 'ink'} dim={quiet && !released} size={38} label={released ? 'Still yours' : undefined} />
      </div>
      <div className="absolute -translate-x-1/2" style={{ left: SIDE, top: DOC_TOP }}>
        <Doc size={30} className="text-ink-3" />
      </div>
      <div className="absolute translate-x-1/2" style={{ right: SIDE, top: TRACK_Y - 26 }}>
        <Person name={sam} initial={initial} tone={released ? 'info' : 'muted'} size={38} />
      </div>
      <div className="absolute h-[30px] w-[30px] translate-x-1/2 rounded-md border border-dashed border-line-strong" style={{ right: SIDE, top: DOC_TOP }} />
      <div className="pointer-events-none absolute" style={{ left: SIDE, right: SIDE, top: DOC_TOP }}>
        <AnimatePresence>
          {released && (
            <motion.div
              key="copy"
              className="absolute"
              initial={reduced ? { left: '100%', opacity: 0 } : { left: '0%', opacity: 0 }}
              animate={{ left: '100%', opacity: 1 }}
              transition={reduced ? { duration: 0.4 } : { left: { duration: 1.1, ease: 'easeInOut' }, opacity: { duration: 0.2 } }}
            >
              <div className="-translate-x-1/2">
                <Doc size={30} open className="text-info-text" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* The track of days */}
      <div className="absolute top-0 h-full" style={{ left: margin, right: margin }} data-today={today.toFixed(3)} data-flag={deadline.toFixed(3)}>
        <div className="absolute left-0 right-0 h-[4px] -translate-y-1/2 rounded-full bg-line" style={{ top: TRACK_Y }} />
        <div className="absolute left-0 h-[4px] -translate-y-1/2 rounded-full bg-line-strong" style={{ top: TRACK_Y, width: pct(today) }} />

        {/* the stretch from the last sign-in to the flag */}
        <motion.div
          className={`absolute h-[8px] -translate-y-1/2 rounded-full transition-colors duration-300 ${barColor}`}
          style={{ top: TRACK_Y }}
          initial={false}
          animate={{ left: pct(last), width: pct(1) }}
          transition={spring}
        />
        <motion.div className="absolute flex items-end justify-center text-center" style={{ top: TRACK_Y - 52, height: 30 }} initial={false} animate={{ left: pct(last), width: pct(1) }} transition={spring}>
          <span className={`text-[12px] font-medium leading-[14px] ${released ? 'text-info-text' : warn ? 'text-warn-text' : 'text-ink-2'}`}>{span}</span>
        </motion.div>

        {/* where the flag was, before this sign-in pushed it */}
        <AnimatePresence>
          {pushing && prev !== null && (
            <motion.div
              key={`ghost-${prev}`}
              className="absolute -translate-x-[3px] text-line-strong"
              style={{ top: TRACK_Y - 40, left: pct(prev + 1) }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Flag />
            </motion.div>
          )}
        </AnimatePresence>

        {/* the deadline flag */}
        <motion.div className={`absolute -translate-x-[3px] transition-colors duration-300 ${flagColor}`} style={{ top: TRACK_Y - 40 }} initial={false} animate={{ left: pct(deadline) }} transition={spring}>
          <Flag />
        </motion.div>

        {/* where the reminders come: a tick on the line, then the envelope above it once Today is past it */}
        {quiet &&
          MARKS.map((m, i) => (
            <div key={m} className={`absolute w-[2px] -translate-x-1/2 -translate-y-full rounded-full transition-colors ${passed[i] ? 'bg-warn-text' : 'bg-line-strong'}`} style={{ left: pct(last + m), top: TRACK_Y - 5, height: 9 }} />
          ))}
        {quiet &&
          MARKS.map((m, i) =>
            passed[i] ? (
              <motion.div
                key={m}
                data-reminder={i}
                className="absolute -translate-x-1/2"
                style={{ left: pct(last + m), top: TRACK_Y - 70 - i * 20 }}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.6 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={reduced ? { duration: 0.3 } : { type: 'spring', stiffness: 220, damping: 15 }}
              >
                <Envelope final={i === 2} />
              </motion.div>
            ) : null,
          )}

        {/* your sign-ins */}
        {visits.map((v) => (
          <motion.div
            key={v.day}
            className="absolute h-[14px] w-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-surface-2"
            style={{ left: pct(v.day), top: TRACK_Y }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 2.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: reduced ? 0.3 : 0.45 }}
          />
        ))}

        {/* today */}
        <div className="absolute flex -translate-x-1/2 flex-col items-center" style={{ left: pct(today), top: TRACK_Y + 8 }}>
          <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true" className="text-ink">
            <path d="M6 0l6 8H0z" fill="currentColor" />
          </svg>
          <span className="mt-0.5 text-[12px] font-medium text-ink">Today</span>
        </div>
      </div>

      {status && (
        <Status id={status.id} tone={status.tone}>
          {status.text}
        </Status>
      )}
      </div>
    </Scene>
  );
};

/** Starts over when the period or the recipient changes, so the picture always tells the story of what is chosen. */
export const TimerScene: React.FC<TimerSceneProps> = (props) => <Inner key={`${props.periodDays}|${props.periodLabel}|${props.recipientName}`} {...props} />;
