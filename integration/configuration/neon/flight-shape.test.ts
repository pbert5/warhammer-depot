import { expect, it } from 'vitest';
import { flightCircle, orientCenter } from './flight-shape';

it('anchors to the same body independently of rainbow length and direction', () => {
  const short = flightCircle('cat', 'aqua--gif', 52, 21, 104, 42);
  const long = flightCircle('cat', 'aqua--gifl', 406, 21, 812, 42);
  expect(short.radius).toBe(long.radius);
  expect(flightCircle('cat', 'nyan-cat--x7', 97, 19, 97, 19).radius).toBe(0);
  expect(52 - short.x).toBe(406 - long.x);
  expect(orientCenter(short, 0, true).x).toBe(-24);
  expect(orientCenter(short, Math.PI / 2, false).y).toBeCloseTo(24);
});

it('uses the cat below the balloon and above the optional trail, excluding letterboxing', () => {
  const blue = flightCircle('balloon', 'blue-nyan-balloon--gif', 26, 51, 104, 300);
  const superCat = flightCircle('balloon', 'super-nyan-balloon--gif', 26, 75, 104, 300);
  expect(blue).toEqual({ x: 12, y: 46, radius: 40 });
  expect(superCat).toEqual({ x: 12, y: -2, radius: 40 });
  const rotated = orientCenter(superCat, Math.PI / 2, true);
  expect(rotated.x).toBeCloseTo(2);
  expect(rotated.y).toBeCloseTo(-12);
});
