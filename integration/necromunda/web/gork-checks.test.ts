import { describe, expect, it } from 'vitest';
import { gorkChecks } from './gork-checks';
import type { Fighter, Gang } from './gang-model';

const fighter = (type: string, role = ''): Fighter => ({
  id: type.replace(/\s/g, '-'),
  name: type,
  type,
  role,
  cost: 10,
  xp: 0,
  status: 'Active',
  stats: Array(12).fill(3),
  equipment: [],
  skills: [],
  notes: ''
});
const gang = (house: string, types: string[]): Gang => ({
  gameSystem: 'necromunda',
  version: 1,
  id: 'gork',
  revision: 0,
  name: 'test',
  house,
  budget: 1000,
  credits: 1000,
  reputation: 0,
  campaign: '',
  variant: '',
  notes: '',
  fighters: types.map((type) => fighter(type)),
  stash: [],
  vehicles: []
});

describe('gorkChecks', () => {
  it('does not affect ordinary Necromunda gangs', () =>
    expect(gorkChecks(gang('House Orlock', ['Leader']))).toEqual([]));
  it('enforces the Ork Bossnob, Nob-equivalent and Grot limits', () => {
    const warnings = gorkChecks(
      gang('Ork Mobs', ['Bossnob', 'Nob', 'Nob', 'Nob', 'Slave Grot', 'Slave Grot', 'Boy'])
    );
    expect(warnings.some((warning) => warning.includes('up to two Nob-equivalent'))).toBe(true);
    expect(warnings.some((warning) => warning.includes('Runtherd'))).toBe(true);
  });
  it('enforces the GRC support cap and Banna Wava limit', () => {
    const warnings = gorkChecks(
      gang('Gretchin Revolutionary Committee', [
        'Head Honcho',
        'Stabby Git',
        'Sneaky Git',
        'Banna Wava',
        'Banna Wava'
      ])
    );
    expect(warnings.some((warning) => warning.includes('one additional Banna Wava'))).toBe(true);
    expect(warnings.some((warning) => warning.includes('support them'))).toBe(true);
  });
  it('allows an unfinished roster to save while giving explicit equipment guidance', () => {
    const ork = fighter('Boy');
    ork.equipment = [{ name: 'Grot Whip', cost: 10 }];
    const result = gorkChecks({ ...gang('Ork Mobs', []), fighters: [ork] });
    expect(result.some((warning) => warning.includes('restricted to a Runtherd'))).toBe(true);
  });
  it('uses preset role/type rather than editable fighter names', () => {
    const boss = fighter('Dakkaboss', 'Leader · Bossnob');
    boss.name = 'Renamed Boss';
    const pet = fighter('Pet Squig', 'Beast · Pet');
    pet.name = 'Renamed Squig';
    const result = gorkChecks({ ...gang('Ork Mobs', []), fighters: [boss, pet] });
    expect(result.filter((warning) => warning.includes('exactly one Bossnob'))).toHaveLength(0);
    expect(result.some((warning) => warning.includes('Ork models'))).toBe(false);
  });
  it('reminds players about the two automatic promotions at 13 Skars', () => {
    const yoof = fighter('Yoof');
    yoof.xp = 13;
    const recruit = fighter('Recruit');
    recruit.xp = 13;
    expect(
      gorkChecks({ ...gang('Ork Mobs', []), fighters: [yoof] }).some((w) =>
        w.includes('promoted to a Boy')
      )
    ).toBe(true);
    expect(
      gorkChecks({ ...gang('Gretchin Revolutionary Committee', []), fighters: [recruit] }).some(
        (w) => w.includes('promoted to an Aktivist')
      )
    ).toBe(true);
  });
});
