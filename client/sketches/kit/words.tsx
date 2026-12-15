import React, { createContext, useContext } from 'react';

/**
 * The product's words in the sketches. The owner settled them on 2026-12-15: "keyholder", and "handoff"
 * stays. Kept as one set behind `useWords()` so the sketches read their words from one place.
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

export const WORDS: Words = {
  witness: 'keyholder',
  witnesses: 'keyholders',
  Witness: 'Keyholder',
  Witnesses: 'Keyholders',
  handoff: 'handoff',
  Handoff: 'Handoff',
  piece: 'piece',
};

const Ctx = createContext<Words>(WORDS);

export const WordsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => <Ctx.Provider value={WORDS}>{children}</Ctx.Provider>;

export const useWords = () => useContext(Ctx);
