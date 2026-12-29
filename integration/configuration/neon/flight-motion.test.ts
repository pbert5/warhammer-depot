import { afterEach, expect, it, vi } from 'vitest';
import { catWidth, flightPath, release, scrollFlight, stepFlight, trailAngle } from './flight-motion';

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

it.each(['banner', 'prop', 'roamer'] as const)('resumes the normal %s pace after a drop or throw', (kind) => {
  for (const velocity of [{ x: 0, y: 0 }, { x: 340, y: -90 }]) {
    const path = { ...flightPath(stage, kind, center), vertical: false, sign: 1 };
    const pace = path.pace;
    release(path, velocity);
    for (let frame = 0; frame < 96; frame++) stepFlight(path, stage, 1 / 60);
    expect(path.pace).toBe(pace);
    expect(path.vx).toBeGreaterThan(0.75 * pace);
    expect(path.vx).toBeLessThan(1.25 * pace);
    expect(Array.from({ length: 1500 }).some(() => stepFlight(path, stage, 1 / 60))).toBe(true);
  }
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

it.each([-1, 1])('keeps coasting after a scroll in direction %i without returning to the old lane', (sign) => {
  const path = { ...flightPath(stage, 'roamer', center), vertical: false, vy: 0, sway: 0, target: 0.5 };
  scrollFlight(path, 120 * sign);
  expect(path.y).toBe(center.y);
  const frames = (n: number) => {
    for (let i = 0; i < n; i++) stepFlight(path, stage, 1 / 60);
    return sign * (path.y - center.y);
  };
  const early = frames(4);
  const middle = frames(12);
  const late = frames(36);
  expect(early).toBeGreaterThan(10);
  expect(middle).toBeGreaterThan(early + 20);
  expect(late).toBeGreaterThan(middle);
  expect(frames(60)).toBeGreaterThan(late - 4);
});

it('keeps a large scroll from sweeping a centered cat offscreen', () => {
  const path = { ...flightPath(stage, 'prop', center), vertical: false, vy: 80, sway: 0 };
  scrollFlight(path, -920);
  for (let i = 0; i < 60; i++) expect(stepFlight(path, stage, 1 / 60)).toBe(false);
  expect(center.y - path.y).toBeGreaterThan(60);
  expect(center.y - path.y).toBeLessThan(120);
});

it('admits fresh arrivals until their rotated artwork crosses the edge', () => {
  const path = { ...flightPath(stage, 'roamer'), x: -70, vx: 100, y: 300 };
  expect(stepFlight(path, stage, 0)).toBe(false);
  path.x = -48;
  expect(stepFlight(path, stage, 0)).toBe(false);
  path.x = -60;
  expect(stepFlight(path, stage, 0)).toBe(true);
});

it.each([[1, 0], [-1, 0], [-2, 3], [-1, -4], [4, -1], [0, 1], [0, -1]])(
  'points the sprite ahead of its trail for velocity (%i, %i)', (vx, vy) => {
    const direction = Math.atan2(vy, vx);
    const cat = trailAngle(vx, vy, vx < 0, false) + (vx < 0 ? Math.PI : 0);
    const balloon = trailAngle(vx, vy, vx < 0, true) - Math.PI / 2;
    expect(Math.cos(cat - direction)).toBeCloseTo(1);
    expect(Math.cos(balloon - direction)).toBeCloseTo(1);
  }
);

it('bounds repeated scroll impulses and brakes on reversal', () => {
  const path = { ...flightPath(stage, 'roamer', center), vy: 0 };
  for (let i = 0; i < 10; i++) scrollFlight(path, 120);
  expect(path.vy).toBeLessThanOrEqual(420);
  const speed = path.vy;
  scrollFlight(path, -100);
  expect(path.vy).toBeLessThan(speed);
  expect(path.vy).toBeGreaterThan(0);
});
