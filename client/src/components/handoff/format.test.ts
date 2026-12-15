import { describe, expect, it } from 'vitest';
import { quorumLine } from './format';

describe('quorumLine', () => {
  it('counts only accepted keyholders and says when nobody is pending', () => {
    expect(quorumLine({ threshold: 2, accepted: 3, pending: 0 })).toBe('Any 2 of 3');
  });

  it('names the ones who are only invited', () => {
    expect(quorumLine({ threshold: 2, accepted: 2, pending: 1 })).toBe('Any 2 of 2, 1 more invited');
  });

  it('is not ready with fewer accepted than the threshold', () => {
    expect(quorumLine({ threshold: 3, accepted: 2, pending: 1 })).toBe('Not ready: 2 of 3 accepted');
  });

  it('is not ready with fewer than two accepted, whatever the threshold', () => {
    expect(quorumLine({ threshold: 2, accepted: 1, pending: 1 })).toBe('Not ready: 1 of 2 accepted');
    expect(quorumLine({ threshold: 2, accepted: 0, pending: 0 })).toBe('Not ready: 0 of 2 accepted');
  });
});
