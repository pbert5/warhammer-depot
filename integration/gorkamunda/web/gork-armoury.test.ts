import { describe, expect, it } from 'vitest';
import { profileParts } from './gork-armoury';

describe('Gorkamunda equipment profile controls', () => {
  it('keeps printed range and combat values as separate explanation targets', () => {
    expect(profileParts('SR4 LR8 S2 AP– L1')).toEqual(['SR4', 'LR8', 'S2', 'AP–', 'L1']);
  });

  it('does not split multi-word traits into fake stat values', () => {
    expect(profileParts('S4 AP−1 L1. Single Shot, Web')).toEqual([
      'S4',
      'AP−1',
      'L1',
      'Single Shot',
      'Web'
    ]);
  });
});
