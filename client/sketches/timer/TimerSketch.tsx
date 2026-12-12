import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SketchPage, Variant, StandIn, Sentence, HowItWorks, Scene } from '../kit/frame';
import { Person, Doc } from '../kit/figures';
import { usePhases } from '../kit/phases';
import { useWords } from '../kit/words';
import { ITEM, OWNER, RECIPIENT, PERIOD_DAYS, THRESHOLD, WITNESSES } from '../kit/data';
import { Envelope, Flag, Status, PeriodChips, useRamp, type Ramp } from './parts';

/** Reminders at 75 % and 90 % of the period, then a final warning, then release (spec section 7). */
const R1 = PERIOD_DAYS * 0.75;
const R2 = PERIOD_DAYS * 0.9;
const FINAL = PERIOD_DAYS - 5; // when the final warning goes is not fixed by the spec; drawn five days before

const crumbs = (handoff: string) => ['Files', ITEM.name, `${handoff} rule`];

const Rule: React.FC<{ data: string; sentence: React.ReactNode; label: string; height: number; children: React.ReactNode }> = ({ data, sentence, label, height, children }) => {
  const w = useWords();
  return (
    <StandIn crumbs={crumbs(w.Handoff)} data={data}>
      <Sentence>{sentence}</Sentence>
      <PeriodChips />
      <Scene label={label} height={height}>
        {children}
      </Scene>
      <HowItWorks>
        <p>Signing in, or following the check-in link in a reminder email, starts the {PERIOD_DAYS} days again. Nothing else is needed.</p>
        <p>If you stay away, you get a reminder at 75 % and at 90 % of the time, then a final warning. Only after that does {RECIPIENT.name} receive it.</p>
        <p>
          Or sooner, if any {THRESHOLD} of your {WITNESSES.length} {w.witnesses} agree. Signing in while they are asking cancels the request.
        </p>
        <p>Your own copy stays as it is. {RECIPIENT.name} gets theirs.</p>
      </HowItWorks>
    </StandIn>
  );
};

/** A copy of the item travelling from you to Sam, in blue (released). Frozen or reduced, it is simply there. */
const Handover: React.FC<{ show: boolean; still: boolean; from: string; to: string; top: number }> = ({ show, still, from, to, top }) => (
  <AnimatePresence>
    {show && (
      <motion.div
        key="copy"
        className="absolute"
        style={{ top }}
        initial={still ? { left: to, opacity: 0 } : { left: from, opacity: 0 }}
        animate={{ left: to, opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={still ? { duration: 0.4 } : { left: { duration: 1.1, ease: 'easeInOut' }, opacity: { duration: 0.2 } }}
      >
        <div className="-translate-x-1/2">
          <Doc size={34} open className="text-info-text" />
        </div>
      </motion.div>
    )}
  </AnimatePresence>
);

/* ------------------------------------------------------------------ A: clock ring ---- */

const A_PHASES = [
  { name: 'running', ms: 2400 },
  { name: 'signed-in', ms: 1300 },
  { name: 'reset', ms: 1500 },
  { name: 'quiet', ms: 2600 },
  { name: 'reminder', ms: 1700 },
  { name: 'second-reminder', ms: 1500 },
  { name: 'final', ms: 1500 },
  { name: 'released', ms: 3400 },
] as const;
type AName = (typeof A_PHASES)[number]['name'];

/** Days gone since you last signed in, over each phase. */
const A_DAYS: Record<AName, Ramp> = {
  running: { from: 0, to: 40, ms: 2300 },
  'signed-in': { from: 40, to: 40, ms: 0 },
  reset: { from: 40, to: 0, ms: 800, ease: true },
  quiet: { from: 0, to: 66, ms: 2500 },
  reminder: { from: 66, to: 78, ms: 1300 },
  'second-reminder': { from: 78, to: 84, ms: 1000 },
  final: { from: 84, to: 89, ms: 1100 },
  released: { from: 89, to: PERIOD_DAYS, ms: 350 },
};

const RING = 156;
const R = 66;
const C = 2 * Math.PI * R;
const at = (frac: number, r = R) => {
  const a = frac * 2 * Math.PI - Math.PI / 2;
  return { x: RING / 2 + r * Math.cos(a), y: RING / 2 + r * Math.sin(a) };
};

const ClockRing: React.FC = () => {
  const p = usePhases(A_PHASES);
  const w = useWords();
  const still = p.frozen || p.reduced;
  const gone = useRamp(p.index, A_DAYS[p.name], still);
  const left = Math.max(0, Math.round(PERIOD_DAYS - gone));
  const quiet = p.reached('quiet');
  const released = gone >= PERIOD_DAYS;
  const warn = quiet && gone >= R1;
  const mails = quiet ? [R1, R2, FINAL].filter((d) => gone >= d).length : 0;
  const remain = released ? 0 : 1 - gone / PERIOD_DAYS;
  const stroke = warn ? 'var(--warn-text)' : 'var(--accent)';
  const signedIn = p.name === 'signed-in';

  const status: Record<AName, [string, 'accent' | 'warn' | 'info' | 'muted', React.ReactNode] | null> = {
    running: null,
    'signed-in': ['in', 'accent', 'You signed in'],
    reset: ['reset', 'accent', 'Clock reset'],
    quiet: ['quiet', 'muted', 'No sign-in'],
    reminder: ['r1', 'warn', 'Reminder sent'],
    'second-reminder': ['r2', 'warn', 'Second reminder'],
    final: ['final', 'warn', 'Final warning'],
    released: ['released', 'info', `Sent to ${RECIPIENT.name}`],
  };
  const s = status[p.name];

  return (
    <Rule
      data="timer-a"
      height={252}
      sentence={
        <>
          If you don&rsquo;t sign in for {PERIOD_DAYS} days, {RECIPIENT.name} receives {ITEM.name}, or sooner if your {w.witnesses} agree.
        </>
      }
      label={`A clock of ${PERIOD_DAYS} days runs down. You sign in and it fills up again. Then you stop signing in: reminders arrive at 75 and 90 percent, then a final warning, and when the clock is empty ${RECIPIENT.name} receives ${ITEM.name}. Now: ${left} days left.`}
    >
      {/* You, with the reminders that reach you */}
      <div className="absolute left-[13%] top-[30px] -translate-x-1/2">
        <motion.div animate={signedIn && !still ? { scale: [1, 1.15, 1] } : { scale: 1 }} transition={{ duration: 0.5 }}>
          <Person name={OWNER.name} initial={OWNER.initial} tone={signedIn || p.name === 'reset' ? 'accent' : 'ink'} dim={quiet} size={44} />
        </motion.div>
      </div>
      {signedIn && !still && (
        <motion.div
          className="absolute h-3 w-3 rounded-full bg-accent"
          style={{ top: 46 }}
          initial={{ left: '18%', opacity: 0 }}
          animate={{ left: ['18%', '18%', '36%'], opacity: [0, 1, 0] }}
          transition={{ duration: 1.1, times: [0, 0.3, 1], ease: 'easeIn' }}
        />
      )}
      <div className="absolute left-[13%] top-[112px] flex -translate-x-1/2 gap-1">
        <AnimatePresence>
          {Array.from({ length: mails }, (_, i) => (
            <motion.div
              key={i}
              initial={still ? { opacity: 0 } : { opacity: 0, x: 70, y: -10 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0 }}
              transition={still ? { duration: 0.3 } : { type: 'spring', stiffness: 170, damping: 17 }}
            >
              <Envelope size={22} final={i === 2} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="absolute left-[13%] top-[204px] -translate-x-1/2">
        <Doc size={34} className="text-ink-3" />
      </div>

      {/* The clock */}
      <div className="absolute left-1/2 top-[10px] -translate-x-1/2" style={{ width: RING, height: RING }}>
        <svg width={RING} height={RING} viewBox={`0 0 ${RING} ${RING}`} aria-hidden="true" className="overflow-visible">
          {p.name === 'reset' &&
            (still ? (
              <circle cx={RING / 2} cy={RING / 2} r={R + 12} fill="none" stroke="var(--accent-soft)" strokeWidth="10" />
            ) : (
              <motion.circle
                cx={RING / 2}
                cy={RING / 2}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
                initial={{ r: R, opacity: 0.7 }}
                animate={{ r: R + 22, opacity: 0 }}
                transition={{ duration: 0.9, delay: 0.45, ease: 'easeOut' }}
              />
            ))}
          <circle cx={RING / 2} cy={RING / 2} r={R} fill="none" stroke="var(--line)" strokeWidth="12" />
          <circle
            cx={RING / 2}
            cy={RING / 2}
            r={R}
            fill="none"
            stroke={stroke}
            strokeWidth="12"
            strokeLinecap={remain > 0.02 ? 'round' : 'butt'}
            strokeDasharray={`${remain * C} ${C}`}
            strokeDashoffset={-(1 - remain) * C}
            transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
            style={{ transition: 'stroke .4s' }}
          />
          {/* Where the reminders come */}
          {[R1, R2].map((d) => {
            const a = at(d / PERIOD_DAYS, R + 9);
            const b = at(d / PERIOD_DAYS, R + 15);
            return <line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth="2.4" strokeLinecap="round" stroke={gone >= d && quiet ? 'var(--warn-text)' : 'var(--line-strong)'} />;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-[36px] font-semibold leading-none tabular-nums ${warn ? 'text-warn-text' : 'text-ink'}`}>{left}</span>
          <span className="mt-1 text-[12px] text-ink-3">{left === 1 ? 'day' : 'days'} left</span>
        </div>
      </div>
      {s && (
        <Status id={s[0]} tone={s[1]} className="left-0 right-0 top-[176px]">
          {s[1] === 'warn' && <Envelope size={15} final={p.name === 'final'} />}
          {s[2]}
        </Status>
      )}

      {/* Sam */}
      <div className="absolute left-[87%] top-[30px] -translate-x-1/2">
        <Person name={RECIPIENT.name} initial={RECIPIENT.initial} tone={released ? 'info' : 'muted'} size={44} />
      </div>
      <div className="absolute left-[87%] top-[204px] h-[34px] w-[34px] -translate-x-1/2 rounded-md border border-dashed border-line-strong" />
      <Handover show={released} still={still} from="13%" to="87%" top={204} />
    </Rule>
  );
};

/* -------------------------------------------------------- B: visits push the date ---- */

const B_PHASES = [
  { name: 'start', ms: 1500 },
  { name: 'running', ms: 1500 },
  { name: 'signed-in', ms: 1500 },
  { name: 'running-again', ms: 1100 },
  { name: 'signed-in-again', ms: 1500 },
  { name: 'quiet', ms: 2300 },
  { name: 'reminder', ms: 1500 },
  { name: 'second-reminder', ms: 1300 },
  { name: 'final', ms: 1300 },
  { name: 'released', ms: 3400 },
] as const;
type BName = (typeof B_PHASES)[number]['name'];

const SPAN = 160; // days the track shows
const VISITS: { day: number; phase: BName }[] = [
  { day: 0, phase: 'start' },
  { day: 30, phase: 'signed-in' },
  { day: 55, phase: 'signed-in-again' },
];
const LAST = VISITS[VISITS.length - 1].day;

/** Where "today" is, in days from the first visit, over each phase. */
const B_DAYS: Record<BName, Ramp> = {
  start: { from: 0, to: 0, ms: 0 },
  running: { from: 0, to: 30, ms: 1400 },
  'signed-in': { from: 30, to: 30, ms: 0 },
  'running-again': { from: 30, to: 55, ms: 1000 },
  'signed-in-again': { from: 55, to: 55, ms: 0 },
  quiet: { from: 55, to: LAST + 65, ms: 2200 },
  reminder: { from: LAST + 65, to: LAST + 78, ms: 1300 },
  'second-reminder': { from: LAST + 78, to: LAST + 84, ms: 1000 },
  final: { from: LAST + 84, to: LAST + 89, ms: 1100 },
  released: { from: LAST + 89, to: LAST + PERIOD_DAYS, ms: 300 },
};

const pct = (d: number) => `${(Math.min(d, SPAN) / SPAN) * 100}%`;
const TRACK_Y = 128;

const PushTheDate: React.FC = () => {
  const p = usePhases(B_PHASES);
  const w = useWords();
  const still = p.frozen || p.reduced;
  const today = useRamp(p.index, B_DAYS[p.name], still);
  const visits = VISITS.filter((v) => p.reached(v.phase));
  const last = visits[visits.length - 1].day;
  const prev = visits.length > 1 ? visits[visits.length - 2].day : null;
  const deadline = last + PERIOD_DAYS;
  const released = today >= deadline;
  const quiet = p.reached('quiet');
  const warn = quiet && today >= last + R1;
  const pushing = p.name === 'signed-in' || p.name === 'signed-in-again';
  const spring = still ? { duration: 0 } : { type: 'spring' as const, stiffness: 90, damping: 13 };
  const barColor = released ? 'bg-info-text' : warn ? 'bg-warn-text' : 'bg-accent';

  const status: Record<BName, [string, 'accent' | 'warn' | 'info' | 'muted', React.ReactNode] | null> = {
    start: ['in0', 'accent', 'You signed in'],
    running: null,
    'signed-in': ['in1', 'accent', 'You signed in'],
    'running-again': null,
    'signed-in-again': ['in2', 'accent', 'You signed in'],
    quiet: ['quiet', 'muted', 'No sign-in'],
    reminder: ['r1', 'warn', 'Reminder sent'],
    'second-reminder': ['r2', 'warn', 'Second reminder'],
    final: ['final', 'warn', 'Final warning'],
    released: ['released', 'info', `Sent to ${RECIPIENT.name}`],
  };
  const s = status[p.name];

  return (
    <Rule
      data="timer-b"
      height={226}
      sentence={
        <>
          {RECIPIENT.name} receives {ITEM.name} {PERIOD_DAYS} days after you last sign in, or sooner if your {w.witnesses} agree.
        </>
      }
      label={`A line of days. Each time you sign in, a dot marks the day and the flag moves to ${PERIOD_DAYS} days after it. Then the sign-ins stop: today moves toward the flag, reminders arrive on the way, and when today reaches the flag ${RECIPIENT.name} receives ${ITEM.name}.`}
    >
      {s && (
        <Status id={s[0]} tone={s[1]} className="left-0 right-0 top-[12px]">
          {s[1] === 'warn' && <Envelope size={15} final={p.name === 'final'} />}
          {s[2]}
        </Status>
      )}

      {/* You and Sam at the two ends */}
      <div className="absolute left-[38px] -translate-x-1/2" style={{ top: TRACK_Y - 26 }}>
        <Person name={OWNER.name} initial={OWNER.initial} tone={pushing || p.name === 'start' ? 'accent' : 'ink'} dim={quiet} size={38} />
      </div>
      <div className="absolute left-[38px] top-[184px] -translate-x-1/2">
        <Doc size={32} className="text-ink-3" />
      </div>
      <div className="absolute right-[38px] translate-x-1/2" style={{ top: TRACK_Y - 26 }}>
        <Person name={RECIPIENT.name} initial={RECIPIENT.initial} tone={released ? 'info' : 'muted'} size={38} />
      </div>
      <div className="absolute right-[38px] top-[184px] h-[32px] w-[32px] translate-x-1/2 rounded-md border border-dashed border-line-strong" />

      {/* The track of days */}
      <div className="absolute left-[84px] right-[84px] top-0 h-full">
        {/* the line, and the part already lived */}
        <div className="absolute left-0 right-0 h-[4px] -translate-y-1/2 rounded-full bg-line" style={{ top: TRACK_Y }} />
        <div className="absolute left-0 h-[4px] -translate-y-1/2 rounded-full bg-line-strong" style={{ top: TRACK_Y, width: pct(today) }} />

        {/* the 90 days from the last sign-in to the flag */}
        <motion.div
          className={`absolute h-[8px] -translate-y-1/2 rounded-full transition-colors duration-300 ${barColor}`}
          style={{ top: TRACK_Y }}
          initial={false}
          animate={{ left: pct(last), width: `${(PERIOD_DAYS / SPAN) * 100}%` }}
          transition={spring}
        />
        <motion.div className="absolute flex justify-center" style={{ top: TRACK_Y - 44 }} initial={false} animate={{ left: pct(last), width: pct(PERIOD_DAYS) }} transition={spring}>
          <span className={`text-[12px] font-medium ${released ? 'text-info-text' : warn ? 'text-warn-text' : 'text-ink-2'}`}>{PERIOD_DAYS} days</span>
        </motion.div>

        {/* where the flag was, before this sign-in pushed it */}
        <AnimatePresence>
          {pushing && prev !== null && (
            <motion.div
              key={`ghost-${prev}`}
              className="absolute -translate-x-[3px] text-line-strong"
              style={{ top: TRACK_Y - 40, left: pct(prev + PERIOD_DAYS) }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Flag size={40} />
            </motion.div>
          )}
        </AnimatePresence>
        {pushing && prev !== null && (
          <motion.div
            key={`arrow-${prev}`}
            className="absolute flex items-center text-accent"
            style={{ top: TRACK_Y - 18, left: `calc(${pct(prev + PERIOD_DAYS)} + 6px)`, width: `calc(${pct(last - prev)} - 10px)` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: still ? 0 : 0.3 }}
          >
            <div className="h-[2px] flex-1 bg-current" />
            <svg width="7" height="10" viewBox="0 0 7 10" aria-hidden="true">
              <path d="M0 0l7 5-7 5z" fill="currentColor" />
            </svg>
          </motion.div>
        )}

        {/* the deadline flag */}
        <motion.div
          className={`absolute -translate-x-[3px] transition-colors duration-300 ${released ? 'text-info-text' : warn ? 'text-warn-text' : 'text-accent'}`}
          style={{ top: TRACK_Y - 40 }}
          initial={false}
          animate={{ left: pct(deadline) }}
          transition={spring}
        >
          <Flag size={40} />
        </motion.div>

        {/* the reminders, where they come */}
        {quiet &&
          [R1, R2, FINAL].map((d, i) =>
            today >= last + d ? (
              <motion.div
                key={d}
                className="absolute -translate-x-1/2"
                style={{ left: pct(last + d), top: TRACK_Y - (i === 2 ? 92 : 68) }}
                initial={still ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.6 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={still ? { duration: 0.3 } : { type: 'spring', stiffness: 220, damping: 15 }}
              >
                <Envelope size={20} final={i === 2} />
                <div className="mx-auto w-px bg-warn-line" style={{ height: i === 2 ? 70 : 46 }} />
              </motion.div>
            ) : null,
          )}

        {/* your sign-ins */}
        {visits.map((v) => (
          <motion.div
            key={v.day}
            className="absolute h-[14px] w-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-surface-2"
            style={{ left: pct(v.day), top: TRACK_Y }}
            initial={still ? { opacity: 0 } : { opacity: 0, scale: 2.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: still ? 0.3 : 0.45 }}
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

      <Handover show={released} still={still} from="38px" to="calc(100% - 38px)" top={184} />
    </Rule>
  );
};

const TimerSketch: React.FC = () => (
  <SketchPage
    title="The timer and the check-in"
    answers={'Answers: "It\'s too texty." The timer as a clock you reset by signing in. Stand-in for the period section of the rule sheet opened on an item.'}
  >
    <Variant id="a" label="Clock ring" approach="a clock that runs down; signing in fills it again">
      <ClockRing />
    </Variant>
    <Variant id="b" label="Visits push the date" approach="a line of days; each sign-in pushes the flag">
      <PushTheDate />
    </Variant>
  </SketchPage>
);

export default TimerSketch;
