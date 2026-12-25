import { expect, it } from 'vitest';
import { profiles, roleGroup, searchProfiles } from './fighter-index';
import catalogue from './catalogue.json';
import { guideFor } from './gang-guide-data';
import { goliathFighters } from './goliath-fighters';

it('resolves each search result to one sheet in the right house and edition', () => {
  expect(profiles).toHaveLength(177);
  for (const f of profiles) {
    const source = guideFor(f.house)?.fighters ?? goliathFighters;
    expect(
      source.filter((p) => p.name === f.name),
      f.name
    ).toHaveLength(1);
    expect(catalogue.fighters.some((c) => c.name === f.name && c.house === f.house)).toBe(false);
    expect(f.lists.length).toBeGreaterThan(0);
    expect(searchProfiles(f.house, f.name)).toContain(f);
  }
});
it('finds variants by list, role, skill and starting gear', () => {
  expect(searchProfiles('House Escher', 'Wyld Hunts')).toHaveLength(10);
  expect(searchProfiles('House Orlock', 'Wyld Hunts')).toEqual([]);
  expect(searchProfiles('House Escher', 'Finesse').map((f) => f.name)).toContain(
    'Escher Gang Queen'
  );
  expect(searchProfiles('', 'Dustback Helamite').map((f) => f.name)).toContain(
    'Ash Waste Nomad Stormcaller'
  );
  expect(roleGroup('Fanatic, Leader')).toBe(roleGroup('Leader, Pious'));
  expect(roleGroup('Beast, Pet')).not.toBe(roleGroup('Beast, Brute'));
});
