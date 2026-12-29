import { expect, it, vi } from 'vitest';
import { flightCircle, flightMass, orientCenter } from './flight-shape';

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

it('weighs visible pixels once per asset and scales mass with displayed area', () => {
  const image = new Image();
  image.src = '/test-pixel-coverage.gif';
  Object.defineProperties(image, { naturalWidth: { value: 3 }, naturalHeight: { value: 1 } });
  const drawImage = vi.fn();
  const data = new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 0, 15, 15, 15, 128]);
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue({ drawImage, getImageData: () => ({ data }) } as unknown as CanvasRenderingContext2D);
  try {
    const mass = flightMass(image, 6, 6, 1);
    expect(mass).toBeCloseTo((1 + 128 / 255) * 4);
    expect(flightMass(image, 6 * Math.SQRT1_2, 6, 1)).toBeCloseTo(mass / 2);
    expect(drawImage).toHaveBeenCalledTimes(1);
  } finally {
    canvas.mockRestore();
  }
});

it('falls back to contact area for models and unloaded artwork', () => {
  expect(flightMass(null, 20, 20, 4)).toBeCloseTo(Math.PI * 16);
  expect(flightMass(new Image(), 20, 20, 2)).toBeCloseTo(Math.PI * 4);
});
