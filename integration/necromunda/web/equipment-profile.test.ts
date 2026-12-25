import catalogue from './catalogue.json';
import { equipmentFor, gearGroup, profilesFor } from './equipment-profile';
import { guides } from './gang-guide-data';
import { listStock } from './guide-armoury';
import { expect, it } from 'vitest';

const goliath26 = catalogue.equipment.find(
  (entry) =>
    entry.edition === '2026' &&
    entry.houses.includes('House Goliath') &&
    entry.name.startsWith('Bolt pistol')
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

it('does not guess when a base name is custom or only exists in another edition', () => {
  expect(equipmentFor('Mystery pistol', '2026', 'House Goliath')).toBeUndefined();
  expect(equipmentFor('Arc rifle', '2026', 'House Goliath')).toBeUndefined();
});

it('resolves journal and recruitment names without substituting extra ammunition', () => {
  const loadout = (name: string) => profilesFor(equipmentFor(name, '2026', 'House Goliath')!);
  expect(loadout('“Krumper” rivet cannon')[0].strength).toBeTruthy();
  expect(loadout('Servo-arm')[0]).toMatchObject({ strength: '+3', lethality: '2' });
  expect(loadout('Ignition cannon')[0]).toMatchObject({
    short: '5″',
    long: '10″',
    strength: '6',
    ap: '−2'
  });
  expect(loadout('Grenade launcher with frag and krak grenades').map((p) => p.name)).toEqual([
    'frag grenades',
    'krak grenades'
  ]);
  expect(loadout('Grenade launcher · smoke grenades').map((p) => p.name)).toEqual([
    'smoke grenades'
  ]);
  expect(loadout('Shotgun with solid and scatter ammo')).toHaveLength(2);
  expect(profilesFor(equipmentFor('Combat shotgun [N26]')!).map((p) => p.name)).toEqual([
    'salvo ammo',
    'shredder ammo'
  ]);
});

it('lets an exact qualified name carry its own edition and owner context', () => {
  expect(goliath26).toBeDefined();
  expect(equipmentFor(goliath26!.name, '2023', 'House Orlock')).toBe(goliath26);
});

it('keeps annotated recruitment weapons with the correct house and printed attack', () => {
  const staff = 'Stormcaller staff* (Stormcaller only)';
  const offer = equipmentFor(staff, '2026', 'Ash Waste Nomads');
  expect(offer?.itemClass).toBe('Weapons');
  expect(offer?.restriction).toContain('Stormcaller only');
  expect(profilesFor(offer!)).toMatchObject([{ short: 'E', strength: 'S+1', lethality: '1' }]);
  expect(equipmentFor(staff, '2026', 'House Orlock')).toBeUndefined();
  expect(equipmentFor(staff, '2023', 'Ash Waste Nomads')).toBeUndefined();
});

it('keeps every N26 gang-list weapon under Weapons even without a catalogue profile', () => {
  const mistakes = [];
  for (const guide of guides) {
    for (const list of guide.lists) {
      for (const item of listStock(guide, list.name)) {
        const group = gearGroup(item.name, '2026', guide.house);
        const expected = item.kind === 'Wargear' ? 'Wargear' : 'Weapons';
        if (group.itemClass !== expected) mistakes.push([guide.house, item.name, item.kind]);
      }
    }
  }
  expect(mistakes).toEqual([]);
});
