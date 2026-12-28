import { afterEach, expect, it, vi } from 'vitest';
import { catWidth, flightPath, release, stepFlight } from './flight-motion';

const stage = { width: 900, height: 650, halfWidth: 55, halfHeight: 25 };
const center = { x: 450, y: 325 };

afterEach(() => vi.restoreAllMocks());

it('samples widths around the mean, honors zero spread and keeps extreme rolls usable', () => {
  expect(catWidth(145, 0)).toBe(145);
  vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0)
    .mockReturnValueOnce(0.5).mockReturnValueOnce(0.5);
  expect(catWidth(100, 20)).toBe(124);
  expect(catWidth(100, 20)).toBe(76);
  vi.spyOn(Math, 'random').mockReturnValue(0.999999);
  expect(catWidth(240, 100)).toBe(320);
});

it.each(['banner', 'prop', 'roamer'] as const)('lets a %s escape even after a stationary drop', (kind) => {
  const path = flightPath(stage, kind, center);
  release(path, { x: 0, y: 0 });
  for (let frame = 0; frame < 300; frame++) {
    if (stepFlight(path, stage, 1 / 60)) return;
  }
  throw new Error('Flight did not reach an edge');
});

it('keeps a fling moving in the release direction and curves down under gravity', () => {
  const path = flightPath(stage, 'roamer', center);
  release(path, { x: 440, y: -240 });
  for (let frame = 0; frame < 10; frame++) stepFlight(path, stage, 0.02);
  expect(path.x).toBeGreaterThan(520);
  expect(path.y).toBeLessThan(310);
  for (let frame = 0; frame < 16; frame++) stepFlight(path, stage, 0.02);
  expect(path.y).toBeGreaterThan(center.y);
  expect(path.vx).toBeLessThan(440);
});

it('steers away from a nearby cursor or button, leaving a close catch possible', () => {
  const path = { ...flightPath(stage, 'roamer', center), vertical: false };
  const plain = { ...path };
  const near = { x: 470, y: 260 };
  const control = { ...path };
  const caught = { ...path };
  stepFlight(plain, stage, 0.04);
  stepFlight(path, stage, 0.04, near);
  stepFlight(control, stage, 0.04, undefined, near);
  stepFlight(caught, stage, 0.04, center);
  expect(path.y).toBeGreaterThan(plain.y);
  expect(control.y).toBeGreaterThan(plain.y);
  expect(caught.y).toBe(plain.y);
});
