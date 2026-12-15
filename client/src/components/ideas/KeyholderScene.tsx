import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Person, KeyPiece, Key, Lock, Doc, NoRead } from './figures';
import { Scene } from './frame';
import { KEYHOLDERS, OWNER, RECIPIENT, THINGS, type Cast } from './sample';
import { useScene, type Phase } from './useScene';

/**
 * Sketch a on the app's kit: a whole key splits into three equal pieces, one piece alone leaves the lock shut,
 * two together open it. It rests on "together", which makes the point as a still. Made-up people, so "Example".
 */
const PHASES = [
  { name: 'whole', ms: 1600 },
  { name: 'split', ms: 1600 },
  { name: 'alone', ms: 2400 },
  { name: 'together', ms: 3000 },
] as const satisfies ReadonlyArray<Phase>;

// Where each keyholder stands in the picture, in % of its width and height.
const SPOT = [
  { x: 14, y: 72 },
  { x: 42, y: 78 },
  { x: 70, y: 72 },
];
const LOCK = { x: 34, y: 9 };
/** A keyholder. Only the circle fades when they are not part of the story; the words stay readable. */
const Holder: React.FC<{ name: string; initial: string; accent: boolean; fade: boolean; note?: string }> = ({ name, initial, accent, fade, note }) => (
  <div className="flex flex-col items-center gap-1.5">
    <div
      className={`flex h-[42px] w-[42px] items-center justify-center rounded-full text-[17px] font-semibold ring-1 transition-opacity duration-300 ${fade ? 'opacity-40' : ''} ${accent ? 'bg-accent-soft text-accent-text ring-accent' : 'bg-surface text-ink ring-line-strong'}`}
      aria-hidden="true"
    >
      {initial}
    </div>
    <span className="text-[13px] font-medium text-ink">{name}</span>
    {note && <span className="text-[12px] text-ink-2">{note}</span>}
  </div>
);

const SAM = { x: 88, y: 22 };
// Where the things come to rest once the lock opens: between the lock and the recipient.
const DOC = { x: 63, y: 11 };

export const KeyholderScene: React.FC<{ as?: 'owner' | 'keyholder'; ownerName?: string }> = ({ as = 'owner', ownerName }) => {
  const scene = useScene(PHASES);
  const split = scene.reached('split');
  const alone = scene.name === 'alone';
  const together = scene.name === 'together';
  const reduced = scene.reduced;
  const t = reduced ? { duration: 0.3 } : { type: 'spring' as const, stiffness: 120, damping: 18 };

  const viewer = as === 'keyholder';
  // When the viewer is a keyholder they are the first of the three.
  const people: Cast[] = viewer ? [{ name: 'You', initial: OWNER.initial }, { name: 'Ben', initial: 'B' }, { name: 'Cy', initial: 'C' }] : [...KEYHOLDERS];
  const [a, b, c] = people;
  const who = ownerName?.trim() || 'Their';
  const thing = viewer ? `${who}'s things` : THINGS[1];
  const youCase = viewer ? 'Your piece' : `${a.name}'s piece`;
  const pair = viewer ? `Your piece and ${b.name}'s together` : `${a.name}'s and ${b.name}'s pieces together`;

  const label = !split
    ? `A whole key to ${thing}, locked. It has not been split yet.`
    : !alone && !together
      ? `The key splits into three equal pieces, one each for ${a.name}, ${b.name} and ${c.name}.${viewer ? '' : " They can't read the codes."}`
      : alone
        ? `${youCase} alone is at the lock. Still locked.`
        : `${pair} open the lock, and ${thing} go to ${RECIPIENT.name}. ${c.name}'s piece is not needed.${viewer ? '' : " They can't read the codes."}`;

  return (
    <Scene id="keyholder" label={label} height={300} scene={scene} example>
      {/* On a wide screen the contents stay together in a box in the middle of the grey area. */}
      <div className="absolute inset-y-0 left-1/2 w-full max-w-[520px] -translate-x-1/2">
      {/* The safe. The shake sits on an inner element: framer's transform would replace the centring one. */}
      <div className="absolute -translate-x-1/2" style={{ left: `${LOCK.x + 8}%`, top: `${LOCK.y}%` }}>
        <motion.div
          className="flex flex-col items-center gap-1"
          animate={alone && !reduced ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
          transition={{ duration: 0.5, delay: alone ? 0.7 : 0 }}
        >
          <Lock size={48} open={together} className={`transition-colors duration-300 ${together ? 'text-info-text' : 'text-ink'}`} />
          {/* A long name is cut, never the "'s things" after it. */}
          <span className="flex max-w-[130px] whitespace-nowrap text-[12px] text-ink-3">
            {viewer ? (
              <>
                <span className="truncate">{who}</span>
                <span className="flex-none">'s things</span>
              </>
            ) : (
              thing
            )}
          </span>
        </motion.div>
      </div>

      {/* The recipient, waiting at the right */}
      <div className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${SAM.x}%`, top: `${SAM.y - 14}%` }}>
        <Person name={RECIPIENT.name} initial={RECIPIENT.initial} tone={together ? 'info' : 'muted'} size={40} label={together ? 'Gets them' : undefined} />
      </div>

      {/* What was in the lock goes to the recipient once it opens */}
      <AnimatePresence>
        {together && (
          <motion.div
            key="doc"
            className="absolute"
            initial={reduced ? { left: `${DOC.x}%`, top: `${DOC.y}%`, opacity: 0 } : { left: `${LOCK.x + 8}%`, top: `${DOC.y}%`, opacity: 0 }}
            animate={{ left: `${DOC.x}%`, top: `${DOC.y}%`, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduced ? { duration: 0.3 } : { delay: 0.9, duration: 0.9, ease: 'easeInOut' }}
          >
            <Doc size={32} open className="text-info-text" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* The whole key, before it splits */}
      <AnimatePresence>
        {!split && (
          <motion.div key="key" className="absolute left-[42%] top-[44%] -translate-x-1/2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: reduced ? 1 : 1.3 }} transition={{ duration: 0.3 }}>
            <Key size={52} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* The keyholders */}
      {people.map((x, i) => (
        <div key={i} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${SPOT[i].x}%`, top: `${SPOT[i].y}%` }}>
          <Holder name={x.name} initial={x.initial} accent={split} fade={(alone && i !== 0) || (together && i === 2)} note={together && i === 2 ? 'Not needed' : undefined} />
        </div>
      ))}

      {/* The pieces: one to each keyholder; the first one tries the lock alone; then the first two together */}
      {split &&
        people.map((_, i) => {
          const home = { left: `${SPOT[i].x + 6}%`, top: `${SPOT[i].y - 22}%` };
          // Knocking at the lock from its left, side by side, so two pieces never hide each other.
          const atLock = { left: `calc(${LOCK.x + 8}% - ${44 + i * 32}px)`, top: `${LOCK.y + 3}%` };
          const goes = (alone && i === 0) || (together && i < 2);
          const faded = (alone && i !== 0) || (together && i === 2);
          return (
            <motion.div
              key={i}
              className="absolute"
              initial={reduced ? { ...(goes ? atLock : home), opacity: 0 } : { left: '40%', top: '44%', opacity: 0 }}
              animate={{ ...(goes ? atLock : home), opacity: faded ? 0.35 : 1 }}
              transition={{ ...t, delay: reduced || alone || together ? 0 : i * 0.12 }}
            >
              <KeyPiece size={28} />
            </motion.div>
          );
        })}

      {/* Opening it for someone is not reading it. Left out for an invited person, who may also be a recipient. */}
      {split && !viewer && (
        <motion.div
          className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-1.5 text-[12px] text-ink-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: reduced ? 0 : 0.6 }}
        >
          <NoRead size={15} /> They can't read the codes
        </motion.div>
      )}

      {/* Alone: the lock stays shut */}
      <AnimatePresence>
        {alone && (
          <motion.div
            key="no"
            className="absolute flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-[12px] font-medium text-ink-2 shadow-sm ring-1 ring-line"
            style={{ left: `${LOCK.x + 8}%`, top: `${LOCK.y + 30}%` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: reduced ? 0 : 0.9, duration: 0.3 }}
          >
            <NoRead size={15} className="text-ink-3" /> Still locked
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </Scene>
  );
};
