import { describe, expect, it } from 'vitest';
import type { Datasheet, Roster, Wargear } from '../types/depot.js';
import { toStoredRoster } from './saved.js';
import { rebindSelectedWargear } from './rebind.js';
import { getWargearQuantity, normalizeSelectedWargear } from './wargear.js';

const weapon = (overrides: Partial<Wargear> = {}): Wargear => ({
  id: 'ds-1:big-shoota',
  datasheetId: 'ds-1',
  line: '1',
  name: 'Big Shoota',
  type: 'Ranged',
  profiles: [],
  ...overrides
});

const roster = (selectedWargear: Wargear[]): Roster => {
  const datasheet = {
    id: 'ds-1',
    slug: 'ork-boyz',
    name: 'Boyz',
    factionId: 'orks',
    factionSlug: 'orks',
    sourceId: 'core',
    legend: '',
    isSupport: false,
    loadout: '',
    transport: '',
    virtual: false,
    leaderHead: '',
    leaderFooter: '',
    damagedW: '',
    damagedDescription: '',
    link: '',
    abilities: [],
    keywords: [],
    models: [],
    options: [],
    wargear: [weapon()],
    unitComposition: [],
    modelCosts: [{ datasheetId: 'ds-1', line: '1', description: '10 models', cost: '85' }],
    stratagemIds: [],
    leaders: [],
    isForgeWorld: false,
    isLegends: false
  } as Datasheet;
  return {
    id: 'r1',
    name: 'Test',
    factionId: 'orks',
    detachments: [],
    points: { current: 85, max: 2000 },
    units: [{ id: 'u1', datasheet, modelCost: datasheet.modelCosts[0], selectedWargear }],
    enhancements: []
  };
};

describe('counted wargear persistence', () => {
  it('stores bearer assignments and leaves legacy entries slim', () => {
    const stored = toStoredRoster(
      roster([
        weapon({ bearers: ['Nob 1', 'Boy 1'] }),
        weapon({ id: 'ds-1:choppa', name: 'Choppa' })
      ])
    );
    expect(stored.units[0].selectedWargear).toEqual([
      { id: 'ds-1:big-shoota', name: 'Big Shoota', bearers: ['Nob 1', 'Boy 1'] },
      { id: 'ds-1:choppa', name: 'Choppa' }
    ]);
  });

  it('keeps repeated copies in one normalized weapon record', () => {
    const selected = [weapon({ bearers: ['Nob 1'] }), weapon({ bearers: ['Boy 1'] })];
    expect(normalizeSelectedWargear(selected, [weapon()])).toEqual([
      expect.objectContaining({ bearers: ['Nob 1', 'Boy 1'] })
    ]);
    expect(rebindSelectedWargear(selected, [weapon()]).wargear.map((item) => item.bearers)).toEqual(
      [['Nob 1', 'Boy 1']]
    );
  });

  it('uses bearer count for read-only quantity summaries', () => {
    expect(getWargearQuantity(weapon({ bearers: ['Nob 1', 'Boy 1'] }))).toBe(2);
  });
});
