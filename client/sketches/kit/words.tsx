import React, { createContext, useContext, useState } from 'react';

/**
 * The product's words today, and plainer names proposed beside them. The proposal lives only
 * in the sketches; the product keeps its present words until the owner decides.
 */
export interface Words {
  witness: string;
  witnesses: string;
  Witness: string;
  Witnesses: string;
  handoff: string;
  Handoff: string;
  piece: string;
}

export const TODAY: Words = {
  witness: 'witness',
  witnesses: 'witnesses',
  Witness: 'Witness',
  Witnesses: 'Witnesses',
  handoff: 'handoff',
  Handoff: 'Handoff',
  piece: 'piece',
};

export const PLAINER: Words = {
  witness: 'keyholder',
  witnesses: 'keyholders',
  Witness: 'Keyholder',
  Witnesses: 'Keyholders',
  handoff: 'pass-on',
  Handoff: 'Pass-on',
  piece: 'piece',
};

type Mode = 'today' | 'plainer';
const Ctx = createContext<{ w: Words; mode: Mode; setMode: (m: Mode) => void }>({ w: TODAY, mode: 'today', setMode: () => {} });

const initial = (): Mode => (new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('words') === 'plainer' ? 'plainer' : 'today');

export const WordsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<Mode>(initial);
  return <Ctx.Provider value={{ w: mode === 'plainer' ? PLAINER : TODAY, mode, setMode }}>{children}</Ctx.Provider>;
};

export const useWords = () => useContext(Ctx).w;

/** Switch between today's words and the plainer names proposed for them. */
export const WordsSwitch: React.FC = () => {
  const { mode, setMode } = useContext(Ctx);
  const opt = (m: Mode, label: string) => (
    <button
      type="button"
      aria-pressed={mode === m}
      onClick={() => setMode(m)}
      className={`h-8 rounded-md px-3 text-[13px] font-medium ${mode === m ? 'bg-surface text-ink shadow-sm' : 'text-ink-3 hover:text-ink'}`}
    >
      {label}
    </button>
  );
  return (
    <div role="group" aria-label="Words" className="inline-flex items-center gap-1 rounded-lg bg-sunk p-1">
      {opt('today', 'Witness (today)')}
      {opt('plainer', 'Keyholder (proposed)')}
    </div>
  );
};
