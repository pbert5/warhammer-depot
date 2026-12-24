import { describe, expect, it } from 'vitest';
import { profilesForChoice } from './relations';

const names = (faction: string, choice: string) =>
  profilesForChoice(faction, choice).map((profile) => profile.name);

describe('Epic reference relations', () => {
  it('links a priced choice to its same-faction profile', () => {
    expect(names('Imperium', 'Leman Russ Battle Tank')).toEqual(['Leman Russ battle tank']);
    expect(names('Orks', 'Stompa')).toEqual(['Stompa']);
  });

  it('handles quantities, unit labels and catalogue annotations', () => {
    expect(names('Chaos', '2 Chaos Space Marine Units')).toContain('Chaos Space Marines');
    expect(names('Tyranids', '3x Tyranid Warrior Units (3 units)')).toEqual(['Tyranid Warriors']);
    expect(names('Eldar', 'Dark Reapers (Aspect Warriors with Heavy Weapons)')).toEqual([
      'Aspect Warriors'
    ]);
  });

  it('keeps faction boundaries and unrelated mount choices safe', () => {
    expect(names('Chaos', 'Leman Russ Battle Tank')).toEqual([]);
    expect(names('Imperium', 'Mount in a Rhino')).toEqual([]);
    expect(names('Orks', 'Chaos Space Marine Unit')).toEqual([]);
  });

  it('returns multiple profiles where a choice names multiple units', () => {
    expect(names('Imperium', '2 Space Marine Units')).toEqual(['Space Marines']);
  });
});
