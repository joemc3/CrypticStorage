/**
 * The made-up people and things in the pictures. Every picture that uses them carries an "Example" tag.
 * The things are of three kinds on purpose: the product is for whatever a person cannot afford to lose,
 * not for one use.
 */
export interface Cast {
  name: string;
  initial: string;
}

export const OWNER: Cast = { name: 'You', initial: 'Y' };
export const RECIPIENT: Cast = { name: 'Sam', initial: 'S' };
export const KEYHOLDERS: readonly Cast[] = [
  { name: 'Ana', initial: 'A' },
  { name: 'Ben', initial: 'B' },
  { name: 'Cy', initial: 'C' },
];
export const THINGS = ['Wallet seed', 'Recovery codes', 'Passport scan'] as const;
export const PERIOD_DAYS = 90;
export const NEEDED = 2;
