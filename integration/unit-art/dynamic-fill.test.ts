import { expect, it } from 'vitest';
import { packedHeights } from './dynamic-fill';

const pack = (columns: number, heights: number[], limit = 150) =>
  packedHeights(heights.map(height => ({ height, full: false })), columns, 6, limit);

it('aligns the short cards around an outlier, then repeats in the newly opened columns', () => {
  expect(pack(3, [100, 400, 120, 80, 95, 90, 100])).toEqual([120, 400, 120, 95, 95, 100, 100]);
});

it('uses each group’s shortest card, with a strict cutoff and no chaining', () => {
  expect(pack(5, [150, 120, 100, 149, 180])).toEqual([180, 149, 149, 149, 180]);
  expect(pack(2, [100, 150])).toEqual([100, 150]);
  expect(pack(2, [100, 150], 155)).toEqual([150, 150]);
  expect(pack(2, [100, 101], 100)).toEqual([100, 101]);
});

it('starts fresh after a full-width heading and handles partial final rows', () => {
  expect(packedHeights([100, 260, 75, 125, 140].map((height, i) => ({ height, full: i === 2 })),
    3, 6, 150)).toEqual([100, 260, 75, 140, 140]);
  expect(pack(1, [120, 140])).toEqual([120, 140]);
});
