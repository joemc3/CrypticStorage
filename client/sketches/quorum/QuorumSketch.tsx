import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SketchPage, Variant, StandIn, Sentence, HowItWorks, Scene } from '../kit/frame';
import { Person, KeyPiece, Lock, Doc } from '../kit/figures';
import { usePhases } from '../kit/phases';
import { useWords, type Words } from '../kit/words';
import { WITNESSES, RECIPIENT, THRESHOLD } from '../kit/data';

type Id = (typeof WITNESSES)[number]['id'];
const N = WITNESSES.length;
const nameOf = (id: Id) => WITNESSES.find((x) => x.id === id)!.name;
const list = (ids: Id[]) => ids.map(nameOf).join(' and ');

/* ------------------------------------------------------------------------- shared bits ---- */

/** The real control on Settings › Witnesses, cut down to "2 of 3". Never 1. */
const Stepper: React.FC<{ k: number; setK: (k: number) => void }> = ({ k, setK }) => {
  const btn =
    'flex h-8 w-8 items-center justify-center rounded-md border border-line-strong bg-surface text-[17px] font-medium leading-none text-ink hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <div role="group" aria-label={`Release needs ${k} of ${N}`} className="flex items-center gap-1 self-start rounded-lg bg-sunk p-1">
      <button type="button" className={btn} aria-label="Fewer needed" disabled={k <= 2} onClick={() => setK(k - 1)}>
        −
      </button>
      <span className="min-w-[60px] text-center text-[15px] font-semibold tabular-nums text-ink" aria-live="polite">
        <span className="text-accent-text">{k}</span> of {N}
      </span>
      <button type="button" className={btn} aria-label="More needed" disabled={k >= N} onClick={() => setK(k + 1)}>
        +
      </button>
    </div>
  );
};

/** Width of the scene in px, so pieces can move between measured places. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Under the lock: "Still locked", or the item on its way to the recipient. */
const Status: React.FC<{ open: boolean; tried: boolean; reduced: boolean; className?: string }> = ({ open, tried, reduced, className = '' }) => (
  <div className={`flex justify-center ${className}`}>
    <AnimatePresence mode="wait">
      {open ? (
        <motion.span
          key="open"
          className="flex items-center gap-1.5 rounded-full bg-info-soft py-1 pl-1.5 pr-3 text-[12px] font-medium text-info-text"
          initial={{ opacity: 0, y: reduced ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, delay: reduced ? 0 : 0.45 }}
        >
          <Doc size={18} open className="text-info-text" /> For {RECIPIENT.name}
        </motion.span>
      ) : tried ? (
        <motion.span
          key="shut"
          className="flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-[12px] font-medium text-ink-2 shadow-sm ring-1 ring-line"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, delay: reduced ? 0 : 0.5 }}
        >
          <Lock size={14} className="text-ink-3" /> Still locked
        </motion.span>
      ) : null}
    </AnimatePresence>
  </div>
);

const sentence = (k: number, w: Words, verb: 'a' | 'b') => {
  if (verb === 'a')
    return k < N
      ? `Any ${k} of your ${N} ${w.witnesses} together can release it early; ${k === 2 ? 'one alone' : 'fewer'} can't.`
      : `All ${N} of your ${w.witnesses} together can release it early; fewer can't.`;
  return k < N ? `It's released early once any ${k} of your ${N} ${w.witnesses} agree.` : `It's released early once all ${N} of your ${w.witnesses} agree.`;
};

/* -------------------------------------------------------------- A: slots in the lock ---- */

const A_PHASES = [
  { name: 'held', ms: 1600 },
  { name: 'one', ms: 2200 },
  { name: 'two', ms: 1600 },
  { name: 'open', ms: 2400 },
  { name: 'reset', ms: 1200 },
  { name: 'other-pair', ms: 3200 },
] as const;
type APhase = (typeof A_PHASES)[number]['name'];

const FIRST: Id[] = ['ana', 'ben', 'cy'];
const OTHER: Id[] = ['ben', 'cy', 'ana'];

/** Whose pieces are in the lock, in slot order, for a phase. */
function slotted(phase: APhase, k: number): Id[] {
  switch (phase) {
    case 'one':
      return FIRST.slice(0, 1);
    case 'two':
      return FIRST.slice(0, 2);
    case 'open':
      return FIRST.slice(0, k);
    case 'other-pair':
      return OTHER.slice(0, k);
    default:
      return [];
  }
}

// Geometry in px inside the scene.
const A_H = 286;
const SLOT = 40;
const GAP = 10;
const SLOT_Y = 84; // centre of the slots
const HAND_Y = 180; // centre of a held piece
const PERSON_TOP = 206;
const PIECE = 30;
const PEOPLE_X = [0.18, 0.5, 0.82];

const SlotsInTheLock: React.FC = () => {
  const w = useWords();
  const p = usePhases(A_PHASES);
  const [k, setKRaw] = useState(THRESHOLD);
  const setK = (v: number) => {
    setKRaw(v);
    p.restart();
  };
  const [ref, W] = useWidth();

  const inLock = slotted(p.name, k);
  const open = inLock.length >= k;
  const tried = inLock.length > 0 && !open;
  const slotX = (i: number) => W / 2 + (i - (k - 1) / 2) * (SLOT + GAP);
  const handX = (i: number) => W * PEOPLE_X[i];
  const plateW = Math.max(k * SLOT + (k - 1) * GAP + 36, 128);
  const still = p.reduced || p.frozen;
  const move = p.reduced ? { duration: 0 } : { type: 'spring' as const, stiffness: 110, damping: 17 };
  const fade = { duration: p.reduced ? 0.4 : 0.25 };

  const label = open
    ? `${list(inLock)} put their pieces in. All ${k} slots are filled, the lock opens, and the item goes to ${RECIPIENT.name}.`
    : tried
      ? `${list(inLock)} ${inLock.length === 1 ? 'puts a piece' : 'put their pieces'} in. ${inLock.length} of ${k} slots filled; still locked.`
      : `The lock has ${k} empty slots. ${WITNESSES.map((x) => x.name).join(', ')} each hold an identical piece.`;

  return (
    <StandIn crumbs={['Settings', w.Witnesses]} title={w.Witnesses} data="kofn-a">
      <Sentence>{sentence(k, w, 'a')}</Sentence>
      <Stepper k={k} setK={setK} />
      <Scene label={label} height={A_H}>
        <div ref={ref} className="absolute inset-0">
          {W > 0 && (
            <>
              {/* The lock plate: the lock, and one slot per piece it needs */}
              <motion.div
                className={`absolute rounded-2xl bg-surface shadow-sm ring-1 transition-colors duration-500 ${open ? 'ring-info-text' : 'ring-line'}`}
                style={{ top: 10, height: 104 }}
                initial={false}
                animate={{ left: W / 2 - plateW / 2, width: plateW }}
                transition={p.reduced ? { duration: 0 } : { duration: 0.3 }}
              />
              <motion.div
                className="absolute"
                style={{ top: 16, left: W / 2 - 21 }}
                animate={tried && !p.reduced && !p.frozen ? { x: [0, -4, 4, -3, 3, 0] } : { x: 0 }}
                transition={{ duration: 0.45, delay: 0.6 }}
              >
                <Lock size={42} open={open} className={`transition-colors duration-500 ${open ? 'text-info-text' : 'text-ink'}`} />
              </motion.div>
              <AnimatePresence initial={false}>
                {Array.from({ length: k }, (_, i) => (
                  <motion.div
                    key={i}
                    className={`absolute rounded-lg border-2 transition-colors duration-300 ${i < inLock.length ? 'border-solid border-accent bg-accent-soft' : 'border-dashed border-line-strong'}`}
                    style={{ top: SLOT_Y - SLOT / 2, width: SLOT, height: SLOT }}
                    initial={{ opacity: 0, left: slotX(i) - SLOT / 2 }}
                    animate={{ opacity: 1, left: slotX(i) - SLOT / 2 }}
                    exit={{ opacity: 0 }}
                    transition={p.reduced ? { duration: 0.3 } : { duration: 0.3 }}
                  />
                ))}
              </AnimatePresence>

              <Status open={open} tried={tried} reduced={p.reduced} className="absolute inset-x-0 top-[124px]" />

              {/* The people, each holding an identical piece */}
              {WITNESSES.map((x, i) => (
                <div key={x.id} className="absolute -translate-x-1/2" style={{ left: handX(i), top: PERSON_TOP }}>
                  <Person name={x.name} initial={x.initial} size={40} tone={inLock.includes(x.id) ? 'accent' : 'ink'} />
                </div>
              ))}

              {/* The pieces: in a hand, or in a slot */}
              {WITNESSES.map((x, i) => {
                const at = inLock.indexOf(x.id);
                const hand = { x: handX(i) - PIECE / 2, y: HAND_Y - PIECE / 2 };
                const slot = at >= 0 ? { x: slotX(at) - PIECE / 2, y: SLOT_Y - PIECE / 2 } : hand;
                if (still) {
                  // Reduced motion and frozen frames: nothing flies; the piece fades out of the hand and into the slot.
                  return (
                    <React.Fragment key={x.id}>
                      <motion.div className="absolute left-0 top-0" style={hand} initial={false} animate={{ opacity: at >= 0 ? 0 : 1 }} transition={fade}>
                        <KeyPiece size={PIECE} />
                      </motion.div>
                      {at >= 0 && (
                        <motion.div className="absolute left-0 top-0" style={slot} initial={p.frozen ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={fade}>
                          <KeyPiece size={PIECE} />
                        </motion.div>
                      )}
                    </React.Fragment>
                  );
                }
                return (
                  <motion.div key={x.id} className="absolute left-0 top-0" initial={false} animate={slot} transition={{ ...move, delay: at > 0 && p.name !== 'two' ? at * 0.25 : 0 }}>
                    <KeyPiece size={PIECE} />
                  </motion.div>
                );
              })}
            </>
          )}
        </div>
      </Scene>
      <HowItWorks>
        <p>
          Each {w.witness} holds an identical {w.piece} of the key to what you pass on. Any {k} of them together open it; fewer show nothing. Which ones doesn't matter.
        </p>
        <p>
          The {w.witnesses} can't read it themselves: each one who agrees sends their {w.piece} on to {RECIPIENT.name}, whose browser puts them together.
        </p>
        <p>Between 2 and {N}. Never 1, so no single person can release anything. If you sign in while they're asking, the request is cancelled.</p>
      </HowItWorks>
    </StandIn>
  );
};

/* ------------------------------------------------------------- B: an agreement meter ---- */

const B_PHASES = [
  { name: 'none', ms: 1400 },
  { name: 'one', ms: 1900 },
  { name: 'two', ms: 2800 },
  { name: 'again', ms: 1000 },
  { name: 'other-one', ms: 1600 },
  { name: 'other-pair', ms: 2800 },
] as const;
type BPhase = (typeof B_PHASES)[number]['name'];

const OTHER_B: Id[] = ['cy', 'ben', 'ana'];

function agreeing(phase: BPhase, k: number): Id[] {
  switch (phase) {
    case 'one':
      return FIRST.slice(0, 1);
    case 'two':
      return FIRST.slice(0, k);
    case 'other-one':
      return OTHER_B.slice(0, 1);
    case 'other-pair':
      return OTHER_B.slice(0, k);
    default:
      return [];
  }
}

const Check: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2.5 6.2 5 8.6l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const AgreementMeter: React.FC = () => {
  const w = useWords();
  const p = usePhases(B_PHASES);
  const [k, setKRaw] = useState(THRESHOLD);
  const [manual, setManual] = useState<Id[] | null>(null);
  const setK = (v: number) => {
    setKRaw(v);
    p.restart();
  };

  // Tapping a person takes over from the loop; after a quiet spell the loop plays again.
  useEffect(() => {
    if (!manual) return;
    const t = window.setTimeout(() => {
      setManual(null);
      p.restart();
    }, 9000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manual]);

  const agreed = manual ?? agreeing(p.name, k);
  const count = agreed.length;
  const open = count >= k;
  const tried = count > 0 && !open;
  const toggle = (id: Id) => setManual(agreed.includes(id) ? agreed.filter((a) => a !== id) : [...agreed, id]);
  const fade = { duration: p.reduced ? 0.4 : 0.35 };
  const mark = (k / N) * 100;

  const label = open
    ? `${list(agreed)} agree. The meter reaches the mark at ${k} of ${N}, the lock opens and the item goes to ${RECIPIENT.name}.${count < N ? ' The others are not needed.' : ''}`
    : count
      ? `${list(agreed)} ${count === 1 ? 'agrees' : 'agree'}. The meter is short of the mark at ${k} of ${N}; still locked.`
      : `Nobody agrees yet. The meter is empty; the mark is at ${k} of ${N}.`;

  return (
    <StandIn crumbs={['Settings', w.Witnesses]} title={w.Witnesses} data="kofn-b">
      <Sentence>{sentence(k, w, 'b')}</Sentence>
      <Stepper k={k} setK={setK} />
      <Scene label={label} height={256}>
        <div className="absolute inset-0 flex flex-col justify-between px-8 pb-4 pt-5">
          {/* The people: tap to agree */}
          <div className="flex justify-around">
            {WITNESSES.map((x) => {
              const on = agreed.includes(x.id);
              const spare = open && !on;
              return (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${x.name}${on ? ' agrees' : ''}`}
                  onClick={() => toggle(x.id)}
                  className="flex w-[84px] flex-col items-center gap-1.5 rounded-xl py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className={`relative transition-opacity duration-500 ${spare ? 'opacity-40' : ''}`}>
                    <motion.span
                      className={`flex h-12 w-12 items-center justify-center rounded-full text-[19px] font-semibold ring-1 transition-colors duration-300 ${on ? 'bg-accent-soft text-accent-text ring-accent' : 'bg-surface text-ink ring-line-strong'}`}
                      animate={on && !p.reduced && !p.frozen ? { scale: [1, 1.14, 1] } : { scale: 1 }}
                      transition={{ duration: 0.4 }}
                    >
                      {x.initial}
                    </motion.span>
                    {on && (
                      <motion.span
                        className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-ink ring-2 ring-surface-2"
                        initial={p.frozen ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={fade}
                      >
                        <Check />
                      </motion.span>
                    )}
                  </span>
                  <span className={`text-[13px] font-medium text-ink transition-opacity duration-500 ${spare ? 'opacity-40' : ''}`}>{x.name}</span>
                  <span className={`h-4 text-[12px] font-medium text-ink-2 transition-opacity duration-500 ${spare ? 'opacity-100' : 'opacity-0'}`}>Not needed</span>
                </button>
              );
            })}
          </div>

          {/* The meter: one step per agreement, whoever it is; the lock sits on the mark */}
          <div className="relative mx-2 pt-[46px]">
            <div className="absolute top-0 -translate-x-1/2 transition-[left] duration-300" style={{ left: `${mark}%` }}>
              <Lock size={40} open={open} className={`transition-colors duration-500 ${open ? 'text-info-text' : 'text-ink'}`} />
            </div>
            <div className="absolute top-[40px] h-[26px] w-0.5 -translate-x-1/2 rounded-full bg-ink transition-[left] duration-300" style={{ left: `${mark}%` }} />
            <div className="flex h-3.5 gap-1 overflow-hidden rounded-full">
              {Array.from({ length: N }, (_, i) => (
                <div key={i} className={`relative flex-1 overflow-hidden bg-sunk ${i >= k && !(i < count) ? 'opacity-50' : ''}`}>
                  <motion.div
                    className={`absolute inset-0 origin-left ${open ? 'bg-info-text' : 'bg-accent'} transition-colors duration-500`}
                    initial={false}
                    animate={p.reduced || p.frozen ? { opacity: i < count ? 1 : 0, scaleX: 1 } : { scaleX: i < count ? 1 : 0, opacity: 1 }}
                    transition={p.reduced ? fade : { type: 'spring', stiffness: 140, damping: 20 }}
                  />
                </div>
              ))}
            </div>
          </div>

          <Status open={open} tried={tried} reduced={p.reduced} className="h-7" />
        </div>
      </Scene>
      <HowItWorks>
        <p>Each agreement moves the meter one step, whoever gives it: any {k} of your {N} {w.witnesses} reach the mark. One alone never does.</p>
        <p>
          Agreeing means sending their {w.piece} of the key on to {RECIPIENT.name}, whose browser opens the item. The {w.witnesses} can't read it themselves.
        </p>
        <p>The mark is yours to set, between 2 and {N}, never 1. If you sign in while they're asking, the request is cancelled.</p>
      </HowItWorks>
    </StandIn>
  );
};

const QuorumSketch: React.FC = () => (
  <SketchPage
    title="2 of 3"
    answers={'Answers: "2 of 3" as text means nothing to a newcomer. Stand-in for Settings › Keyholders, where you choose how many must agree.'}
  >
    <Variant id="a" label="Slots in the lock" approach="the lock has one slot per piece it needs; try − / +">
      <SlotsInTheLock />
    </Variant>
    <Variant id="b" label="Agreement meter" approach="people light up as they agree; tap one to try">
      <AgreementMeter />
    </Variant>
  </SketchPage>
);

export default QuorumSketch;
