import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KeyPiece, Lock, Doc } from './figures';
import { Scene } from './frame';
import { useScene } from './useScene';

/**
 * Sketch a of the quorum: the lock has one empty slot per piece it needs; keyholders put pieces in; once the
 * slots are full it opens, and a different set of the same size opens it just as well. Built from the person's
 * real keyholders and number, so there is no "Example" tag. What opens goes to people this picture does not know.
 */
export interface QuorumPerson {
  id: string;
  name: string;
  invited: boolean;
}

const FALLBACK_W = 288; // jsdom has no layout; a real picture measures itself
const SLOT_GAP = 6;
const PIECE = 22;
const ROW = 86; // room for the piece that rests above each circle

const initialOf = (name: string) => (name.trim()[0] ?? '?').toUpperCase();

/** Width of the picture in px, so pieces can move between measured places. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w || FALLBACK_W] as const;
}

/** Accepted keyholders first: only they hold a piece today; invited ones take the roles after them. */
function sets(order: QuorumPerson[], needed: number) {
  const n = order.length;
  const accepted = order.filter((p) => !p.invited).length;
  const one = order.slice(0, needed).map((p) => p.id);
  // A different set of the same size: from the accepted when there are more of them than needed, else from the end.
  const end = accepted > needed ? accepted : n;
  const other = order.slice(end - needed, end).map((p) => p.id);
  // With exactly `needed` accepted, any other set would rest on people who have not accepted: leave it out.
  const hasOther = needed < n && !(accepted === needed);
  return { one, other, hasOther, accepted };
}

const Inner: React.FC<{ people: QuorumPerson[]; needed: number }> = ({ people, needed }) => {
  const order = useMemo(() => [...people.filter((p) => !p.invited), ...people.filter((p) => p.invited)], [people]);
  const n = order.length;
  const { one, other, hasOther, accepted } = sets(order, needed);
  const hypothetical = accepted < needed;

  const phases = useMemo(
    () => [
      { name: 'held', ms: 1600 },
      { name: 'one', ms: 2200 },
      { name: 'all', ms: 2400 },
      ...(hasOther ? [{ name: 'other', ms: 3200 }] : []),
    ],
    [hasOther],
  );
  const scene = useScene(phases);
  const reduced = scene.reduced;
  const [ref, W] = useWidth();

  const inLock = scene.name === 'one' ? one.slice(0, 1) : scene.name === 'all' ? one : scene.name === 'other' ? other : [];
  const open = inLock.length >= needed;
  const tried = inLock.length > 0 && !open;

  // The lock plate and its slots.
  const slot = Math.max(22, Math.min(36, Math.floor((W - 48 - (needed - 1) * SLOT_GAP) / needed)));
  const slotY = 62 + slot / 2;
  const slotX = (i: number) => W / 2 + (i - (needed - 1) / 2) * (slot + SLOT_GAP);
  const plateW = needed * slot + (needed - 1) * SLOT_GAP + 32;
  const plateH = 62 + slot + 12 - 8;

  // The people: one row up to four, else two.
  const rows = n <= 4 ? 1 : 2;
  const perRow = Math.ceil(n / rows);
  const colW = Math.min(96, W / perRow);
  const size = Math.max(28, Math.min(40, Math.floor(colW - 18)));
  const peopleTop = 8 + plateH + 8 + (hypothetical ? 76 : 50);
  const height = peopleTop + rows * ROW + 40;
  const place = (i: number) => {
    const r = Math.floor(i / perRow);
    const inRow = r === rows - 1 ? n - r * perRow : perRow;
    const c = i - r * perRow;
    return { cx: W / 2 + (c - (inRow - 1) / 2) * colW, cy: peopleTop + r * ROW + size / 2 };
  };

  const names = (ids: string[]) => {
    const ns = ids.map((id) => order.find((p) => p.id === id)!.name);
    return ns.length > 1 ? `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}` : ns[0];
  };
  const shown = open
    ? `${names(inLock)} put their pieces in. All ${needed} slots are filled, the lock opens and what it holds goes to the people you choose.`
    : tried
      ? `${names(inLock)} puts a piece in. 1 of ${needed} slots is filled; still locked.`
      : `The lock has ${needed} empty slots. Any ${needed} pieces open it. ${accepted} of ${n} keyholders ${accepted === 1 ? 'has' : 'have'} accepted and ${accepted === 1 ? 'holds' : 'hold'} one.`;
  const label = hypothetical ? `How it will work once enough have accepted. ${shown}` : shown;

  const fade = { duration: reduced ? 0.4 : 0.25 };
  const move = reduced ? { duration: 0 } : { type: 'spring' as const, stiffness: 110, damping: 17 };

  return (
    <Scene id="quorum" label={label} height={height} scene={scene}>
      {/* On a wide screen the contents stay together in a box in the middle of the grey area. */}
      <div ref={ref} className="absolute inset-y-0 left-1/2 w-full max-w-[520px] -translate-x-1/2">
        {/* The lock plate: the lock, and one slot per piece it needs */}
        <div
          className={`absolute rounded-2xl bg-surface shadow-sm ring-1 transition-colors duration-500 ${open ? 'ring-info-text' : 'ring-line'}`}
          style={{ top: 8, height: plateH, left: W / 2 - plateW / 2, width: plateW }}
        />
        <motion.div
          className="absolute"
          style={{ top: 14, left: W / 2 - 18 }}
          animate={tried && !reduced ? { x: [0, -4, 4, -3, 3, 0] } : { x: 0 }}
          transition={{ duration: 0.45, delay: 0.6 }}
        >
          <Lock size={36} open={open} className={`transition-colors duration-500 ${open ? 'text-info-text' : 'text-ink'}`} />
        </motion.div>
        {Array.from({ length: needed }, (_, i) => (
          <div
            key={i}
            data-slot={i < inLock.length ? 'filled' : 'empty'}
            className={`absolute rounded-lg border-2 transition-colors duration-300 ${i < inLock.length ? 'border-solid border-accent bg-accent-soft' : 'border-dashed border-line-strong'}`}
            style={{ top: slotY - slot / 2, left: slotX(i) - slot / 2, width: slot, height: slot }}
          />
        ))}

        {/* Under the lock: still locked, or released to whoever the owner chose */}
        <div className="absolute inset-x-0 flex justify-center" style={{ top: 8 + plateH + 8 }}>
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
                <Doc size={18} open className="text-info-text" /> Goes to the people you choose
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
        {hypothetical && (
          <p className="absolute inset-x-0 text-center text-[12px] text-ink-3" style={{ top: 8 + plateH + 8 + 28 }}>
            Once they accept
          </p>
        )}

        {/* The people */}
        {order.map((p, i) => {
          const { cx, cy } = place(i);
          const spare = open && !inLock.includes(p.id);
          const sub = spare ? 'Not needed' : p.invited ? 'Invited' : null;
          const holding = inLock.includes(p.id);
          return (
            <div
              key={p.id}
              data-person={p.id}
              data-invited={p.invited ? 'true' : undefined}
              className={`absolute flex -translate-x-1/2 flex-col items-center gap-1`}
              style={{ left: cx, top: cy - size / 2, width: colW - 4 }}
            >
              <div
                className={`flex items-center justify-center rounded-full font-semibold ring-1 transition-[colors,opacity] duration-300 ${spare ? 'opacity-40 ' : ''}${
                  p.invited ? 'bg-surface-2 text-ink-3 ring-line-strong' : holding ? 'bg-accent-soft text-accent-text ring-accent' : 'bg-surface text-ink ring-line-strong'
                }`}
                style={{ width: size, height: size, fontSize: size * 0.4, ...(p.invited ? { outline: '1.5px dashed var(--line-strong)', outlineOffset: 2 } : null) }}
                aria-hidden="true"
              >
                {initialOf(p.name)}
              </div>
              <span className="w-full truncate text-center text-[12px] font-medium text-ink">{p.name}</span>
              {sub && <span className="-mt-1 text-[12px] text-ink-2">{sub}</span>}
            </div>
          );
        })}

        {/* The pieces: on the person, or in a slot. Someone who has not accepted holds none until the picture shows how it will be. */}
        {order.map((p, i) => {
          const at = inLock.indexOf(p.id);
          const { cx, cy } = place(i);
          const hand = { x: cx + size * 0.5 - PIECE / 2, y: cy - size * 0.55 - PIECE / 2 };
          const inSlot = at >= 0 ? { x: slotX(at) - PIECE / 2, y: slotY - PIECE / 2 } : hand;
          const hidden = p.invited && at < 0;
          const spare = open && at < 0;
          const rest = spare ? 0.35 : 1;
          if (reduced) {
            // Nothing flies: the piece fades out of the hand and into the slot.
            return (
              <React.Fragment key={p.id}>
                <motion.div className="absolute left-0 top-0" style={hand} initial={false} animate={{ opacity: at >= 0 || hidden ? 0 : rest }} transition={fade}>
                  <KeyPiece size={PIECE} />
                </motion.div>
                <motion.div className="absolute left-0 top-0" style={inSlot} initial={false} animate={{ opacity: at >= 0 ? 1 : 0 }} transition={fade}>
                  <KeyPiece size={PIECE} />
                </motion.div>
              </React.Fragment>
            );
          }
          return (
            <motion.div
              key={p.id}
              className="absolute left-0 top-0"
              initial={false}
              animate={{ ...inSlot, opacity: hidden ? 0 : rest }}
              transition={{ ...move, delay: at > 0 && scene.name !== 'one' ? at * 0.2 : 0 }}
            >
              <KeyPiece size={PIECE} />
            </motion.div>
          );
        })}
      </div>
    </Scene>
  );
};

export const QuorumScene: React.FC<{ people: QuorumPerson[]; needed: number }> = ({ people, needed }) => (
  // A new number or a new set of people starts the picture over.
  <Inner key={`${needed}|${people.map((p) => `${p.id}:${p.invited ? 1 : 0}`).join(',')}`} people={people} needed={needed} />
);
