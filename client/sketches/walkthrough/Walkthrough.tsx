import React, { useEffect, useState } from 'react';
import { motion, animate, useMotionValue, useReducedMotion } from 'framer-motion';
import { SketchPage, Variant, StandIn, Sentence, HowItWorks, Scene } from '../kit/frame';
import { Person, KeyPiece, Key, Lock, Doc, NoRead } from '../kit/figures';
import { frozenPhase } from '../kit/phases';
import { useWords } from '../kit/words';
import { OWNER, RECIPIENT, WITNESSES, ITEM, PERIOD_DAYS } from '../kit/data';

/*
 * A first-run walk-through that acts out one release, scene by scene. The cast keeps its place in
 * every scene (you and your safe on the left, the clock at the top, the witnesses below, Sam on the
 * right), so a newcomer follows the people, not the words. Every scene is drawn as a state, so a
 * still of any one of them reads on its own, and with reduced motion each scene fades into its state.
 */

const SCENES = [
  { name: 'safe', ms: 3400 },
  { name: 'pieces', ms: 3800 },
  { name: 'checkin', ms: 3800 },
  { name: 'quiet', ms: 4800 },
  { name: 'confirm', ms: 4600 },
  { name: 'open', ms: 4600 },
  { name: 'either', ms: 5600 },
] as const;
type SceneName = (typeof SCENES)[number]['name'];
const LAST = SCENES.length - 1;

/** Scene by scene, autoplaying until someone steps through by hand. `?phase=` and `?still=1` freeze it, as in the kit. */
function useWalk() {
  const reduced = useReducedMotion() ?? false;
  const still = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('still') === '1';
  const frozenName = frozenPhase();
  const fixed = still ? LAST : frozenName ? SCENES.findIndex((s) => s.name === frozenName) : -1;
  const [index, setIndex] = useState(fixed >= 0 ? fixed : 0);
  const [auto, setAuto] = useState(fixed < 0);

  useEffect(() => {
    if (!auto || index >= LAST) return;
    const t = window.setTimeout(() => setIndex(index + 1), SCENES[index].ms * (reduced ? 2 : 1));
    return () => window.clearTimeout(t);
  }, [auto, index, reduced]);

  return {
    index,
    name: SCENES[index].name as SceneName,
    reduced,
    /** Drawn straight into its state: a captured frame, or reduced motion. */
    still: (fixed >= 0 && index === fixed) || reduced,
    go: (i: number) => {
      setAuto(false);
      setIndex(Math.max(0, Math.min(LAST, i)));
    },
    replay: () => {
      setIndex(0);
      setAuto(true);
    },
  };
}

/* ------------------------------------------------------------------------- drawings ---- */

const Envelope: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg width={size} height={size * 0.75} viewBox="0 0 32 24" className="text-warn-text" aria-hidden="true">
    <rect x="1.5" y="1.5" width="29" height="21" rx="3" fill="var(--warn-soft)" stroke="currentColor" strokeWidth="1.6" />
    <path d="M3 4l13 9 13-9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

const Tick: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg width="12" height="12" viewBox="0 0 12 12" className={className} aria-hidden="true">
    <path d="M2 6.5l2.6 2.5L10 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ----------------------------------------------------------------------- the stage ---- */

// Where the cast stands, in % of the scene's width (x) and height (top of the figure).
const YOU = { x: 14, top: 6 };
const SAFE = { x: 14, top: 51 };
const SAM = { x: 86, top: 6 };
const CLOCK = { x: 50, top: 5 };
const WX = [34, 50, 66];
const W_TOP = 66;
const SLOT = [80, 92]; // where the two pieces land beside Sam
const SLOT_TOP = 41;
const PIECE = 24;

const at = (x: number, top: number) => ({ left: `${x}%`, top: `${top}%` });

/** A small fade-in that waits its turn in the scene, unless the scene is drawn as a still. */
const Later: React.FC<{ show: boolean; delay: number; still: boolean; className?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({
  show,
  delay,
  still,
  className,
  style,
  children,
}) =>
  show ? (
    <motion.div className={className} style={style} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: still && delay > 0 ? 0.15 : delay, duration: 0.35 }}>
      {children}
    </motion.div>
  ) : null;

const Stage: React.FC<{ walk: ReturnType<typeof useWalk> }> = ({ walk }) => {
  const w = useWords();
  const { index: i, name, still, reduced } = walk;
  const move = reduced ? { duration: 0.35 } : { type: 'spring' as const, stiffness: 110, damping: 18 };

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

  const youTone = name === 'checkin' ? 'accent' : 'ink';
  const youFaded = i >= 3;
  const samTone = name === 'open' ? 'info' : 'accent';
  const showWitnesses = i >= 1;
  const asking = name === 'confirm';

  // Each piece: beside its witness, then (Ana's and Ben's) beside Sam, then into Sam's key.
  const piecePlace = (k: number) => {
    const home = { ...at(WX[k] + 7, W_TOP), opacity: k === 2 && i >= 4 ? 0.35 : 1 };
    if (k === 2 || i < 4) return { spot: 'home', ...home };
    if (i === 4) return { spot: 'sam', ...at(SLOT[k], SLOT_TOP), opacity: 1 };
    return { spot: 'key', ...at(SAM.x, SLOT_TOP), opacity: 0 };
  };
  const keyAtSafe = at(SAFE.x, 36);

  const label = [
    `You put ${ITEM.name} in your safe. A dotted line runs from it to ${RECIPIENT.name}, who receives them.`,
    `Your key splits into three equal pieces. ${WITNESSES.map((x) => x.name).join(', ')} each keep one. A crossed eye says they cannot read it.`,
    `You sign in, and the ring clock refills to ${PERIOD_DAYS} days.`,
    `The clock is down to 9 days. Two amber reminder envelopes sit beside you, unanswered. You have faded.`,
    `${WITNESSES[0].name} asks and ${WITNESSES[1].name} agrees; their two pieces sit beside ${RECIPIENT.name}. ${WITNESSES[2].name} is not needed.`,
    `${RECIPIENT.name} has the whole key and ${ITEM.name} open, in blue. Your own copy stays in your safe, still yours too.`,
    '',
  ][i];

  if (name === 'either') return <Either still={still} />;

  return (
    <Scene label={label} height={300}>
      {/* Who receives: a dotted line from the safe to Sam */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <motion.path
          d="M20 62 Q 52 52 80 17"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="4 5"
          vectorEffect="non-scaling-stroke"
          className={`transition-colors duration-500 ${i === 0 ? 'text-accent' : name === 'open' ? 'text-info-text' : 'text-line-strong'}`}
          initial={{ opacity: still ? 1 : 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: still ? 0 : 1.1, duration: 0.6 }}
        />
      </svg>

      {/* You */}
      <div className="absolute -translate-x-1/2" style={at(YOU.x, YOU.top)}>
        <motion.div animate={{ opacity: youFaded ? 0.3 : 1 }} transition={{ delay: name === 'quiet' && !still ? 2.7 : 0, duration: still ? 0.2 : 0.8 }}>
          <Person name={OWNER.name} initial={OWNER.initial} tone={youTone} size={44} />
        </motion.div>
      </div>
      <Later show={name === 'checkin'} delay={1.25} still={still} className="absolute -translate-x-1/2" style={at(YOU.x, 34)}>
        <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-[12px] font-medium text-accent-text ring-1 ring-accent">
          <Tick /> Signed in
        </span>
      </Later>

      {/* Your safe */}
      <div className="absolute flex -translate-x-1/2 flex-col items-center gap-1" style={at(SAFE.x, SAFE.top)}>
        <div className="flex items-end gap-0.5">
          <Lock size={46} className="text-ink" />
          <motion.div
            key={i === 0 ? 'drop' : 'kept'}
            initial={i === 0 && !still ? { y: -120, opacity: 0 } : { y: 0, opacity: i === 0 ? 0 : 1 }}
            animate={{ y: 0, opacity: 1 }}
            transition={i === 0 && !still ? { delay: 0.3, ...move } : { duration: 0.3 }}
          >
            <Doc size={28} className="mb-0.5 text-ink-2" />
          </motion.div>
        </div>
        {name === 'open' ? (
          <span className="whitespace-nowrap text-[12px] font-medium text-ink">Still yours too</span>
        ) : (
          <span className="whitespace-nowrap text-[12px] text-ink-3">{ITEM.name}</span>
        )}
      </div>

      {/* The key, for a moment, before it splits */}
      {name === 'pieces' && (
        <motion.div
          className="absolute"
          style={{ ...keyAtSafe, marginLeft: -16 }}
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
          style={{ ...at(CLOCK.x, CLOCK.top), marginLeft: -42 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: i >= 5 ? 0 : i === 4 ? 0.45 : 1 }}
          transition={{ duration: 0.4 }}
        >
          <div className="relative h-[84px] w-[84px]">
            <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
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
        [27, 35].map((x, k) => (
          <motion.div
            key={k}
            className="absolute"
            style={{ marginLeft: -13 }}
            initial={still ? { ...at(x, 9), opacity: 0 } : { ...at(CLOCK.x, 14), opacity: 0 }}
            animate={{ ...at(x, 9), opacity: 1 }}
            transition={still ? { duration: 0.3 } : { ...move, delay: k === 0 ? 1.8 : 2.2 }}
          >
            <Envelope />
          </motion.div>
        ))}
      <Later show={name === 'quiet'} delay={2.9} still={still} className="absolute -translate-x-1/2 whitespace-nowrap text-[12px] font-medium text-warn-text" style={at(31, 19)}>
        No reply
      </Later>

      {/* The witnesses */}
      <Later show={showWitnesses} delay={0} still={still} className="absolute flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap text-[11px] font-medium uppercase tracking-[.08em] text-ink-3" style={at(50, 56)}>
        <NoRead size={15} />
        {w.witnesses}
      </Later>
      {showWitnesses &&
        WITNESSES.map((x, k) => {
          const holds = i >= 1;
          const notNeeded = k === 2 && i >= 4;
          const tone = notNeeded ? 'muted' : holds ? 'accent' : 'ink';
          const say = asking ? ['Asks', 'Agrees', 'Not needed'][k] : notNeeded ? 'Not needed' : undefined;
          return (
            <React.Fragment key={x.id}>
              <motion.div className="absolute -translate-x-1/2" style={at(WX[k], W_TOP)} initial={{ opacity: 0 }} animate={{ opacity: notNeeded ? 0.45 : 1 }} transition={{ duration: 0.4, delay: notNeeded && asking && !still ? 2.2 : 0 }}>
                <Person
                  name={x.name}
                  initial={x.initial}
                  tone={tone}
                  size={40}
                  label={
                    say && (
                      <motion.span
                        key={say}
                        className={`flex items-center gap-0.5 whitespace-nowrap ${k < 2 ? 'font-medium text-accent-text' : ''}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: still || !asking ? 0.1 : [0.2, 0.9, 2.2][k], duration: 0.3 }}
                      >
                        {k === 1 && <Tick />}
                        {say}
                      </motion.span>
                    )
                  }
                />
              </motion.div>
              {k < 2 && i >= 4 && (
                <div
                  className="absolute rounded-md border border-dashed border-line-strong"
                  style={{ ...at(WX[k] + 7, W_TOP), width: PIECE + 6, height: PIECE + 6, marginLeft: -(PIECE + 6) / 2, marginTop: 5 }}
                />
              )}
            </React.Fragment>
          );
        })}

      {/* The pieces of the key */}
      {i >= 1 &&
        WITNESSES.map((x, k) => {
          const place = piecePlace(k);
          const { spot, ...target } = place;
          const from = still ? { ...target, opacity: 0 } : { ...keyAtSafe, opacity: 0 };
          const delay = still ? 0 : name === 'pieces' ? 0.75 + k * 0.12 : name === 'confirm' ? 1.4 + k * 0.25 : 0;
          return (
            <motion.div
              key={reduced ? `${x.id}-${spot}` : x.id}
              className="absolute"
              style={{ marginLeft: -PIECE / 2, marginTop: spot === 'home' ? 8 : 0 }}
              initial={from}
              animate={target}
              transition={{ ...move, delay, opacity: { duration: 0.35, delay } }}
            >
              <KeyPiece size={PIECE} />
            </motion.div>
          );
        })}

      {/* Two empty places beside Sam: two pieces are enough */}
      {asking &&
        SLOT.map((x) => (
          <div key={x} className="absolute rounded-md border border-dashed border-line-strong" style={{ ...at(x, SLOT_TOP), width: PIECE + 6, height: PIECE + 6, marginLeft: -(PIECE + 6) / 2, marginTop: -3 }} />
        ))}

      {/* Sam */}
      <div className="absolute -translate-x-1/2" style={at(SAM.x, SAM.top)}>
        <Person
          name={RECIPIENT.name}
          initial={RECIPIENT.initial}
          tone={samTone}
          size={44}
          label={
            <motion.span key="r" initial={{ opacity: still ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ delay: still || i > 0 ? 0 : 1.6 }}>
              Receives
            </motion.span>
          }
        />
      </div>

      {/* Sam opens it */}
      <Later show={name === 'open'} delay={0.7} still={still} className="absolute" style={{ ...at(SAM.x, SLOT_TOP - 2), marginLeft: -16 }}>
        <Key size={32} className="!text-info-text" />
      </Later>
      <Later show={name === 'open'} delay={1.4} still={still} className="absolute flex -translate-x-1/2 flex-col items-center gap-1" style={at(SAM.x, 54)}>
        <Doc size={40} open className="text-info-text" />
        <span className="whitespace-nowrap text-[12px] font-medium text-info-text">{ITEM.name}</span>
      </Later>
    </Scene>
  );
};

/* ------------------------------------------------------------------ the two roads ---- */

/** A short dotted arrow pointing down: "goes to". */
const Down: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg width="16" height="40" viewBox="0 0 16 40" className={className} aria-hidden="true">
    <path d="M8 2v32" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 4" strokeLinecap="round" />
    <path d="M3 30l5 6 5-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The last scene: the two roads side by side. Left, the clock has run out; right, two of three pieces. Either way, Sam. */
const Either: React.FC<{ still: boolean }> = ({ still }) => {
  const w = useWords();
  const fall = (delay: number) =>
    still
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.35 } }
      : { initial: { opacity: 0, y: -90 }, animate: { opacity: 1, y: 0 }, transition: { delay, type: 'spring' as const, stiffness: 110, damping: 18 } };
  const fade = (delay: number) => ({ initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: still ? 0 : delay, duration: 0.4 } });
  const samGets = (extra: React.ReactNode, delay: number) => (
    <div className="flex items-end gap-2">
      <Person name={RECIPIENT.name} initial={RECIPIENT.initial} tone="info" size={40} />
      <div className="flex items-end gap-1 pb-6">
        {extra}
        <motion.div {...fade(delay)}>
          <Doc size={34} open className="text-info-text" />
        </motion.div>
      </div>
    </div>
  );

  return (
    <Scene
      height={300}
      label={`Two roads, side by side. Left: the clock is at 0 days and ${ITEM.name} go to ${RECIPIENT.name}. Or, right: ${WITNESSES[0].name} and ${WITNESSES[1].name} send their two pieces to ${RECIPIENT.name}; ${WITNESSES[2].name}'s is not needed.`}
    >
      <motion.div className="absolute inset-0 grid grid-cols-[1fr_auto_1fr] items-stretch px-3 py-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        {/* The clock runs out */}
        <div className="flex flex-col items-center justify-between">
          <div className="relative h-[80px] w-[80px]">
            <svg width="80" height="80" viewBox="0 0 80 80" aria-hidden="true">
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
        <div className="flex items-center px-2">
          <motion.span {...fade(1.8)} className="rounded-full bg-surface px-3 py-1 text-[14px] font-semibold text-ink-2 ring-1 ring-line">
            or
          </motion.span>
        </div>

        {/* Two of three pieces */}
        <motion.div className="flex flex-col items-center justify-between" {...fade(2.2)}>
          <div className="flex flex-col items-center gap-1.5">
            <span className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium uppercase tracking-[.08em] text-ink-3">
              <NoRead size={14} />
              {w.witnesses}
            </span>
            <div className="flex items-start gap-3">
              {WITNESSES.map((x, k) => (
                <div key={x.id} className={k === 2 ? 'opacity-40' : ''}>
                  <Person name={x.name} initial={x.initial} tone={k === 2 ? 'muted' : 'accent'} size={34} />
                </div>
              ))}
            </div>
          </div>
          <Down className="text-info-text" />
          {samGets(
            <>
              <motion.div {...fall(2.8)}>
                <KeyPiece size={22} />
              </motion.div>
              <motion.div {...fall(3.0)}>
                <KeyPiece size={22} />
              </motion.div>
            </>,
            3.6,
          )}
        </motion.div>
      </motion.div>
    </Scene>
  );
};

/* ------------------------------------------------------------------- the first-run card ---- */

const FirstRun: React.FC = () => {
  const w = useWords();
  const walk = useWalk();
  const { index: i } = walk;
  const sentence: Record<SceneName, React.ReactNode> = {
    safe: `You put ${ITEM.name} in your safe and choose ${RECIPIENT.name} to receive them.`,
    pieces: `Your key splits: ${WITNESSES[0].name}, ${WITNESSES[1].name} and ${WITNESSES[2].name} each keep a piece, but can read nothing.`,
    checkin: 'Each time you sign in, the clock starts over.',
    quiet: 'Then you go quiet: the clock runs down, and the reminders go unanswered.',
    confirm: `${WITNESSES[0].name} asks, ${WITNESSES[1].name} agrees, and their two pieces go to ${RECIPIENT.name}.`,
    open: `${RECIPIENT.name} puts the two pieces together and opens ${ITEM.name}.`,
    either: `Either way ${RECIPIENT.name} gets ${ITEM.name}: when the clock runs out, or sooner if 2 of your 3 ${w.witnesses} agree.`,
  };
  const quiet = 'h-8 rounded-md px-3 text-[13px] font-medium text-ink-3 hover:bg-surface-2 hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent';

  return (
    <StandIn crumbs={['First visit']} data="walkthrough-a">
      <div className="flex flex-col gap-5 px-1 py-2">
        <div className="min-h-[58px]">
          <Sentence key={i}>{sentence[walk.name]}</Sentence>
        </div>
        <Stage walk={walk} />
        <div className="flex items-center justify-between gap-2">
          <button type="button" className={quiet} onClick={() => walk.go(i - 1)} disabled={i === 0}>
            Back
          </button>
          <div className="flex items-center gap-2" role="group" aria-label="Scenes">
            {SCENES.map((s, k) => (
              <button
                key={s.name}
                type="button"
                aria-label={`Scene ${k + 1} of ${SCENES.length}`}
                aria-current={k === i ? 'step' : undefined}
                onClick={() => walk.go(k)}
                className={`h-2 rounded-full transition-all duration-300 ${k === i ? 'w-5 bg-accent' : 'w-2 bg-line-strong hover:bg-ink-3'}`}
              />
            ))}
          </div>
          {i < LAST ? (
            <button type="button" className={quiet} onClick={() => walk.go(i + 1)}>
              Next
            </button>
          ) : (
            <button type="button" className={quiet} onClick={walk.replay}>
              Replay
            </button>
          )}
        </div>
      </div>
      <HowItWorks>
        <p>
          The clock alone would have released it too. If you do not sign in for the period you chose (here {PERIOD_DAYS} days), reminders go out at 75 % and 90 % of it,
          then a final warning, then {RECIPIENT.name} receives it. Signing in, or following the check-in link in a reminder, starts the clock over.
        </p>
        <p>
          The {w.witnesses} let it happen sooner. Any two of the three can release it together; one alone never can, and fewer pieces than that reveal nothing. Any two will
          do, which is why {WITNESSES[2].name} was not needed.
        </p>
        <p>If you sign in while they are asking, the request is cancelled.</p>
        <p>
          {w.Witnesses} never see what is inside, unless they also receive it. {RECIPIENT.name}'s browser puts the pieces together. Your own copy stays in your safe, as it
          was.
        </p>
      </HowItWorks>
    </StandIn>
  );
};

const Walkthrough: React.FC = () => (
  <SketchPage
    title="A release, acted out"
    answers="Answers: the whole idea, shown once to someone who has never heard of it. Stand-in for a first visit: one sentence per scene, the picture does the rest."
  >
    <Variant id="a" label="Acted out" approach="seven scenes, one sentence each, that play on their own">
      <FirstRun />
    </Variant>
  </SketchPage>
);

export default Walkthrough;
