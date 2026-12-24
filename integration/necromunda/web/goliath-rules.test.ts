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
