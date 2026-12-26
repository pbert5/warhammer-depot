import { describe, expect, it } from 'vitest';
import {
  addModels,
  moveModels,
  normalizeInventoryLots,
  removeModels,
  validateInventoryLot
} from './inventory';
import type { InventoryLot } from '../types/depot';

const datasheet = { id: 'boyz', slug: 'boyz', name: 'Boyz', factionSlug: 'orks' };
const base = (quantity: number): Omit<InventoryLot, 'id'> => ({
  datasheet,
  quantity,
  state: 'built',
  role: 'Boy',
  loadout: 'Standard',
  equipment: []
});

describe('inventory model lots', () => {
  it('merges identical lots while retaining separate loadouts and states', () => {
    const one = addModels([], base(3));
    const two = addModels(one, base(4));
    const three = addModels(two, { ...base(2), loadout: 'Rokkit Launcha' });
    expect(three).toHaveLength(2);
    expect(three.map((lot) => lot.quantity)).toEqual([7, 2]);
  });

  it('moves a subset and removes a subset without changing the physical total', () => {
    const start = addModels([], base(10));
    const moved = moveModels(start, start[0].id, 3, {
      state: 'battle-ready',
      role: 'Boy',
      loadout: 'Big Shoota',
      equipment: []
    });
    expect(moved.reduce((sum, lot) => sum + lot.quantity, 0)).toBe(10);
    const removed = removeModels(moved, moved[0].id, 2);
    expect(removed.reduce((sum, lot) => sum + lot.quantity, 0)).toBe(8);
  });

  it('rejects zero, fractional and negative quantities', () => {
    for (const quantity of [0, -1, 1.5, Number.NaN]) {
      expect(() => validateInventoryLot(base(quantity))).toThrow();
    }
  });

  it('rejects malformed imported inventory instead of silently dropping it', () => {
    expect(() => normalizeInventoryLots({ quantity: 23 })).toThrow();
    expect(() =>
      normalizeInventoryLots([
        { ...base(2), id: 'same' },
        { ...base(1), id: 'same' }
      ])
    ).toThrow();
  });
});

it('keeps visual details separate when splitting, moving and importing models', () => {
  const start = addModels([], base(2));
  const moved = moveModels(start, start[0].id, 1, { ...base(1), details: 'Grot backpack' });
  expect(moved.map((lot) => lot.quantity)).toEqual([1, 1]);
  expect(normalizeInventoryLots(JSON.parse(JSON.stringify(moved)))[1].details).toBe(
    'Grot backpack'
  );
  expect(() => normalizeInventoryLots([{ ...moved[0], details: 3 }])).toThrow();
});

it('moves only the selected models to a shared role on another datasheet', () => {
  const start = addModels([], { ...base(3), role: 'Boss Nob' });
  const nobz = { ...datasheet, id: 'nobz', slug: 'nobz', name: 'Nobz' };
  const moved = moveModels(start, start[0].id, 1, {
    datasheet: nobz, role: 'Nob', state: 'built', loadout: 'Standard', equipment: []
  });
  expect(moved).toMatchObject([
    { datasheet, role: 'Boss Nob', quantity: 2 },
    { datasheet: nobz, role: 'Nob', quantity: 1 }
  ]);
});
