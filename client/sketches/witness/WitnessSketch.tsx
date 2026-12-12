import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SketchPage, Variant, StandIn, Sentence, HowItWorks, Scene } from '../kit/frame';
import { Person, KeyPiece, Key, Lock, Doc, NoRead } from '../kit/figures';
import { usePhases } from '../kit/phases';
import { useWords } from '../kit/words';
import { WITNESSES, ITEM } from '../kit/data';

/* ------------------------------------------------------------------ A: the key splits ---- */

const A_PHASES = [
  { name: 'whole', ms: 1600 },
  { name: 'split', ms: 1600 },
  { name: 'held', ms: 1400 },
  { name: 'alone', ms: 2400 },
  { name: 'rest', ms: 1400 },
] as const;

// Where each witness stands in the scene, in % of its width and height.
const SPOT = [
  { x: 16, y: 70 },
  { x: 50, y: 78 },
  { x: 84, y: 70 },
];

const KeySplits: React.FC = () => {
  const w = useWords();
  const p = usePhases(A_PHASES);
  const split = p.reached('split');
  const alone = p.name === 'alone';
  const t = p.reduced ? { duration: 0.3 } : { type: 'spring' as const, stiffness: 120, damping: 18 };

  return (
    <StandIn crumbs={['Settings', w.Witnesses]} title={w.Witnesses} data="witness-a">
      <Sentence>A {w.witness} keeps one piece of a key. One piece alone opens nothing.</Sentence>
      <Scene label={`Your key splits into three pieces. ${WITNESSES.map((x) => x.name).join(', ')} each keep one. ${WITNESSES[0].name}'s piece alone does not open the lock.`} height={250}>
        {/* The safe, top centre */}
        <motion.div
          className="absolute left-1/2 top-3 flex -translate-x-1/2 items-end gap-1 text-ink"
          animate={alone && !p.reduced ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
          transition={{ duration: 0.5, delay: 0.7 }}
        >
          <Lock size={50} className="text-ink" />
          <Doc size={30} className="mb-1 text-ink-3" />
        </motion.div>
        <span className="absolute left-1/2 top-[66px] -translate-x-1/2 whitespace-nowrap text-[12px] text-ink-3">{ITEM.name}</span>

        {/* The whole key, before it splits */}
        <AnimatePresence>
          {!split && (
            <motion.div key="key" className="absolute left-1/2 top-[44%] -translate-x-1/2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: p.reduced ? 1 : 1.3 }} transition={{ duration: 0.3 }}>
              <Key size={52} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* The witnesses */}
        {WITNESSES.map((x, i) => (
          <div key={x.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${SPOT[i].x}%`, top: `${SPOT[i].y}%` }}>
            <Person name={x.name} initial={x.initial} tone={split ? 'accent' : 'ink'} dim={alone && i !== 0} size={42} />
          </div>
        ))}

        {/* The pieces: from the key's place to each witness; then Ana's tries the lock alone */}
        {split &&
          WITNESSES.map((x, i) => {
            const home = { left: `${SPOT[i].x + 7}%`, top: `${SPOT[i].y - 20}%` };
            const atLock = { left: '34%', top: '9%' };
            const to = alone && i === 0 ? atLock : home;
            return (
              <motion.div
                key={x.id}
                className="absolute"
                initial={p.reduced || p.frozen ? { ...home, opacity: 0 } : { left: '47%', top: '44%', opacity: 0 }}
                animate={{ ...to, opacity: alone && i !== 0 ? 0.35 : 1 }}
                transition={{ ...t, delay: p.reduced || alone ? 0 : i * 0.12 }}
              >
                <KeyPiece size={30} />
              </motion.div>
            );
          })}

        {/* Alone: the lock stays shut */}
        <AnimatePresence>
          {alone && (
            <motion.div
              key="no"
              className="absolute left-1/2 top-[86px] flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-[12px] font-medium text-ink-2 shadow-sm ring-1 ring-line"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ delay: p.reduced ? 0 : 0.9, duration: 0.3 }}
            >
              <NoRead size={15} className="text-ink-3" /> Still locked
            </motion.div>
          )}
        </AnimatePresence>
      </Scene>
      <HowItWorks>
        <p>Your browser makes a key for what you pass on, splits it into one piece per {w.witness}, and locks each piece so only that person can take it out.</p>
        <p>A {w.witness} cannot read anything in your safe. Enough of them together can release it to the people you chose, early. How many is your choice, never just one.</p>
        <p>A {w.witness} is someone with an account here who accepted the duty.</p>
      </HowItWorks>
    </StandIn>
  );
};

/* ------------------------------------------------------------- B: pieces land in the list ---- */

const B_PHASES = [
  { name: 'invited', ms: 1400 },
  { name: 'ana', ms: 1100 },
  { name: 'ben', ms: 1100 },
  { name: 'cy', ms: 1700 },
  { name: 'rest', ms: 1400 },
] as const;

const InTheList: React.FC = () => {
  const w = useWords();
  const p = usePhases(B_PHASES);
  const holds = (id: string) => p.reached(id as (typeof B_PHASES)[number]['name']);

  return (
    <StandIn crumbs={['Settings', w.Witnesses]} title={w.Witnesses} data="witness-b">
      <Sentence>Each {w.witness} holds one piece of your key, and can read nothing.</Sentence>
      <ul role="list" className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line">
        {WITNESSES.map((x) => {
          const has = holds(x.id);
          return (
            <li key={x.id} className="flex items-center gap-3 px-4 py-3">
              <div className={`flex h-10 w-10 flex-none items-center justify-center rounded-full font-semibold ring-1 transition-colors duration-500 ${has ? 'bg-accent-soft text-accent-text ring-accent' : 'bg-surface-2 text-ink-3 ring-line'}`}>
                {x.initial}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">{x.name}</span>
                <span className="text-[12px] text-ink-3">{has ? 'Holds a piece' : 'Invited'}</span>
              </div>
              <span className="flex items-center gap-1 text-ink-3" title="Cannot read your files">
                <NoRead size={16} />
              </span>
              <div className="relative h-9 w-9 flex-none rounded-lg border border-dashed border-line-strong">
                <AnimatePresence>
                  {has && (
                    <motion.div
                      key="piece"
                      className="absolute inset-0 flex items-center justify-center"
                      initial={p.reduced || p.frozen ? { opacity: 0 } : { opacity: 0, x: -120, y: -30, rotate: -20 }}
                      animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
                      exit={{ opacity: 0 }}
                      transition={p.reduced ? { duration: 0.3 } : { type: 'spring', stiffness: 160, damping: 16 }}
                    >
                      <KeyPiece size={28} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </li>
          );
        })}
      </ul>
      <HowItWorks>
        <p>A {w.witness} gets their piece when they accept your invitation. Until then the slot stays empty.</p>
        <p>The crossed eye means they cannot open your files. Enough pieces together can release them early, to the people you chose.</p>
      </HowItWorks>
    </StandIn>
  );
};

const WitnessSketch: React.FC = () => (
  <SketchPage title="A witness" answers={'Answers: "People aren\'t even going to realize what a witness is." Stand-in for Settings › Witnesses, where the idea first meets you in use.'}>
    <Variant id="a" label="The key splits" approach="a scene: your key breaks into pieces that go to people">
      <KeySplits />
    </Variant>
    <Variant id="b" label="Pieces in the list" approach="in place: each person's row gets their piece as they accept">
      <InTheList />
    </Variant>
  </SketchPage>
);

export default WitnessSketch;
