import catalogue from './catalogue.json';
import { equipmentFor } from './equipment-profile';

const goliath26 = catalogue.equipment.find(
  (entry) => entry.edition === '2026' && entry.houses.includes('House Goliath') && entry.name.startsWith('Bolt pistol')
);
const goliath23 = catalogue.equipment.find(
  (entry) => entry.edition === '2023' && entry.houses.includes('House Goliath') && entry.name.startsWith('Bolt pistol')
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

it('keeps edition-specific profiles isolated', () => {
  expect(goliath23).toBeDefined();
  expect(equipmentFor('Bolt pistol', '2023', 'House Goliath')).toBe(goliath23);
  expect(equipmentFor('Bolt pistol', '2026', 'House Goliath')).not.toBe(goliath23);
});

it('does not guess when an unqualified name is ambiguous or custom', () => {
  expect(equipmentFor('Bolt pistol')).toBeUndefined();
  expect(equipmentFor('Ashs mystery pistol', '2026', 'House Goliath')).toBeUndefined();
});

it('does not cross an explicitly requested edition for a qualified name', () => {
  expect(goliath26).toBeDefined();
  expect(equipmentFor(goliath26!.name, '2023', 'House Goliath')).toBeUndefined();
});
