import catalogue from './catalogue.json';
import { equipmentFor } from './equipment-profile';
import { expect, it } from 'vitest';

const goliath26 = catalogue.equipment.find(
  (entry) => entry.edition === '2026' && entry.houses.includes('House Goliath') && entry.name.startsWith('Bolt pistol')
);
const goliath23 = catalogue.equipment.find(
  (entry) => entry.edition === '2023' && entry.houses.includes('House Goliath') && entry.name.startsWith('Bolt pistol')
);
const trading23 = catalogue.equipment.find(
  (entry) => entry.edition === '2023' && entry.name === 'Bolt pistol'
);

it('resolves an exact qualified catalogue name without changing the saved identity', () => {
  expect(goliath26).toBeDefined();
  expect(equipmentFor(goliath26!.name, '2026', 'House Goliath')).toBe(goliath26);
});

it('resolves an unqualified N26 Goliath recruit weapon to the house list', () => {
  expect(goliath26).toBeDefined();
  const resolved = equipmentFor('Bolt pistol', '2026', 'House Goliath');
  expect(resolved).toBe(goliath26);
  expect(resolved?.profiles[0]).toMatchObject({
    name: 'Standard',
    short: '6"',
    long: '12"',
    strength: '4',
    ap: '-1'
  });
});

it('keeps an unqualified 2023 Trading Post name exact, including with an owner', () => {
  expect(trading23).toBeDefined();
  expect(equipmentFor('Bolt pistol')).toBe(trading23);
  expect(equipmentFor('Bolt pistol', undefined, 'House Goliath')).toBe(trading23);
});

it('keeps edition-specific profiles isolated', () => {
  expect(goliath23).toBeDefined();
  expect(trading23).toBeDefined();
  expect(equipmentFor('Bolt pistol', '2023', 'House Goliath')).toBe(trading23);
  expect(equipmentFor('Bolt pistol', '2026', 'House Goliath')).toBe(goliath26);
});

it('resolves a qualified general N26 name without an owner', () => {
  const general26 = catalogue.equipment.find(
    (entry) => entry.edition === '2026' && entry.name === 'Bolt pistol [N26]'
  );
  expect(general26).toBeDefined();
  expect(equipmentFor('Bolt pistol [N26]', '2026', 'Unknown owner')).toBe(general26);
});

it('does not guess when a base name is custom', () => {
  expect(equipmentFor('Ashs mystery pistol', '2026', 'House Goliath')).toBeUndefined();
});

it('lets an exact qualified name carry its own edition and owner context', () => {
  expect(goliath26).toBeDefined();
  expect(equipmentFor(goliath26!.name, '2023', 'House Orlock')).toBe(goliath26);
});
