import { describe, expect, it } from 'vitest';
import { matchesModel, modelName } from './model-identity';
import { compatibleLotsForSheet } from './compatible-models';

const boyz = { id: '1', name: 'Boyz', slug: 'boyz', factionSlug: 'orks' };
const nobz = { ...boyz, id: '2', name: 'Nobz', slug: 'nobz' };
const kit = { loadout: 'Standard', equipment: [{ id: 'a', name: 'Slugga' }] };
const lot = {
  ...kit,
  id: 'lot',
  role: 'Nob',
  datasheet: boyz,
  quantity: 1,
  state: 'built' as const
};

describe('physical models', () => {
  it('shares Nob identity without collapsing distinct specialists or unknown models', () => {
    expect(modelName(boyz, 'Boss Nob')).toBe(modelName(nobz, 'Nob'));
    for (const role of ['Bannernob', 'Bigboss', 'Warboss', 'Meganob', '']) {
      expect(modelName(boyz, role)).not.toBe('Nob');
    }
  });

  it('matches weapon nicknames and distinguishes catalogue clues from recorded details', () => {
    expect(matchesModel(boyz, 'Boy', 'Rokkit Launcha', [], 'Rocket Boy')).toBe(true);
    expect(matchesModel(boyz, 'Boy', 'Burna', [], 'Burna Boy')).toBe(true);
    expect(matchesModel(boyz, 'Boy', 'Big Shoota', [], 'backpack')).toBe(true);
    expect(matchesModel(boyz, 'Battlewagon', 'Big Shoota', [], 'backpack')).toBe(false);
    expect(matchesModel(boyz, 'Boy', 'Big Shoota', [], 'backpack', 'drum')).toBe(false);
    expect(matchesModel(boyz, 'Boy', 'Big Shoota', [], 'backpack', 'Grot backpack')).toBe(true);
  });

  it('uses only unique, complete matches and retains the source ID for draft accounting', () => {
    const target = { loadout: 'Slugga', equipment: [{ id: 'b', name: 'slugga' }] };
    const roles = [{ role: 'Nob', variants: [target] }];
    expect(compatibleLotsForSheet([lot], nobz, roles)).toEqual([
      { ...lot, ...target, datasheet: nobz }
    ]);
    expect(
      compatibleLotsForSheet(
        [{ ...lot, equipment: [...kit.equipment, ...kit.equipment] }],
        nobz,
        roles
      )
    ).toEqual([]);
    expect(
      compatibleLotsForSheet([lot], nobz, [{ role: 'Nob', variants: [target, target] }])
    ).toEqual([]);
    expect(compatibleLotsForSheet([lot], { ...nobz, factionSlug: 'other' }, roles)).toEqual([]);
  });
});
