import { expect, it } from 'vitest';
import { collide, sweepGrab, type Body } from './flight-collisions';
import { flightPath, release, stepFlight } from './flight-motion';

const stage = { width: 1500, height: 850, halfWidth: 60, halfHeight: 25 };

function cat(x: number, vx: number, radius = 25): Body {
  const path = flightPath(stage, 'roamer', { x, y: 300 });
  return { stage, path: { ...path, vx, vy: 0 }, radius, held: false, rate: 1, offsetX: 0, arm: { x: 0, y: 0 } };
}

it('exchanges momentum on a direct hit and keeps tangential motion', () => {
  const a = cat(500, 350);
  const b = cat(545, -50);
  a.path.vy = 45;
  b.path.vy = -100;
  collide(a, b);
  expect(a.path.vx).toBeCloseTo(-26);
  expect(b.path.vx).toBeCloseTo(326);
  expect(a.path.vy).toBe(45);
  expect(b.path.vy).toBe(-100);
  expect(b.path.x - a.path.x).toBeCloseTo(50);
  expect(a.path.dizzy).toBeGreaterThan(0);
  expect(b.path.dizzy).toBeGreaterThan(0);
  // A small residual overlap must not kick the pair twice.
  b.path.x -= 1;
  collide(a, b);
  expect(a.path.vx).toBeCloseTo(-26);
  expect(b.path.vx).toBeCloseTo(326);
});

it('deflects a glancing throw and sends the lighter cat farther', () => {
  const big = cat(500, 0, 48);
  const small = cat(550, 0, 24);
  release(big.path, { x: 800, y: 0 });
  small.path.y += 35;
  collide(big, small);
  expect(big.path.vy).toBeLessThan(0);
  expect(small.path.vy).toBeCloseTo(-4 * big.path.vy);
  expect(small.path.vx).toBeGreaterThan(big.path.vx);
  expect(4 * big.path.vx + small.path.vx).toBeCloseTo(3200);
});

it('bounces off a stationary grab without displacing or stunning the held cat', () => {
  const held = cat(500, 700);
  const free = cat(545, -850);
  held.held = true;
  const before = { ...held.path };
  collide(free, held);
  expect(held.path).toEqual(before);
  expect(free.path.x).toBe(550);
  expect(free.path.vx).toBeCloseTo(748);
  expect(free.path.dizzy).toBeGreaterThan(0);
});

it('sweeps a one-event swipe, respects speed, and allows a second strike while dizzy', () => {
  const bat = cat(300, 0);
  bat.held = true;
  const hit = (seconds: number) => {
    bat.path.x = 300;
    const puck = cat(375, 0);
    sweepGrab(bat, [bat, puck], { x: 440, y: 300 }, seconds);
    expect(bat.path.x).toBe(440);
    expect(puck.path.x).toBeGreaterThanOrEqual(490);
    return puck;
  };
  const fast = hit(0.016);
  expect(fast.path.vx).toBeGreaterThan(1000);
  bat.path.x = 560;
  sweepGrab(bat, [bat, fast], { x: 495, y: 300 }, 0.04);
  expect(fast.path.vx).toBeLessThan(-1000);
  bat.path.x = 300;
  const slow = cat(365, 0);
  sweepGrab(bat, [slow], { x: 330, y: 300 }, 0.075);
  expect(slow.path.vx).toBeCloseTo(752);
});

it('contacts along an extended trail without widening the sides', () => {
  const a = cat(500, 150);
  const b = cat(580, -150);
  a.arm.y = b.arm.y = 30;
  collide(a, b);
  expect(a.path.dizzy).toBe(0);
  a.arm = b.arm = { x: 30, y: 0 };
  collide(a, b);
  expect(a.path.dizzy).toBeGreaterThan(0);
  expect(b.path.x - a.path.x).toBe(110);
});

it('uses scrolled positions and the banner sprite rather than the message', () => {
  const banner = cat(550, 140);
  banner.offsetX = -80;
  const other = cat(565, 0);
  collide(banner, other);
  expect(other.path.dizzy).toBe(0);
  other.path.x = 510;
  other.path.y = 400;
  other.path.scroll = -100;
  collide(banner, other);
  expect(other.path.dizzy).toBeGreaterThan(0);
});

it('separates coincident centers, recovers steering and eventually leaves', () => {
  const a = cat(500, 200);
  const b = cat(500, -200);
  collide(a, b);
  expect(a.path.vx).toBeLessThan(0);
  expect(b.path.vx).toBeGreaterThan(0);
  for (const { path } of [a, b]) {
    for (let i = 0; i < 90; i++) stepFlight(path, stage, 1 / 60);
    expect(path.dizzy).toBe(0);
    expect(Math.abs(path.vx)).toBeGreaterThan(25);
    expect(Array.from({ length: 1500 }).some(() => stepFlight(path, stage, 1 / 60))).toBe(true);
  }
});

it('lets a new arrival reach the screen before another cat can knock it back out', () => {
  const arrival = cat(-15, 150);
  const blocker = cat(25, -150);
  collide(arrival, blocker);
  expect(arrival.path.vx).toBe(150);
  arrival.path.x = 2;
  collide(arrival, blocker);
  expect(arrival.path.vx).toBeLessThan(0);
});

it('leaves two simultaneous grabs and arrivals outside the stage alone', () => {
  const a = cat(500, 0);
  const b = cat(520, -100);
  a.held = b.held = true;
  collide(a, b);
  b.held = false;
  b.path.entered = false;
  collide(a, b);
  expect(b.path.x).toBe(520);
  expect(b.path.dizzy).toBe(0);
});
