import { expect, it } from 'vitest';
import { goliathFighters } from './goliath-fighters';
import { goliathPhotos } from './goliath-art';
import {
  enhancement,
  forgeWeapons,
  gangs,
  genes,
  jobs,
  muscle,
  personal,
  tactics,
  territories,
  tools
} from './goliath-rules';

it('indexes full fighter galleries separately from roster equipment and legacy fighters', () => {
  const portraits = goliathFighters.map(({ name, house }) => goliathPhotos(name, house)?.[0].file);
  expect(portraits).not.toContain(undefined);
  expect(new Set(portraits).size).toBe(17);
  expect(goliathPhotos('Goliath Forge Boss', 'House Goliath')).toHaveLength(5);
  expect(goliathPhotos('Goliath Bruiser', 'House Goliath')).toHaveLength(3);
  expect(goliathPhotos('Forge Boss', 'House Goliath')).toBeUndefined();
  expect(goliathPhotos('Goliath Forge Boss', 'House Orlock')).toBeUndefined();
  for (const entry of [...tools, ...personal, ...forgeWeapons, ...gangs]) {
    if (entry.image) expect(goliathPhotos(entry.image)?.[0].file).toMatch(/^g26-/);
  }
});

it('preserves the D6 outcomes, signed credit modifiers and exclusive weapon profiles', () => {
  for (const list of [tactics, muscle, territories, jobs]) {
    expect(new Set(list.map((entry) => entry.name)).size).toBe(6);
    expect(list).toHaveLength(6);
  }
  expect(territories.map((entry) => entry.income)).toEqual([20, 15, 15, 15, 20, 20]);
  expect(genes.map((entry) => entry.cost)).toEqual([15, 5, -10, 30, 10, -10, -10, 15, 15, 10, 10]);
  expect(genes.find((entry) => entry.name === 'Scar Tissue')?.text).toContain('minimum of 1');
  expect(muscle[1].name).toBe('Ground Pound');
  expect(tactics[5].name).toBe('Ironhide');
  expect(jobs[2].name).toBe('Wreck the Place!');
  expect(enhancement).toHaveLength(5);
  expect(personal).toHaveLength(3);
  expect(tools).toHaveLength(5);
  expect(tools[0].profile).toBe('5″ / 10″ · S 6 · AP −2 · L 2');
  expect(tools.every((entry) => entry.cost === undefined)).toBe(true);
});

import { recruitmentGear, updateGoliathGear } from './goliath-equipment';

it('offers N26 equipment at recruitment prices for the selected gang and fighter', () => {
  const gear = (type: string, list?: 'Furnace Brutes' | 'Unborn') =>
    Object.fromEntries(
      recruitmentGear('Goliath ' + type, list, []).map((item) => [item.name, item.cost])
    );
  expect(gear('Forge Patcher')).toMatchObject({
    'Chem slugger': 45,
    'Servo-medicae': 30,
    'Ignition cannon': 110
  });
  expect(gear('Forge Breaker', 'Furnace Brutes')).toMatchObject({
    'Crucible hooks': 60,
    'Forge axe': 45,
    'Forge hammer': 45
  });
  expect(gear('Forge Breaker', 'Furnace Brutes')).not.toHaveProperty('Hand flamer');
  expect(gear('Unborn Doc', 'Unborn')).toMatchObject({ 'Medi skull': 45, 'Chem slugger': 45 });
  expect(gear('Forge Patcher', 'Unborn')).not.toHaveProperty('Medi skull');
  expect(gear('Malformed', 'Unborn')).not.toHaveProperty('Stub gun');
  expect(gear('Malformed', 'Unborn')).toHaveProperty('Cleaver', 25);
  expect(recruitmentGear('Sumpkroc', undefined, [])).toEqual([]);
  const fists = { name: 'Open fists', cost: 0 },
    spurs = { name: 'Mutated fists and bone spurs', cost: 45 };
  expect(updateGoliathGear("Goliath 'Zerker", [fists, spurs])).toEqual([spurs]);
  expect(updateGoliathGear("Goliath 'Zerker", [])).toEqual([fists]);
});
