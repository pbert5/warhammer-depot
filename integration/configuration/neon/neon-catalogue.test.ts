import { expect, it } from 'vitest';
import { hasBackdrop, neonArt, neonDefaults, neonFlightBudget, neonPool, neonPreferences } from './neon-catalogue';

it('keeps frame grids out of the catalogue and legacy flight pools', () => {
  expect(neonArt.some((art) => /sheet/i.test(art.name))).toBe(false);
  expect(neonPool({ neonCatPool: '["apple--x1","angel--gif","angel--x1"]' }, 'neonCatPool'))
    .toEqual(['angel--gif']);
  const ids = ['blossom-nyan-balloon--x1', 'blossom-nyan-balloon--x5', 'blossom-nyan-balloon--still'];
  expect(neonPool({ neonBalloonPool: JSON.stringify(ids) }, 'neonBalloonPool')).toEqual([ids[2]]);
});

it('distinguishes transparent art from scenes without hiding the backdrop library', () => {
  const balloons = neonArt.filter((art) => art.character === 'Cherry Blossom Nyan Balloon');
  expect(balloons.filter((art) => !hasBackdrop(art)).map(({ id }) => id).sort()).toEqual([
    'blossom-nyan-balloon--gif', 'blossom-nyan-balloon--still'
  ]);
  expect(balloons.filter(hasBackdrop)).toHaveLength(3);
  const cats = neonArt.filter((art) => art.group === 'cat' && art.character === 'Angelic Nyan Cat' && !hasBackdrop(art));
  expect(cats.map((art) => art.id).sort()).toEqual([
    'angel--dot', 'angel--gif', 'angel--gifl', 'angel--short', 'angel--trail'
  ]);
  expect(neonArt.filter((art) => ['background', 'sky'].includes(art.group)).some(hasBackdrop)).toBe(false);
});

it('reserves only launchable cats and gives spare capacity to overlapping flights', () => {
  const values = { ...neonDefaults, neonLaunchBatch: '3', neonPropLimit: '0' };
  expect(neonFlightBudget(values)).toEqual({ roamers: 2, props: 0, scheduled: 1 });
  expect(neonFlightBudget({ ...values, neonLaunchChance: '0' }).roamers).toBe(3);
  expect(neonFlightBudget({ ...values, neonLaunchInterval: '0' }).roamers).toBe(3);
  expect(neonFlightBudget({ ...values, neonRoamerCount: '1' }).scheduled).toBe(2);
  expect(neonFlightBudget({ ...values, neonCatPool: '["lime--gif","aqua--gif"]' }).scheduled).toBe(2);
});

it('loads fractional damping without rounding or triggering legacy endless throws', () => {
  const values = neonPreferences({ neonYeetDamping: '0.001' });
  expect(values.neonYeetDamping).toBe('0.001');
  expect(values.neonBorders).toBe('none');
  expect(neonPreferences({ neonYeetDamping: '0.0001' }).neonYeetDamping).toBe('100');
});

it('preserves legacy endless throws until a separate border choice is saved', () => {
  expect(neonPreferences({}).neonBorders).toBe('none');
  expect(neonPreferences({ neonYeetDamping: '0' }).neonBorders).toBe('hard');
  expect(neonPreferences({ neonYeetDamping: '0', neonBorders: 'none' }).neonBorders).toBe('none');
});
