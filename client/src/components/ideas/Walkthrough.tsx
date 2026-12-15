import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, animate, useMotionValue } from 'framer-motion';
import { ArrowPathIcon, PauseIcon, PlayIcon } from '@heroicons/react/24/outline';
import { Person, KeyPiece, Key, Lock, NoRead } from './figures';
import { Sentence, HowItWorks, Scene } from './frame';
import { useScene, type Phase } from './useScene';
import { OWNER, RECIPIENT, KEYHOLDERS, THINGS, PERIOD_DAYS, NEEDED } from './sample';

/*
 * A walk-through that acts out one release, scene by scene. The cast keeps its place in every scene (you and
 * your safe on the left, the clock at the top, the keyholders below, Sam on the right), so a newcomer follows
 * the people, not the words. Every scene is drawn as a state, so a still of any one reads on its own; with
 * reduced motion each scene fades into its state and nothing flies.
 */

const SCENES = [
  { name: 'safe', ms: 3400 },
  { name: 'pieces', ms: 3800 },
  { name: 'checkin', ms: 3800 },
  { name: 'quiet', ms: 4800 },
  { name: 'confirm', ms: 4600 },
  { name: 'open', ms: 4600 },
  { name: 'either', ms: 5600 },
] as const satisfies ReadonlyArray<Phase>;
const LAST = SCENES.length - 1;

const [ANA, BEN, CY] = KEYHOLDERS;
const SAM = RECIPIENT.name;
const COUNT = KEYHOLDERS.length;

/** One sentence per scene, 9 to 20 words each. */
export const SENTENCES: readonly string[] = [
  `You put the few things you can't lose in your safe, and choose ${SAM} to receive them.`,
  `A key to them splits: ${ANA.name}, ${BEN.name} and ${CY.name} each keep a piece, but can read nothing.`,
  'Each time you sign in, the clock starts over.',
  'Then you go quiet: the clock runs down, and the reminders go unanswered.',
  `${ANA.name} and ${BEN.name} agree not to wait, and their two pieces go to ${SAM}.`,
  `${SAM} puts the two pieces together and opens your things.`,
  `Either way ${SAM} gets them: when the clock runs out, or sooner if ${NEEDED} of your ${COUNT} keyholders agree.`,
];

const LABELS = [
  `You put ${THINGS.join(', ')} in your safe. A dotted line runs from it to ${SAM}, who receives them.`,
  `A key to them splits into three equal pieces. ${KEYHOLDERS.map((x) => x.name).join(', ')} each keep one. A crossed eye says they cannot read anything.`,
  `You sign in, and the clock refills to ${PERIOD_DAYS} days.`,
  'The clock is down to 9 days. Two amber reminders sit beside you, unanswered. You have faded.',
  `${ANA.name} and ${BEN.name} both agree; their two pieces sit beside ${SAM}. ${CY.name} is not needed.`,
  `${SAM} has the whole key and all three things open, in blue. Your own copies stay in your safe, still yours too.`,
  `Two roads, side by side. On the left the clock runs out and your things go to ${SAM}. Or, on the right, ${ANA.name} and ${BEN.name} send their two pieces to ${SAM}; ${CY.name}'s is not needed.`,
];

/* ------------------------------------------------------------------------- drawings ---- */

/** Three small drawings, one per kind of thing: a wallet, a page of codes, a passport. */
const ThingIcon: React.FC<{ kind: number; className?: string }> = ({ kind, className = '' }) => (
  <svg width="16" height="16" viewBox="0 0 20 20" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 0 && (
      <>
        <rect x="2" y="5" width="16" height="11" rx="2.5" />
        <path d="M13 10.5h5M5 5l9-2.5" />
      </>
    )}
    {kind === 1 && (
      <>
        <rect x="3.5" y="2.5" width="13" height="15" rx="2" />
        <path d="M7 7h2M11 7h2M7 10.5h2M11 10.5h2M7 14h2M11 14h2" />
      </>
    )}
    {kind === 2 && (
      <>
        <rect x="4" y="2.5" width="12" height="15" rx="2" />
        <circle cx="10" cy="8.5" r="2.6" />
        <path d="M7.5 14h5" />
      </>
    )}
  </svg>
);

const Envelope: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size * 0.75} viewBox="0 0 32 24" className="text-warn-text" aria-hidden="true">
    <rect x="1.5" y="1.5" width="29" height="21" rx="3" fill="var(--warn-soft)" stroke="currentColor" strokeWidth="1.6" />
    <path d="M3 4l13 9 13-9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

const Tick: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2 6.5l2.6 2.5L10 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The three things as a short list: yours in ink, Sam's waiting (faint), Sam's open (blue). */
const Things: React.FC<{ tone: 'mine' | 'waiting' | 'open' }> = ({ tone }) => (
  <ul className={`flex flex-col gap-[3px] transition-colors duration-500 ${tone === 'open' ? 'text-info-text' : tone === 'waiting' ? 'text-ink-3' : 'text-ink-2'}`}>
    {THINGS.map((t, k) => (
      <li key={t} className="flex items-center gap-1">
        <ThingIcon kind={k} />
        <span className="min-w-0 whitespace-nowrap text-[11px] font-medium leading-[14px]">{t}</span>
      </li>
    ))}
  </ul>
);

/** A short dotted arrow pointing down: "goes to". */
const Down: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg width="16" height="32" viewBox="0 0 16 40" className={className} aria-hidden="true">
    <path d="M8 2v32" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 4" strokeLinecap="round" />
    <path d="M3 30l5 6 5-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** A small fade-in that waits its turn in the scene, unless the scene is drawn without motion. */
const Later: React.FC<{ show: boolean; delay: number; still: boolean; className?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ show, delay, still, className, style, children }) =>
  show ? (
    <motion.div className={className} style={style} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: still && delay > 0 ? 0.15 : delay, duration: 0.35 }}>
      {children}
    </motion.div>
  ) : null;

/* ------------------------------------------------------------------------ the stage ---- */

/** Width to lay out for when nothing can be measured (tests have no layout). */
const FALLBACK_WIDTH = 288;

/** The width of the picture, followed as it changes. Everything on the stage is placed from it, in pixels. */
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

const HEIGHT = 340;
const PAD = 4;
const ROW_A = 6;
const ROW_B = 92;
const BH = 102;
const ROW_C = 218;
const PIECE = 22;
const KX = [0.26, 0.5, 0.74];

interface StageProps {
  i: number;
  still: boolean;
}

const Stage: React.FC<StageProps> = ({ i, still }) => {
  const { ref, w: W } = useWidth();
  const BW = Math.min(156, Math.max(112, Math.round(W * 0.41)));
  const leftCx = PAD + BW / 2;
  const rightCx = W - PAD - BW / 2;
  const midY = ROW_B + BH / 2;
  const move = still ? { duration: 0.35 } : { type: 'spring' as const, stiffness: 110, damping: 18 };
  const name = SCENES[i].name;

  // The clock: one value for what is left of the period, drawn as a ring and counted in days.
  const left = useMotionValue(1);
  const [days, setDays] = useState(PERIOD_DAYS);
  useEffect(() => left.on('change', (v) => setDays(Math.max(0, Math.round(v * PERIOD_DAYS)))), [left]);
  useEffect(() => {
    const end = name === 'checkin' || name === 'safe' || name === 'pieces' ? 1 : 0.1;
    if (still) {
      left.set(end);
      return;
    }
    if (name === 'checkin') {
      const a = animate(left, [1, 0.4, 0.4, 1], { duration: 2.8, times: [0, 0.45, 0.62, 0.9], ease: 'easeInOut' });
      return () => a.stop();
    }
    if (name === 'quiet') {
      const a = animate(left, [1, 0.1], { duration: 2.2, ease: 'linear' });
      return () => a.stop();
    }
    left.set(end);
  }, [name, still, left]);
  const late = days <= PERIOD_DAYS * 0.25; // reminders begin at 75 % of the period

  const asking = name === 'confirm';
  const opening = name === 'open';
  const youFaded = i >= 3;
  const kCx = (k: number) => W * KX[k];

  // Each piece: beside its keyholder, then (Ana's and Ben's) into Sam's slots, then into Sam's key.
  const keyOrigin = { x: W / 2 - PIECE / 2, y: midY - PIECE / 2 };
  const slotCx = (k: number) => rightCx + (k === 0 ? -17 : 17);
  const slotY = ROW_B + 6 + 15;
  const piecePlace = (k: number) => {
    const home = { x: kCx(k) + 17 - PIECE / 2, y: ROW_C + 6 - PIECE / 2, opacity: k === 2 && i >= 4 ? 0.35 : 1 };
    if (k === 2 || i < 4) return { spot: 'home', ...home };
    if (i === 4) return { spot: 'slot', x: slotCx(k) - PIECE / 2, y: slotY - PIECE / 2, opacity: 1 };
    return { spot: 'key', x: rightCx - PIECE / 2, y: slotY - PIECE / 2, opacity: 0 };
  };

  // Where the two reminders sit: against the clock's left edge, where there is room at any width.
  const mailX = Math.max(W / 2 - 64, leftCx + 20);

  return (
    <div ref={ref} className="absolute inset-0">
      {i < LAST && (
        <>
          {/* Who receives: a dotted line from your safe to Sam's place */}
          <motion.div
            className={`absolute flex items-center transition-colors duration-500 ${i === 0 ? 'text-accent' : opening ? 'text-info-text' : 'text-line-strong'}`}
            style={{ left: PAD + BW + 4, right: PAD + BW + 4, top: midY - 6, height: 12 }}
            initial={{ opacity: still ? 1 : 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: still ? 0 : 1.1, duration: 0.6 }}
          >
            <div className="h-0 flex-1 border-t-2 border-dashed border-current" />
            <svg width="7" height="10" viewBox="0 0 7 10" aria-hidden="true">
              <path d="M0 0l7 5-7 5z" fill="currentColor" />
            </svg>
          </motion.div>

          {/* You */}
          <div className="absolute -translate-x-1/2" style={{ left: leftCx, top: ROW_A }}>
            <motion.div animate={{ opacity: youFaded ? 0.3 : 1 }} transition={{ delay: name === 'quiet' && !still ? 2.7 : 0, duration: still ? 0.2 : 0.8 }}>
              <Person name={OWNER.name} initial={OWNER.initial} tone={name === 'checkin' ? 'accent' : 'ink'} size={36} />
            </motion.div>
          </div>
          <Later show={name === 'checkin'} delay={1.25} still={still} className="absolute -translate-x-1/2" style={{ left: leftCx, top: 66 }}>
            <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-[12px] font-medium text-accent-text ring-1 ring-accent">
              <Tick /> Signed in
            </span>
          </Later>

          {/* Your safe, with the three things in it */}
          <div className="absolute overflow-hidden rounded-lg border border-line-strong bg-surface px-1.5 py-1.5" style={{ left: PAD, top: ROW_B, width: BW, height: BH }}>
            <div className="flex h-[30px] items-center justify-center gap-1.5">
              <Lock size={22} className="shrink-0 text-ink" />
              <span className={`text-[11px] leading-[13px] ${opening ? 'font-semibold text-ink' : 'text-ink-3'}`}>{opening ? 'Still yours too' : 'Your safe'}</span>
            </div>
            <ul className="flex flex-col gap-[3px] text-ink-2">
              {THINGS.map((t, k) => (
                <motion.li
                  key={`${t}-${i === 0 ? 'drop' : 'kept'}`}
                  className="flex items-center gap-1"
                  initial={i === 0 && !still ? { y: -30, opacity: 0 } : { y: 0, opacity: i === 0 ? 0 : 1 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={i === 0 && !still ? { delay: 0.3 + k * 0.2, ...move } : { duration: 0.3 }}
                >
                  <ThingIcon kind={k} />
                  <span className="min-w-0 whitespace-nowrap text-[11px] font-medium leading-[14px]">{t}</span>
                </motion.li>
              ))}
            </ul>
          </div>

          {/* Sam, and Sam's place: waiting, then two slots for the pieces, then the whole key and the things open */}
          <div className="absolute -translate-x-1/2" style={{ left: rightCx, top: ROW_A }}>
            <Person
              name={SAM}
              initial={RECIPIENT.initial}
              tone={opening ? 'info' : 'accent'}
              size={36}
              label={
                <motion.span initial={{ opacity: still ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ delay: still || i > 0 ? 0 : 1.6 }}>
                  Receives
                </motion.span>
              }
            />
          </div>
          <div
            className={`absolute overflow-hidden rounded-lg border px-1.5 py-1.5 transition-colors duration-500 ${opening ? 'border-info-text bg-info-soft' : 'border-dashed border-line-strong bg-surface'}`}
            style={{ left: W - PAD - BW, top: ROW_B, width: BW, height: BH }}
          >
            <div className="flex h-[30px] items-center justify-center">{!asking && !opening && <Lock size={22} className="text-ink-3" />}</div>
            {/* A recipient is never told what a rule covers, so until Sam opens them the places are blank lines */}
            {opening ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: still ? 0 : 0.6, duration: 0.4 }}>
                <Things tone="open" />
              </motion.div>
            ) : (
              <div className="flex flex-col gap-[3px]" aria-hidden="true">
                {THINGS.map((t) => (
                  <div key={t} className="flex h-[14px] items-center">
                    <div className="h-0 w-full border-t border-dashed border-line-strong" />
                  </div>
                ))}
              </div>
            )}
          </div>
          {asking &&
            [0, 1].map((k) => (
              <div key={k} className="absolute rounded-md border border-dashed border-line-strong" style={{ left: slotCx(k) - 15, top: slotY - 15, width: 30, height: 30 }} />
            ))}
          <Later show={opening} delay={0.7} still={still} className="absolute" style={{ left: rightCx - 14, top: slotY - 14 }}>
            <Key size={28} className="!text-info-text" />
          </Later>

          {/* The key, for a moment, before it splits */}
          {name === 'pieces' && (
            <motion.div
              className="absolute"
              style={{ left: W / 2 - 16, top: midY - 16 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: still ? 0 : [0, 1, 1, 0] }}
              transition={{ duration: 1.1, times: [0, 0.25, 0.7, 1] }}
            >
              <Key size={32} />
            </motion.div>
          )}

          {/* The clock */}
          {i >= 2 && (
            <motion.div
              className="absolute"
              style={{ left: W / 2 - 38, top: ROW_A - 2 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: i >= 5 ? 0 : i === 4 ? 0.45 : 1 }}
              transition={{ duration: 0.4 }}
            >
              <div className="relative h-[76px] w-[76px]">
                <svg width="76" height="76" viewBox="0 0 84 84" aria-hidden="true">
                  <circle cx="42" cy="42" r="34" fill="var(--surface)" stroke="var(--line)" strokeWidth="7" />
                  <motion.circle
                    cx="42"
                    cy="42"
                    r="34"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="7"
                    strokeLinecap="round"
                    transform="rotate(-90 42 42)"
                    className={`transition-colors duration-300 ${late ? 'text-warn-text' : 'text-accent'}`}
                    style={{ pathLength: left }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
                  <span className={`text-[17px] font-semibold tabular-nums ${late ? 'text-warn-text' : 'text-ink'}`}>{days}</span>
                  <span className="text-[11px] text-ink-3">{days === PERIOD_DAYS ? 'days' : 'days left'}</span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Reminders, unanswered: at 75 % and at 90 % of the period */}
          {name === 'quiet' &&
            [0, 1].map((k) => (
              <motion.div
                key={k}
                className="absolute"
                style={{ left: mailX, top: 4 + k * 26 }}
                initial={still ? { opacity: 0 } : { opacity: 0, x: 40, y: 10 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={still ? { duration: 0.3 } : { ...move, delay: k === 0 ? 1.8 : 2.2 }}
              >
                <Envelope />
              </motion.div>
            ))}
          <Later show={name === 'quiet'} delay={2.9} still={still} className="absolute -translate-x-1/2 whitespace-nowrap text-[11px] font-medium text-warn-text" style={{ left: mailX + 12, top: 70 }}>
            No reply
          </Later>

          {/* The keyholders */}
          <Later show={i >= 1} delay={0} still={still} className="absolute flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap text-[11px] font-medium uppercase tracking-[.08em] text-ink-3" style={{ left: W / 2, top: 199 }}>
            <NoRead size={15} />
            Keyholders
          </Later>
          {i >= 1 &&
            KEYHOLDERS.map((x, k) => {
              const notNeeded = k === 2 && i >= 4;
              const say = asking ? ['Agrees', 'Agrees', 'Not needed'][k] : notNeeded ? 'Not needed' : undefined;
              return (
                <React.Fragment key={x.name}>
                  <motion.div
                    className="absolute -translate-x-1/2"
                    style={{ left: kCx(k), top: ROW_C }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.4 }}
                  >
                    <Person
                      name={x.name}
                      initial={x.initial}
                      tone={notNeeded ? 'muted' : 'accent'}
                      size={40}
                      label={
                        say && (
                          <motion.span
                            key={say}
                            className={`flex items-center gap-0.5 whitespace-nowrap ${k < 2 ? 'font-medium text-accent-text' : 'text-ink-2'}`}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: still || !asking ? 0.1 : [0.2, 0.9, 1.4][k], duration: 0.3 }}
                          >
                            {k < 2 && <Tick />}
                            {say}
                          </motion.span>
                        )
                      }
                    />
                  </motion.div>
                </React.Fragment>
              );
            })}

          {/* The pieces of the key, each one beside its keyholder */}
          {i >= 1 &&
            KEYHOLDERS.map((x, k) => {
              const { spot, ...target } = piecePlace(k);
              const from = still ? { ...target, opacity: 0 } : { ...keyOrigin, opacity: 0 };
              const delay = still ? 0 : name === 'pieces' ? 0.75 + k * 0.12 : asking ? 1.5 + k * 0.25 : 0;
              return (
                <motion.div
                  key={still ? `${x.name}-${spot}` : x.name}
                  className="absolute left-0 top-0"
                  initial={from}
                  animate={target}
                  transition={{ ...move, delay, opacity: { duration: 0.35, delay } }}
                >
                  <KeyPiece size={PIECE} />
                </motion.div>
              );
            })}
        </>
      )}

      {i === LAST && <Either still={still} />}
    </div>
  );
};

/* ------------------------------------------------------------------- the two roads ---- */

/** The last scene: two roads side by side. Left, the clock has run out; right, two of three pieces. Either way, Sam. No pieces on the clock's road: the timer needs none. */
const Either: React.FC<{ still: boolean }> = ({ still }) => {
  const fall = (delay: number) =>
    still
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.35 } }
      : { initial: { opacity: 0, y: -60 }, animate: { opacity: 1, y: 0 }, transition: { delay, type: 'spring' as const, stiffness: 110, damping: 18 } };
  const fade = (delay: number) => ({ initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: still ? 0 : delay, duration: 0.4 } });
  const samGets = (extra: React.ReactNode, delay: number) => (
    <div className="flex flex-col items-center gap-1.5">
      <div className="flex items-end gap-1.5">
        {extra}
        <Person name={SAM} initial={RECIPIENT.initial} tone="info" size={36} />
      </div>
      <motion.div {...fade(delay)}>
        <Things tone="open" />
      </motion.div>
    </div>
  );

  return (
    <motion.div className="absolute inset-0 grid grid-cols-[1fr_auto_1fr] items-stretch px-2 pb-9 pt-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      {/* The clock runs out */}
      <div className="flex min-w-0 flex-col items-center justify-between">
        <div className="relative h-[72px] w-[72px]">
          <svg width="72" height="72" viewBox="0 0 80 80" aria-hidden="true">
            <circle cx="40" cy="40" r="32" fill="var(--surface)" stroke="var(--line)" strokeWidth="7" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
            <span className="text-[17px] font-semibold tabular-nums text-warn-text">0</span>
            <span className="text-[11px] text-ink-3">days left</span>
          </div>
        </div>
        <motion.div {...fade(0.4)}>
          <Down className="text-info-text" />
        </motion.div>
        {samGets(null, 0.9)}
      </div>

      {/* or */}
      <div className="flex items-center px-1.5">
        <motion.span {...fade(1.8)} className="rounded-full bg-surface px-2.5 py-1 text-[14px] font-semibold text-ink-2 ring-1 ring-line">
          or
        </motion.span>
      </div>

      {/* Two of three pieces */}
      <motion.div className="flex min-w-0 flex-col items-center justify-between" {...fade(2.2)}>
        <div className="flex flex-col items-center gap-1">
          <span className="flex items-center gap-1 whitespace-nowrap text-[11px] font-medium uppercase tracking-[.06em] text-ink-3">
            <NoRead size={13} />
            Keyholders
          </span>
          <div className="flex items-start gap-2">
            {KEYHOLDERS.map((x, k) => (
              <Person
                key={x.name}
                name={x.name}
                initial={x.initial}
                tone={k === 2 ? 'muted' : 'accent'}
                size={28}
                label={k === 2 ? <span className="block w-10 text-center text-[11px] leading-[12px] text-ink-2">Not needed</span> : undefined}
              />
            ))}
          </div>
        </div>
        <Down className="text-info-text" />
        {samGets(
          <div className="flex items-end gap-0.5 pb-8">
            <motion.div {...fall(2.8)}>
              <KeyPiece size={20} />
            </motion.div>
            <motion.div {...fall(3.0)}>
              <KeyPiece size={20} />
            </motion.div>
          </div>,
          3.6,
        )}
      </motion.div>
    </motion.div>
  );
};

/* ------------------------------------------------------------------ the card itself ---- */

const stepClass = 'h-8 rounded-md px-2.5 text-[13px] font-medium text-ink-3 hover:bg-surface-2 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40 disabled:hover:bg-transparent';

export const Walkthrough: React.FC<{ footer?: React.ReactNode }> = ({ footer }) => {
  const scene = useScene(SCENES);
  const { index: i, ended, playing } = scene;

  return (
    <div className="flex flex-col gap-4">
      {/* All seven sentences share one cell, six of them unseen, so the box is exactly as tall as the longest at this width */}
      <div className="grid">
        {/* One element whose text changes: a live region swapped for a new one is often not announced */}
        <Sentence live className="col-start-1 row-start-1">
          {SENTENCES[i]}
        </Sentence>
        {SENTENCES.map((s, k) =>
          k === i ? null : (
            <div key={k} aria-hidden="true" data-reserve="" className="invisible col-start-1 row-start-1">
              <Sentence>{s}</Sentence>
            </div>
          ),
        )}
      </div>
      <Scene id="walkthrough" label={LABELS[i]} height={HEIGHT} scene={scene} example bare>
        <Stage i={i} still={scene.reduced} />
      </Scene>
      <div className="flex items-center justify-between gap-1">
        <button type="button" className={stepClass} onClick={() => scene.go(i - 1)} disabled={i === 0}>
          Back
        </button>
        <div className="flex items-center gap-2" role="group" aria-label="Scenes">
          {SCENES.map((s, k) => (
            <button
              key={s.name}
              type="button"
              aria-label={`Scene ${k + 1} of ${SCENES.length}`}
              aria-current={k === i ? 'step' : undefined}
              onClick={() => scene.go(k)}
              className={`h-2 rounded-full transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${k === i ? 'w-5 bg-accent' : 'w-2 bg-line-strong hover:bg-ink-3'}`}
            />
          ))}
        </div>
        {ended ? (
          <button type="button" className={`${stepClass} flex items-center gap-1`} onClick={scene.replay}>
            <ArrowPathIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Replay
          </button>
        ) : (
          <button type="button" className={stepClass} onClick={() => scene.go(i + 1)}>
            Next
          </button>
        )}
        <button
          type="button"
          onClick={scene.toggle}
          aria-label={playing ? 'Pause the walk-through' : 'Play the walk-through'}
          className={`flex h-8 w-8 items-center justify-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${ended ? 'invisible' : ''}`}
          tabIndex={ended ? -1 : 0}
        >
          {playing ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
        </button>
      </div>
      {footer && <div>{footer}</div>}
      <HowItWorks>
        <p>Signing in, or following the check-in link in a reminder email, starts the clock over. If you stop, reminders go out at 75 %, 90 % and 95 % of the time. Then the clock runs out and your things go to the people you chose. The timer needs no pieces from anyone.</p>
        <p>Keyholders are people you choose who have accepted. Each keeps one piece of a key to your things, and can read nothing unless they are also one of the people you chose to receive it. Enough pieces together let them release sooner, everything you have marked, each thing to the person it is for.</p>
        <p>Asking is not a vote: once as many as you decided have voted, whoever asked, your things are released. If you sign in while they are asking, the request is cancelled.</p>
        <p>Your own copies stay as they are. The people you chose get theirs.</p>
      </HowItWorks>
    </div>
  );
};
