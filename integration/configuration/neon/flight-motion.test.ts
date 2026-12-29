import { afterEach, expect, it, vi } from 'vitest';
import { catWidth, flightPath, release, roamerReturns, scrollFlight, soupResponse, splitAtWall, stepFlight, trailAngle } from './flight-motion';

const stage = { width: 900, height: 650, halfWidth: 55, halfHeight: 25 };
const center = { x: 450, y: 325 };

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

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
  const path = { ...flightPath(stage, 'prop', center), vertical: false, vy: 80, sway: 0, target: 0.5 };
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

it('bounds repeated scrolling and cancels pending movement on reversal', () => {
  const path = flightPath(stage, 'roamer', center);
  for (let i = 0; i < 10; i++) scrollFlight(path, 120);
  expect(path.scrollRemaining).toBe(100);
  scrollFlight(path, -200);
  expect(path.scrollRemaining).toBe(0);
});

it.each([0, 0.5, 1, 2])('moves the scene at %ix without pitching the cat or changing its flight', (scale) => {
  const plain = { ...flightPath(stage, 'roamer', center), vertical: false, vx: 120, vy: 35 };
  const shifted = { ...plain };
  scrollFlight(shifted, -80, scale);
  for (let frame = 0; frame < 120; frame++) {
    stepFlight(plain, stage, 1 / 60);
    stepFlight(shifted, stage, 1 / 60);
    expect(shifted.vx).toBeCloseTo(plain.vx, 8);
    expect(shifted.vy).toBeCloseTo(plain.vy, 8);
  }
  expect(shifted.y - plain.y).toBeCloseTo(-80 * scale, 1);
});

it('keeps the same camera motion at different flight speeds and throughout a throw', () => {
  const slow = flightPath(stage, 'banner', center);
  const fast = { ...slow };
  release(fast, { x: 400, y: -200 });
  const control = { ...fast };
  scrollFlight(slow, 120);
  scrollFlight(fast, 120);
  stepFlight(slow, stage, 0.01, undefined, undefined, 0.02);
  stepFlight(fast, stage, 0.02);
  stepFlight(control, stage, 0.02);
  expect(fast.scrollRemaining).toBeCloseTo(slow.scrollRemaining);
  expect(fast.vy).toBe(control.vy);
  expect(fast.vx).toBe(control.vx);
});

it('paces simultaneous departures by the configured interval and batch size', () => {
  vi.useFakeTimers();
  const queue = roamerReturns(5, 0, 2);
  const enter = vi.fn();
  for (let i = 0; i < 5; i++) queue(enter);
  vi.advanceTimersByTime(4999);
  expect(enter).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(enter).toHaveBeenCalledTimes(2);
  vi.advanceTimersByTime(5000);
  expect(enter).toHaveBeenCalledTimes(4);
  vi.advanceTimersByTime(5000);
  expect(enter).toHaveBeenCalledTimes(5);
});

it('applies launch jitter to returns and drops disabled and cancelled requests', () => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.75);
  const enter = vi.fn();
  const queue = roamerReturns(8, 50, 1);
  roamerReturns(0, 50, 1)(enter);
  queue(enter)?.();
  queue(enter);
  vi.advanceTimersByTime(9999);
  expect(enter).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(enter).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it('keeps undamped throws on screen and at speed until gently dropped', () => {
  const mobile = { ...stage, width: 360, height: 760, radius: 24, offsetX: 28, offsetY: -4 };
  const path = flightPath(mobile, 'roamer', { x: 180, y: 300 });
  path.damping = 0;
  path.rules = { ...path.rules, borders: 'hard' };
  release(path, { x: 900, y: -640 });
  let bumps = 0;
  let contained = true;
  for (let i = 0; i < 60 * 60; i++) {
    const { vx, vy } = path;
    if (stepFlight(path, mobile, 1 / 60)) throw new Error('Throw left the scene');
    if (path.vx !== vx || path.vy !== vy) bumps++;
    const x = path.x + mobile.offsetX;
    const y = path.y + mobile.offsetY;
    contained &&= x >= 24 && x <= 336 && y >= 24 && y <= 736;
  }
  expect(contained).toBe(true);
  expect(bumps).toBeGreaterThan(180);
  expect(Math.abs(path.vx)).toBe(900);
  expect(Math.abs(path.vy)).toBe(640);
  release(path, { x: 0, y: 0 });
  expect(path.yeet).toBe(0);
  expect(Math.hypot(path.vx, path.vy)).toBe(0);
});

it('lengthens throws with less damping without trapping ordinary arrivals', () => {
  const normal = flightPath(stage, 'roamer', center);
  const light = { ...normal, damping: 0.5 };
  for (const path of [normal, light]) {
    release(path, { x: 400, y: 0 });
    for (let i = 0; i < 30; i++) stepFlight(path, stage, 1 / 60);
  }
  expect(normal.yeet).toBe(0);
  expect(light.yeet).toBeGreaterThan(0);
  expect(light.x).toBeGreaterThan(normal.x);
  const cruise = { ...flightPath(stage, 'banner', center), damping: 0, x: 960 };
  expect(stepFlight(cruise, stage, 0)).toBe(true);
});

it('allows an undamped throw to exit with no borders', () => {
  const path = flightPath(stage, 'roamer', center);
  path.damping = 0;
  release(path, { x: 1200, y: 0 });
  expect(stepFlight(path, stage, 0.5)).toBe(true);
});

it.each(['hard', 'hot'] as const)('opens %s borders when time runs out without despawning in place', (borders) => {
  const path = flightPath(stage, 'roamer', center);
  path.rules = { borders, borderSeconds: 1, hitImmunity: false };
  path.damping = 0;
  release(path, { x: 1000, y: 0 });
  for (let i = 0; i < 100; i++) expect(stepFlight(path, stage, 0.01)).toBe(false);
  expect(path.vx).toBeLessThan(0);
  expect(path.borderAge).toBeNull();
  expect(path.hotFrom).toBeNull();
  expect(stepFlight(path, stage, 0.6)).toBe(true);
});

it('releases a cooled hot potato but keeps hard borders independent of damping', () => {
  for (const borders of ['hot', 'hard'] as const) {
    const path = flightPath(stage, 'roamer', center);
    path.rules = { borders, borderSeconds: 0, hitImmunity: false };
    release(path, { x: 320, y: 0 });
    for (let i = 0; i < 60; i++) stepFlight(path, stage, 1 / 60);
    expect(path.yeet).toBe(0);
    expect(path.borderAge === null).toBe(borders === 'hot');
    expect(path.hotFrom).toBeNull();
    release(path, { x: 0, y: 0 });
    expect(path.borderAge).toBeNull();
  }
});

it('splits only on a hot reflection, preserving the sender, timer and speed', () => {
  const wall = { ...stage, radius: 20, offsetX: 10, offsetY: -4 };
  const path = flightPath(wall, 'roamer', { x: 864, y: 300 });
  path.rules = { borders: 'hot', borderSeconds: 5, hitImmunity: false };
  path.damping = 0;
  release(path, { x: 900, y: 100 });
  path.hotFrom = Symbol();
  path.wallHits = 1;
  const bounce = vi.fn();
  stepFlight(path, wall, 0.01, undefined, undefined, 0.01, bounce);
  expect(bounce).toHaveBeenCalledExactlyOnceWith('x', true);
  const split = splitAtWall(path, wall, 'x')!;
  expect(split.twin).toMatchObject({ borderAge: 0.01, hotFrom: path.hotFrom });
  expect(split.first.vy).toBeLessThan(0);
  expect(split.twin.vy).toBeGreaterThan(0);
  for (const half of [split.first, split.twin]) {
    expect(half.vx).toBeLessThan(0);
    expect(Math.hypot(half.vx, half.vy)).toBeCloseTo(Math.hypot(900, 100));
  }
  expect(split.twin.id).not.toBe(path.id);
  expect(split.twin.contacts).not.toBe(path.contacts);
  expect(split.twin.x).toBeCloseTo(path.x + wall.offsetX);
  expect(split.twin.y).toBeCloseTo(path.y + wall.offsetY);
  expect(split.first.splitSpeed).toBeCloseTo(Math.hypot(900, 100));
  expect(split.twin.splitSpeed).toBe(split.first.splitSpeed);
  expect(splitAtWall(path, { ...wall, radius: 8 }, 'x')).toBeUndefined();
  path.hotFrom = null;
  expect(splitAtWall(path, wall, 'x')).toBeUndefined();
});

it('reports the incoming wall speed and heat before a hot rebound attenuates it', () => {
  const wall = { width: 100, height: 100, halfWidth: 10, halfHeight: 10, radius: 10 };
  const path = flightPath(wall, 'roamer', { x: 80, y: 50 });
  path.rules = { borders: 'hot', borderSeconds: 0, hitImmunity: false };
  release(path, { x: 500, y: 0 });
  path.x = 80;
  path.damping = 0;
  path.heat = 0.25;
  path.hotFrom = Symbol();
  const wallContact = vi.fn();
  stepFlight(path, wall, 0.1, undefined, undefined, 0.1, undefined, wallContact);
  expect(wallContact).toHaveBeenCalledOnce();
  expect(wallContact).toHaveBeenCalledWith({ speed: 500, tangent: 0, heat: 0.25, axis: 'x' });
  expect(path.vx).toBeCloseTo(-125);
});

it('plays one combined corner hit, with no repeat as the cat moves back inside', () => {
  const wall = { ...stage, radius: 25 };
  const path = flightPath(wall, 'roamer', { x: 874, y: 624 });
  path.rules = { borders: 'hard', borderSeconds: 0, hitImmunity: false };
  path.damping = 0;
  release(path, { x: 300, y: 400 });
  const hit = vi.fn();
  for (let step = 0; step < 12; step++) {
    stepFlight(path, wall, 1 / 240, undefined, undefined, 1 / 240, undefined, hit);
  }
  expect(hit).toHaveBeenCalledOnce();
  expect(hit).toHaveBeenCalledWith({ speed: 500, tangent: 0, heat: 0, axis: 'x' });
});

it.each([-1, 1])('fans both halves inward at a grazing horizontal wall (%s)', (sign) => {
  const path = flightPath(stage, 'roamer', center);
  path.rules = { borders: 'hot', hitImmunity: false, borderSeconds: 0 };
  release(path, { x: 1000, y: sign });
  const { first, twin } = splitAtWall(path, { ...stage, radius: 25 }, 'y')!;
  expect(first.vy * sign).toBeGreaterThan(0);
  expect(twin.vy * sign).toBeGreaterThan(0);
  expect(first.vx).toBeLessThan(twin.vx);
});

it.each([0, 0.00001, 1])('releases a weak split rebound before it can spawn stalled halves at damping %s', (damping) => {
  const wall = { ...stage, radius: 25 };
  const path = flightPath(wall, 'roamer', { x: 874, y: 300 });
  path.rules = { borders: 'hot', borderSeconds: 0, hitImmunity: false };
  path.damping = damping;
  release(path, { x: 300, y: 0 });
  path.heat = 1 / 10;
  path.wallHits = 1;
  const split = vi.fn();
  stepFlight(path, wall, 0.01, undefined, undefined, 0.01, split);
  expect(split).not.toHaveBeenCalled();
  expect(path.heat).toBe(0);
  expect(path.borderAge).toBeNull();
  expect(path.yeet).toBe(0);
  for (let i = 0; i < 30; i++) stepFlight(path, wall, 1 / 60);
  expect(Math.hypot(path.vx, path.vy)).toBeGreaterThan(path.pace * 0.7);
});

it.each([0, 0.00001])('restores cruise after a split fragment loses momentum without a flag at damping %s', (damping) => {
  const path = flightPath(stage, 'roamer', center);
  path.damping = damping;
  release(path, { x: 900, y: 0 });
  Object.assign(path, { airborne: 0, dizzy: 1, vx: 3, vy: 0, vertical: false, sign: 1 });
  for (let i = 0; i < 30; i++) stepFlight(path, stage, 1 / 60);
  expect(path.yeet).toBe(0);
  expect(path.vx).toBeGreaterThan(path.pace * 0.7);
});

it('counts two real wall hits per split and restarts both halves at zero', () => {
  const wall = { ...stage, radius: 25 };
  const path = flightPath(wall, 'roamer', { x: 874, y: 300 });
  path.rules = { borders: 'hot', borderSeconds: 0, hitImmunity: false };
  path.damping = 0;
  release(path, { x: 500, y: 0 });
  const bounce = vi.fn();
  stepFlight(path, wall, 0.01, undefined, undefined, 0.01, bounce);
  expect(bounce).toHaveBeenCalledExactlyOnceWith('x', false);
  expect(path.wallHits).toBe(1);
  path.x = 26;
  stepFlight(path, wall, 0.01, undefined, undefined, 0.01, bounce);
  expect(bounce).toHaveBeenLastCalledWith('x', true);
  const { twin } = splitAtWall(path, wall, 'x')!;
  for (const half of [path, twin]) {
    expect(half.wallHits).toBe(0);
    expect(half.heat).toBe(1);
    half.x = 874;
    stepFlight(half, wall, 0.01, undefined, undefined, 0.01, bounce);
    expect(bounce).toHaveBeenLastCalledWith('x', false);
  }
});

it('drops heat at exactly the throw cutoff, but ignores a mid-impact reversal', () => {
  const path = flightPath(stage, 'roamer', center);
  path.rules = { borders: 'hot', hitImmunity: false, borderSeconds: 0 };
  path.damping = 0;
  release(path, { x: 900, y: 0 });
  path.impact = {
    from: { x: 900, y: 0 }, to: { x: -100, y: 0 },
    duration: 0.1, elapsed: 0, angle: 0, squash: 0.2, dizzy: 1
  };
  stepFlight(path, stage, 0.08);
  expect(Math.abs(path.vx)).toBeLessThan(100);
  expect(path.hotFrom).toBe(path.id);
  stepFlight(path, stage, 0.02);
  expect(path.vx).toBe(-100);
  expect(path.hotFrom).toBeNull();
  expect(path.yeet).toBe(0);
});

it.each([[0, 1], [50, 0.5], [100, 1 / 3]])('softens both slow and capped flicks at %i percent Soup', (soup, response) => {
  const path = flightPath(stage, 'roamer', center);
  path.response = soupResponse(soup);
  release(path, { x: 1800, y: 2400 });
  expect(path.vx).toBeCloseTo(900 * response);
  expect(path.vy).toBeCloseTo(1200 * response);
  release(path, { x: 240, y: 0 });
  expect(path.vx).toBeCloseTo(240 * response);
  expect(Boolean(path.yeet)).toBe(240 * response > 100);
});

it('uses Soup for gradual acceleration and coasting without stretching border time', () => {
  const start = { ...flightPath(stage, 'roamer', center), vertical: false, sign: 1 };
  const plain = { ...start };
  const soup = { ...start, response: soupResponse(100) };
  for (const path of [plain, soup]) {
    release(path, { x: 0, y: 0 });
    stepFlight(path, stage, 0.1);
  }
  expect(soup.vx).toBeLessThan(plain.vx);
  for (const path of [plain, soup]) {
    path.rules = { borders: 'hot', borderSeconds: 1, hitImmunity: false };
    release(path, { x: 450 / path.response, y: 0 });
    stepFlight(path, stage, 0.1);
    expect(path.borderAge).toBeCloseTo(0.1);
    expect(path.heat).toBe(1);
  }
  expect(soup.vx).toBeGreaterThan(plain.vx);
  expect(soup.yeet).toBeGreaterThan(plain.yeet);
  soup.damping = 0;
  soup.vx = 1200;
  stepFlight(soup, stage, 0.01);
  expect(Math.hypot(soup.vx, soup.vy)).toBeCloseTo(600);
});

it.each(['roamer', 'banner', 'prop'] as const)('slows natural %s movement from launch, including sideways drift', (kind) => {
  vi.spyOn(Math, 'random').mockReturnValue(0.75);
  const plain = flightPath(stage, kind, center);
  const soup = flightPath(stage, kind, center, false, 0.5, soupResponse(100));
  expect(soup.vx).toBeCloseTo(plain.vx / 3);
  // Equal simulated progress should give the same route at one third speed.
  for (let frame = 0; frame < 60; frame++) {
    stepFlight(plain, stage, 1 / 180);
    stepFlight(soup, stage, 1 / 60);
  }
  expect(soup.x).toBeCloseTo(plain.x);
  expect(soup.y).toBeCloseTo(plain.y);
  expect(soup.vx).toBeCloseTo(plain.vx / 3);
  expect(soup.vy).toBeCloseTo(plain.vy / 3);
});

it('keeps partial heat past the throw clock and through rebounds until below the speed cutoff', () => {
  const wall = { ...stage, radius: 25 };
  const path = flightPath(wall, 'roamer', center);
  path.rules = { borders: 'hot', borderSeconds: 0, hitImmunity: false };
  release(path, { x: 900, y: 0 });
  Object.assign(path, { heat: 0.5, airborne: 0, yeet: 0.01 });
  stepFlight(path, wall, 0.02);
  expect(path.hotFrom).toBe(path.id);
  expect(path.vx).toBeLessThan(900);
  path.damping = 0;
  path.vx = 400;
  for (const speed of [-200, 100, -50]) {
    path.x = path.vx > 0 ? 874.9 : 25.1;
    stepFlight(path, wall, 0.01);
    expect(path.vx).toBeCloseTo(speed);
    expect(path.heat).toBe(Math.abs(speed) >= 100 ? 0.5 : 0);
  }
  expect(path.yeet).toBe(0);
  expect(path.hotFrom).toBeNull();
  expect(path.borderAge).toBeNull();
});

it('still honors the explicit release time on a fast partial carrier', () => {
  const path = flightPath(stage, 'roamer', center);
  path.rules = { borders: 'hot', borderSeconds: 1, hitImmunity: false };
  release(path, { x: 500, y: 0 });
  Object.assign(path, { heat: 0.5, airborne: 0, borderAge: 0.99 });
  stepFlight(path, stage, 0.02);
  expect(path.hotFrom).toBeNull();
  expect(path.heat).toBe(0);
});
