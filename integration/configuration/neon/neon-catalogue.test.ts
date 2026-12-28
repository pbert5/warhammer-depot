import { expect, it } from 'vitest';
import { hasBackdrop, neonArt, neonPool } from './neon-catalogue';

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
