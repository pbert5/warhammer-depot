import { describe, expect, it } from 'vitest';
import {
  getUnitRows,
  orderedRoles,
  resolveUnitPresentation,
  roleOrderValue,
  type CatalogueUnit
} from './Units';

const boyz: CatalogueUnit = {
  faction: 'orks',
  unit: 'boyz',
  name: 'Boyz',
  roles: [
    { name: 'Nob', profile: 'nob', modelCount: 1 },
    { name: 'Boy', profile: 'boy', modelCount: 9 }
  ],
  compositionCount: 10
};

const breaka: CatalogueUnit = {
  faction: 'orks',
  unit: 'breaka-boyz',
  name: 'Breaka Boyz',
  roles: [
    { name: 'Nob', profile: 'nob', modelCount: 1 },
    { name: 'Breaka Boy', profile: 'breaka-boy', modelCount: 5 }
  ],
  compositionCount: 6
};

describe('unit configuration sheet', () => {
  it('uses composition counts to classify Boyz as grouped and keeps role order', () => {
    const rows = getUnitRows([boyz]);
    expect(rows[0]).toMatchObject({ key: 'orks/boyz', layout: 'grouped', roles: ['Nob', 'Boy'] });
    expect(rows[0].modelCount).toBe(10);
  });

  it('keeps curated Boyz coverage while leaving an unknown role unresolved', () => {
    const result = resolveUnitPresentation(
      { ...boyz, roles: [...boyz.roles, { name: 'Unlabelled' }] },
      {}
    );
    expect(result.unresolvedRoles).toEqual(['Unlabelled']);
    expect(result.images.map(([role]) => role)).toEqual(['Nob', 'Boy']);
  });

  it('normalizes role ordering to known pipe-delimited IDs', () => {
    expect(roleOrderValue(orderedRoles(' Boy | Missing | Nob | Boy ', ['Boy', 'Nob']))).toBe(
      'Boy|Nob'
    );
  });

  it('keeps Breaka Boyz role-specific assets and does not infer extra models', () => {
    const rows = getUnitRows([breaka], {
      'image:orks/breaka-boyz/Nob': 'orks/breaka-boyz/nob',
      'image:orks/breaka-boyz/Breaka Boy': 'orks/breaka-boyz/breaka-boy-smash-hammer'
    });
    expect(rows[0].roles).toEqual(['Nob', 'Breaka Boy']);
    expect(rows[0].modelCount).toBe(6);
    expect(rows[0].images).toEqual([
      ['Nob', 'orks/breaka-boyz/nob'],
      ['Breaka Boy', 'orks/breaka-boyz/breaka-boy-smash-hammer']
    ]);
  });

  it('marks an unknown role as unresolved instead of borrowing a portrait', () => {
    const result = resolveUnitPresentation(
      {
        ...boyz,
        roles: [...boyz.roles, { name: 'Unlabelled', profile: 'unknown', modelCount: 0 }]
      },
      {}
    );
    expect(result.unresolvedRoles).toEqual(['Unlabelled']);
    expect(result.images.some(([role]) => role === 'Unlabelled')).toBe(false);
  });

  it('does not treat photo count as model count', () => {
    const rows = getUnitRows([{ ...boyz, compositionCount: 10, photoCount: 2 }]);
    expect(rows[0].modelCount).toBe(10);
  });
});
