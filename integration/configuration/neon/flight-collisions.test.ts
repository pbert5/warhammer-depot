import { expect, it, vi } from 'vitest';
import { assistFlight, assistFlights, collide, hasActiveThrow, sweepGrab, type Body } from './flight-collisions';
import { flightPath, release, scrollFlight, splitAtWall, stepFlight } from './flight-motion';

const stage = { width: 1500, height: 850, halfWidth: 60, halfHeight: 25 };

function cat(x: number, vx: number, radius = 25): Body {
  const path = flightPath(stage, 'roamer', { x, y: 300 });
  return { stage, path: { ...path, vx, vy: 0 }, radius, mass: Math.PI * radius * radius, held: false, rate: 1, offsetX: 0, offsetY: 0 };
}

function finishImpact(...bodies: Body[]) {
  for (const { path } of bodies) stepFlight(path, stage, path.impact!.duration);
}

it('exchanges momentum on a direct hit and keeps tangential motion', () => {
  const a = cat(500, 350);
  const b = cat(545, -50);
  a.path.vy = 45;
  b.path.vy = -100;
  collide(a, b);
  expect(b.path.x - a.path.x).toBeCloseTo(50);
  finishImpact(a, b);
  expect(a.path.vx).toBeCloseTo(-26);
  expect(b.path.vx).toBeCloseTo(326);
  expect(a.path.vy).toBe(45);
  expect(b.path.vy).toBe(-100);
  expect(a.path.dizzy).toBeGreaterThan(0);
  expect(b.path.dizzy).toBeGreaterThan(0);
  // A small residual overlap must not kick the pair twice.
  b.path.x = a.path.x + 49;
  collide(a, b);
  expect(a.path.vx).toBeCloseTo(-26);
  expect(b.path.vx).toBeCloseTo(326);
});

it('reports one accepted contact with heat, mass, force and stereo position', () => {
  const a = cat(500, 350);
  const b = cat(535, -50, 15);
  const actionA = {};
  const actionB = {};
  a.assetId = 'big-cat';
  b.assetId = 'small-cat';
  a.action = actionA;
  b.action = actionB;
  a.path.heat = 0.6;
  a.path.rules = b.path.rules = { borders: 'hot', borderSeconds: 0, hitImmunity: false };
  a.path.hotFrom = Symbol();
  const contact = vi.fn();
  const secondContact = vi.fn();
  a.onContact = contact;
  b.onContact = secondContact;
  collide(a, b);
  expect(contact).toHaveBeenCalledOnce();
  expect(contact.mock.calls[0][0]).toMatchObject({
    a: { assetId: 'big-cat', action: actionA, mass: a.mass, radius: a.radius, heat: 0.6, normalSpeed: 350 },
    b: { assetId: 'small-cat', action: actionB, mass: b.mass, radius: b.radius, heat: 0, normalSpeed: 50 },
    closing: 400,
    pan: expect.any(Number)
  });
  expect(contact.mock.calls[0][0].impulse).toBeCloseTo(400 * (2 - 0.12), 3);
  expect(contact.mock.calls[0][0].pan).toBeGreaterThan(-1);
  expect(contact.mock.calls[0][0].pan).toBeLessThan(1);
  expect(secondContact).not.toHaveBeenCalled();
  expect(b.path.heat).toBeGreaterThan(0);
  collide(a, b);
  expect(contact).toHaveBeenCalledOnce();
});

it('reports a swept held-cat hit exactly once at the solved impulse', () => {
  const held = cat(300, 0);
  held.held = true;
  const puck = cat(375, 0);
  const contact = vi.fn();
  held.onContact = contact;
  sweepGrab(held, [held, puck], { x: 440, y: 300 }, 0.016);
  expect(contact).toHaveBeenCalledOnce();
  expect(contact.mock.calls[0][0].impulse).toBeGreaterThan(0);
});

it('deflects a glancing throw and sends the lighter cat farther', () => {
  const big = cat(500, 0, 48);
  const small = cat(550, 0, 24);
  release(big.path, { x: 800, y: 0 });
  small.path.y += 35;
  collide(big, small);
  finishImpact(big, small);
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
  finishImpact(free);
  expect(free.path.vx).toBeCloseTo(748);
  expect(free.path.dizzy).toBeGreaterThan(0);
});

it('sweeps a fast swipe and prevents pileups during the brief post-hit immunity', () => {
  const bat = cat(300, 0);
  bat.held = true;
  const puck = cat(375, 0);
  sweepGrab(bat, [bat, puck], { x: 440, y: 300 }, 0.016);
  expect(bat.path.x).toBe(440);
  finishImpact(puck);
  expect(puck.path.vx).toBeGreaterThan(1000);
  const before = { ...puck.path };
  bat.path.x = puck.path.x + 35;
  collide(puck, bat);
  expect(puck.path).toEqual(before);
  for (let i = 0; i < 32; i++) stepFlight(puck.path, stage, 1 / 60);
  bat.path.x = puck.path.x + 35;
  collide(puck, bat);
  finishImpact(puck);
  expect(puck.path.vx).toBeLessThan(0);
});

it('compresses before reversing momentum and leaves a larger cat clear-headed on a small bump', () => {
  const large = cat(500, 0, 45);
  const small = cat(556, -160, 15);
  collide(large, small);
  const duration = small.path.impact!.duration;
  const x = small.path.x;
  stepFlight(small.path, stage, duration * 0.25);
  expect(small.path.x).toBeLessThan(x);
  expect(small.path.vx).toBeLessThan(0);
  stepFlight(small.path, stage, duration * 0.75);
  expect(small.path.vx).toBeGreaterThan(0);
  expect(small.path.dizzy).toBeGreaterThan(0);
  finishImpact(large);
  expect(large.path.dizzy).toBe(0);
  const fast = cat(556, -1000, 15);
  const target = cat(500, 0, 45);
  collide(target, fast);
  finishImpact(target);
  expect(target.path.dizzy).toBeGreaterThan(0);
});

it('nudges cruising cats apart but lets a throw travel straight into its target', () => {
  const a = cat(500, 90);
  const b = cat(600, -90);
  collide(a, b, 1 / 60);
  expect(a.path.vy).toBeLessThan(0);
  expect(a.path.vy).toBeGreaterThan(-3);
  expect(b.path.vy).toBeCloseTo(-a.path.vy);
  release(a.path, { x: 420, y: 0 });
  collide(a, b, 1 / 60);
  expect(a.path.vy).toBe(0);
});

it('hits the hanging cat, skipping the balloon overhead, the string and the banner caption', () => {
  const banner = cat(550, 140);
  banner.offsetX = -80;
  const other = cat(565, 0);
  other.offsetY = 60;
  collide(banner, other);
  expect(other.path.impact).toBeNull();
  other.path.x = 510;
  collide(banner, other);
  expect(other.path.impact).toBeNull();
  other.path.y -= 60;
  collide(banner, other);
  expect(other.path.impact).not.toBeNull();
});

it('transfers real scroll momentum to a held blocker', () => {
  const held = cat(350, 0);
  held.held = true;
  const falling = cat(350, 0);
  Object.assign(falling.path, { y: 200, vertical: false, pace: 0, sway: 0, target: 200 / stage.height });
  scrollFlight(falling.path, 180);
  for (let i = 0; i < 32 && !falling.path.impact; i++) {
    stepFlight(falling.path, stage, 1 / 120);
    collide(held, falling);
  }
  finishImpact(falling);
  expect(falling.path.vy).toBeLessThan(0);
  expect(held.path.y).toBe(300);
});

it('separates coincident centers, recovers steering and eventually leaves', () => {
  const a = cat(500, 200);
  const b = cat(500, -200);
  collide(a, b);
  finishImpact(a, b);
  expect(a.path.vx).toBeLessThan(0);
  expect(b.path.vx).toBeGreaterThan(0);
  for (const { path } of [a, b]) {
    for (let i = 0; i < 90; i++) stepFlight(path, stage, 1 / 60);
    expect(path.dizzy).toBe(0);
    expect(Math.abs(path.vx)).toBeGreaterThan(25);
    expect(Array.from({ length: 1500 }).some(() => stepFlight(path, stage, 1 / 60))).toBe(true);
  }
});

it('allows contact as soon as a spawning body overlaps the screen', () => {
  const arrival = cat(-26, 150);
  const blocker = cat(25, -150);
  collide(arrival, blocker);
  expect(arrival.path.vx).toBe(150);
  arrival.path.x = -15;
  collide(arrival, blocker);
  finishImpact(arrival);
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

it('eases apart a deep overlap after immunity instead of snapping across the screen', () => {
  const a = cat(500, -10, 70);
  const b = cat(501, 10, 70);
  for (let i = 0; i < 4; i++) collide(a, b, 1 / 240);
  expect(b.path.x - a.path.x).toBeGreaterThan(1);
  expect(b.path.x - a.path.x).toBeLessThan(10);
  expect(a.path.impact).toBeNull();
});

it('lets a fast throw rebound into a second cat before the first cooldown expires', () => {
  const thrown = cat(500, 0);
  const wall = cat(549, 0);
  wall.held = true;
  release(thrown.path, { x: 1200, y: 0 });
  collide(thrown, wall);
  finishImpact(thrown);
  const next = cat(360, 0);
  for (let i = 0; i < 48 && !next.path.impact; i++) {
    stepFlight(thrown.path, stage, 1 / 240);
    collide(thrown, next, 1 / 240);
  }
  expect(next.path.impact?.to.x).toBeLessThan(-500);
});

it('can pass a hit on during compression without striking the first cat twice', () => {
  const first = cat(500, 0);
  const middle = cat(549, 0);
  const last = cat(598, 0);
  release(first.path, { x: 1000, y: 0 });
  collide(first, middle);
  const firstHit = first.path.impact;
  collide(middle, last);
  expect(last.path.impact?.to.x).toBeGreaterThan(800);
  collide(first, middle);
  expect(first.path.impact).toBe(firstHit);
});

it.each([60, 240])('leads a crossing cat early and eases off before impact at %i Hz', hz => {
  const shot = cat(250, 0);
  const target = cat(1050, 0);
  // The target crosses the original line, but by arrival it would miss by 70px.
  target.path.y -= 90;
  target.path.vy = 80;
  target.rate = 2;
  shot.path.damping = 0;
  release(shot.path, { x: 800, y: 0 });
  const dt = 1 / hz;
  let largestTurn = 0;
  let lastTurn = 0;
  for (let i = 0; i < hz && !shot.path.impact; i++) {
    stepFlight(shot.path, stage, dt);
    target.path.y += target.path.vy * target.rate * dt;
    const before = Math.atan2(shot.path.vy, shot.path.vx);
    assistFlight(shot, [shot, target], dt);
    const after = Math.atan2(shot.path.vy, shot.path.vx);
    if (i === 0) expect(after).toBeGreaterThan(0);
    lastTurn = Math.abs(after - before);
    largestTurn = Math.max(largestTurn, lastTurn);
    collide(shot, target, dt);
  }
  expect(target.path.impact).not.toBeNull();
  expect(largestTurn * hz).toBeLessThan(Math.PI / 10);
  expect(lastTurn).toBe(0);
  expect(Math.hypot(shot.path.vx, shot.path.vy)).toBeCloseTo(800);
});

it('leads a target that will bounce back from the top of the stage', () => {
  const shot = cat(250, 0);
  const target = cat(1050, 0);
  const flights = new Set([shot, target]);
  shot.path.damping = target.path.damping = 0;
  target.stage = { ...stage, radius: target.radius };
  target.path.rules = { borders: 'hard', borderSeconds: 0, hitImmunity: false };
  target.path.y = 125;
  release(shot.path, { x: 800, y: 0 });
  release(target.path, { x: 0, y: -450 });
  const dt = 1 / 240;
  for (let i = 0; i < 240 && !shot.path.impact; i++) {
    stepFlight(shot.path, stage, dt);
    stepFlight(target.path, target.stage, dt, undefined, undefined, dt, () => {
      assistFlight(target, flights, 0, true);
    });
    if (i % 4 === 0) assistFlights(flights, 4 * dt);
    if (i === 0) expect(shot.path.vy).toBeGreaterThan(0);
    collide(shot, target, dt);
  }
  expect(target.path.vy).toBeGreaterThan(0);
  expect(shot.path.impact).not.toBeNull();
});

it('allows for gravity from the start of a damped throw', () => {
  const shot = cat(250, 0);
  const target = cat(570, 0);
  target.path.y += 4;
  release(shot.path, { x: 1150, y: 0 });
  assistFlight(shot, [shot, target], 1 / 60);
  expect(shot.path.vy).toBeLessThan(0);
  expect(shot.path.vy - shot.path.assistY).toBeCloseTo(0);
  expect(shot.path.airborne).toBe(0.46);
});

it('bends a long rebound off a held cat into a second contact', () => {
  const thrown = cat(1000, 0);
  const wall = cat(1049, 0);
  wall.held = true;
  thrown.path.damping = 0;
  release(thrown.path, { x: 1400, y: 0 });
  collide(thrown, wall);
  finishImpact(thrown);
  const next = cat(200, 0);
  next.path.y -= 65;
  for (let i = 0; i < 160 && !next.path.impact; i++) {
    stepFlight(thrown.path, stage, 1 / 240);
    assistFlight(thrown, [wall, next], 1 / 240);
    if (i === 0) expect(thrown.path.vy).toBeLessThan(0);
    collide(thrown, next, 1 / 240);
  }
  expect(next.path.impact?.to.y).toBeLessThan(-150);
});

it.each([
  { banks: 1, x: 350, vx: -800, vy: 0, targetX: 850, targetY: 380 },
  { banks: 2, x: 1100, vx: 800, vy: -500, targetX: 735, targetY: 532 }
])('sets up a $banks-wall bank before the first bounce', ({ banks, x, vx, vy, targetX, targetY }) => {
  const shot = cat(x, 0);
  shot.stage = { ...stage, radius: shot.radius };
  shot.path.damping = 0;
  shot.path.rules = { borders: 'hard', borderSeconds: 0, hitImmunity: false };
  release(shot.path, { x: vx, y: vy });
  const target = cat(targetX, 0);
  target.path.y = targetY;
  let bounces = 0;
  const dt = 1 / 240;
  for (let i = 0; i < 480 && !shot.path.impact; i++) {
    stepFlight(shot.path, shot.stage, dt, undefined, undefined, dt, () => {
      bounces++;
      const before = Math.atan2(shot.path.vy, shot.path.vx);
      assistFlight(shot, [shot, target], 0, true);
      expect(Math.abs(Math.atan2(shot.path.vy, shot.path.vx) - before)).toBeLessThan(Math.PI / 120);
    });
    assistFlight(shot, [shot, target], dt);
    if (i === 0) {
      expect(shot.path.assistY).not.toBe(0);
      expect(shot.path.vx - shot.path.assistX).toBeCloseTo(vx);
      expect(shot.path.vy - shot.path.assistY).toBeCloseTo(vy);
    }
    collide(shot, target, dt);
  }
  expect(bounces).toBe(banks);
  expect(shot.path.impact).not.toBeNull();
  expect(Math.hypot(shot.path.vx, shot.path.vy)).toBeCloseTo(Math.hypot(vx, vy));
});

it('skips banks when borders are open or will expire before the wall', () => {
  const shot = cat(350, 0);
  const target = cat(850, 0);
  target.path.y += 80;
  shot.path.damping = 0;
  for (const borders of ['none', 'hard'] as const) {
    shot.path.rules = { borders, borderSeconds: 1, hitImmunity: false };
    release(shot.path, { x: -800, y: 0 });
    if (borders === 'hard') shot.path.borderAge = 0.8;
    assistFlight(shot, [shot, target], 1 / 60);
    expect(shot.path.vy).toBe(0);
  }
});

it('leaves clean hits, late misses, slow throws and blocked passes alone', () => {
  const shot = cat(250, 0);
  const target = cat(1050, 0);
  shot.path.damping = 0;
  release(shot.path, { x: 800, y: 0 });
  function straight() {
    assistFlight(shot, [shot, target], 1 / 60);
    expect(shot.path.vy).toBe(0);
  }
  straight();
  target.path.y += 65;
  target.path.x = 370;
  straight();
  target.path.x = 1050;
  shot.held = true;
  straight();
  shot.held = false;
  shot.path.hotFrom = target.path.id;
  straight();
  release(shot.path, { x: 200, y: 0 });
  target.path.x = 450;
  straight();
});

it('keeps slow bumps from chaining once the shot loses speed', () => {
  const slow = cat(500, 0);
  const other = cat(549, 0);
  slow.path.immunity = 0.2;
  slow.path.vx = 100;
  collide(slow, other);
  expect(other.path.impact).toBeNull();
  release(slow.path, { x: 800, y: 0 });
  collide(slow, other);
  expect(other.path.impact).not.toBeNull();
});

it('passes undamped momentum through a chain and reflects it off a held cat', () => {
  const first = cat(500, 0);
  const next = cat(549, 0);
  first.path.damping = next.path.damping = 0;
  release(first.path, { x: 1100, y: 0 });
  collide(next, first);
  finishImpact(first, next);
  expect(first.path.yeet).toBe(0);
  expect(next.path.vx).toBeCloseTo(1100);
  const held = cat(next.path.x + 49, 0);
  held.held = true;
  collide(next, held);
  const halfImpact = next.path.impact!.duration / 2;
  stepFlight(next.path, stage, halfImpact);
  expect(next.path.vx).toBeCloseTo(0);
  expect(next.path.yeet).toBeGreaterThan(0);
  stepFlight(next.path, stage, halfImpact);
  expect(next.path.vx).toBeCloseTo(-1100);
  for (let i = 0; i < 240; i++) stepFlight(next.path, stage, 1 / 60);
  expect(next.path.dizzy).toBe(0);
  expect(Math.abs(next.path.vx)).toBeCloseTo(1100);
});

it('passes the flag once, rejects a return to the sender and carries the original timer forward', () => {
  const a = cat(500, 0);
  const b = cat(549, 0);
  const c = cat(598, 0);
  for (const { path } of [a, b, c]) {
    path.rules = { borders: 'hot', hitImmunity: false, borderSeconds: 10 };
    path.damping = 0;
  }
  release(a.path, { x: 900, y: 0 });
  a.path.borderAge = 3;
  a.path.wallHits = 1;
  collide(b, a);
  expect(b.path.wallHits).toBe(0);
  expect(a.path.borderAge).toBeNull();
  expect(b.path.hotFrom).toBe(a.path.id);
  expect(b.path.borderAge).toBe(3);
  finishImpact(a, b);
  // Separate, then bring the same two bodies together on a fresh approach.
  a.path.x = b.path.x - 120;
  collide(a, b, 1 / 240);
  a.path.x = b.path.x - 49;
  a.path.vx = 900;
  b.path.vx = -900;
  collide(a, b);
  expect(b.path.hotFrom).toBe(a.path.id);
  expect(a.path.hotFrom).toBeNull();
  finishImpact(a, b);
  b.path.vx = 900;
  c.path.x = b.path.x + 49;
  collide(b, c);
  expect(b.path.borderAge).toBeNull();
  expect(c.path.hotFrom).toBe(b.path.id);
  expect(c.path.borderAge).toBeCloseTo(3.07);
});

it.each([true, false])('keeps the potato through a weak hit and passes it on a stronger hit (reversed=%s)', (reverse) => {
  const carrier = cat(500, 0);
  const target = cat(549, 0);
  const next = cat(451, 0);
  carrier.path.rules = target.path.rules = next.path.rules = { borders: 'hot', borderSeconds: 4, hitImmunity: false };
  release(carrier.path, { x: 105, y: 0 });
  Object.assign(carrier.path, { borderAge: 2, wallHits: 1 });

  if (reverse) collide(target, carrier);
  else collide(carrier, target);
  expect(target.path.impact).not.toBeNull();
  expect(target.path.hotFrom).toBeNull();
  finishImpact(carrier, target);
  expect(carrier.path).toMatchObject({ hotFrom: carrier.path.id, heat: 1, wallHits: 1, yeet: 0 });
  expect(carrier.path.borderAge).toBeCloseTo(2.105);

  release(carrier.path, { x: 0, y: 0 });
  expect(carrier.path.hotFrom).toBe(carrier.path.id);
  release(carrier.path, { x: -350, y: 0 });
  next.path.x = carrier.path.x - 49;
  collide(carrier, next);
  expect(carrier.path.hotFrom).toBeNull();
  expect(next.path.hotFrom).toBe(carrier.path.id);
  expect(next.path.borderAge).toBeCloseTo(2.105);
});

it('keeps a slowed carrier hot on a blocked return until its original timer expires', () => {
  const carrier = cat(500, 0);
  const previous = cat(549, 0);
  carrier.path.rules = previous.path.rules = { borders: 'hot', borderSeconds: 1, hitImmunity: false };
  release(carrier.path, { x: 105, y: 0 });
  Object.assign(carrier.path, { hotFrom: previous.path.id, borderAge: 0.8 });

  collide(carrier, previous);
  finishImpact(carrier, previous);
  expect(carrier.path).toMatchObject({ hotFrom: previous.path.id, heat: 1, yeet: 0 });
  expect(previous.path.hotFrom).toBeNull();
  stepFlight(carrier.path, stage, 0.1);
  expect(carrier.path).toMatchObject({ hotFrom: null, heat: 0, borderAge: null });
});

it.each([true, false])('applies the immunity choice across the scene during a throw (%s)', (hitImmunity) => {
  const shot = cat(800, 0);
  const a = cat(500, 90);
  const b = cat(549, -90);
  a.path.immunity = 0.2;
  a.path.rules = { ...a.path.rules, hitImmunity };
  release(shot.path, { x: 750, y: 0 });
  const active = hasActiveThrow([a, b, shot]);
  expect(active).toBe(true);
  collide(a, b, 1 / 240, 0, 0, active);
  expect(Boolean(b.path.impact)).toBe(!hitImmunity);
});

it.each([500, 1500])('conserves momentum for equal radii with different pixel weights at %i px/s', speed => {
  const dense = cat(500, 0);
  const sparse = cat(549, 0);
  dense.mass = 300;
  sparse.mass = 100;
  dense.path.damping = 0;
  release(dense.path, { x: speed, y: 0 });
  collide(dense, sparse);
  finishImpact(dense, sparse);
  expect(sparse.path.vx).toBeCloseTo(Math.min(1800, speed * 1.5));
  expect(dense.mass * dense.path.vx + sparse.mass * sparse.path.vx).toBeCloseTo(dense.mass * speed);
});

it('uses a small wall correction and even less variation without a target', () => {
  const shot = cat(25, 0);
  shot.path.damping = 0;
  release(shot.path, { x: 1000, y: 0 });
  shot.path.airborne = 0;
  const target = cat(1025, 0);
  target.path.y += 80;
  assistFlight(shot, [shot, target], 0, true);
  expect(shot.path.vy).toBeGreaterThan(0);
  expect(Math.atan2(shot.path.vy, shot.path.vx)).toBeLessThan(Math.PI / 120);
  expect(shot.path.vy - shot.path.assistY).toBeCloseTo(0);
  expect(Math.hypot(shot.path.vx, shot.path.vy)).toBeCloseTo(1000);
  release(shot.path, { x: 1000, y: 0 });
  assistFlight(shot, [shot], 0, true);
  expect(Math.abs(shot.path.vy)).toBeGreaterThan(0);
  expect(Math.abs(shot.path.vy)).toBeLessThan(8.73);
  expect(Math.hypot(shot.path.vx, shot.path.vy)).toBeCloseTo(1000);
});

it('discharges a weight-ten carrier in three weight-three hits without a fourth remainder', () => {
  const big = cat(500, 0);
  big.mass = 10;
  big.path.rules = { borders: 'hot', borderSeconds: 10, hitImmunity: false };
  big.path.damping = 0;
  release(big.path, { x: 1200, y: 0 });
  for (const remaining of [2, 1, 0]) {
    const small = cat(big.path.x + 49, 0);
    small.mass = 3;
    small.path.rules = big.path.rules;
    collide(small, big);
    expect(big.path.heat).toBeCloseTo(remaining / 3);
    expect(small.path.heat).toBe(1);
    expect(small.path.hotFrom).toBe(big.path.id);
    finishImpact(big, small);
    if (remaining === 2) {
      small.path.x = big.path.x + 120;
      collide(big, small, 1 / 240);
      small.path.x = big.path.x + 49;
      small.path.vx = 0;
      collide(big, small);
      expect(big.path.heat).toBeCloseTo(2 / 3);
      finishImpact(big, small);
    }
  }
  expect(big.path.hotFrom).toBeNull();
  expect(big.path.borderAge).toBeNull();
});

it('gives a heavy recipient partial heat and preserves that fraction of rebound speed', () => {
  const small = cat(500, 0);
  const big = cat(549, 0);
  small.mass = 3;
  big.mass = 10;
  small.path.rules = big.path.rules = { borders: 'hot', borderSeconds: 10, hitImmunity: false };
  small.path.damping = big.path.damping = 0;
  release(small.path, { x: 1300, y: 0 });
  collide(small, big);
  finishImpact(small, big);
  expect(small.path.hotFrom).toBeNull();
  expect(big.path.heat).toBeCloseTo(1 / 3);
  big.path.x = stage.width - 25;
  const incoming = big.path.vx;
  stepFlight(big.path, { ...stage, radius: 25 }, 0.01);
  expect(big.path.vx).toBeCloseTo(-incoming / 3);
  expect(big.path.hotFrom).toBe(small.path.id);
});

it('keeps both split siblings hot through contact and lets each pass separately', () => {
  const a = cat(500, 0);
  a.path.rules = { borders: 'hot', borderSeconds: 10, hitImmunity: false };
  a.path.damping = 0;
  release(a.path, { x: 600, y: 0 });
  a.path.heat = 2 / 3;
  a.path.borderAge = 2;
  const { first, twin } = splitAtWall(a.path, { ...stage, radius: 35 }, 'x')!;
  Object.assign(a.path, first);
  const b = { ...a, path: twin };
  collide(a, b, 1 / 240);
  expect(a.path.x).toBe(b.path.x);
  expect(a.path.y).toBe(b.path.y);
  expect(a.path.impact).toBeNull();
  b.path.x = 560;
  collide(a, b, 1 / 240);
  b.path.x = 549;
  a.path.vx = 600;
  a.path.vy = b.path.vy = 0;
  b.path.vx = -600;
  collide(a, b);
  finishImpact(a, b);
  for (const { path } of [a, b]) {
    expect(path.hotFrom).toBe(a.path.id);
    expect(path.heat).toBeCloseTo(2 / 3);
    expect(path.borderAge).toBeGreaterThan(2);
  }
  const left = cat(a.path.x - 49, 0);
  const right = cat(b.path.x + 49, 0);
  left.path.rules = right.path.rules = a.path.rules;
  collide(a, left);
  expect(a.path.heat).toBe(0);
  expect(left.path.hotFrom).toBe(a.path.id);
  expect(b.path.heat).toBeCloseTo(2 / 3);
  collide(b, right);
  expect(b.path.heat).toBe(0);
  expect(right.path.hotFrom).toBe(b.path.id);
  expect(right.path.heat).toBeCloseTo(2 / 3);
});

it('softens a paddle swipe without lagging behind the pointer', () => {
  function swipe(response: number) {
    const bat = cat(300, 0);
    bat.held = true;
    const puck = cat(375, 0);
    bat.path.response = puck.path.response = response;
    sweepGrab(bat, [bat, puck], { x: 440, y: 300 }, 0.016);
    expect(bat.path.x).toBe(440);
    finishImpact(puck);
    return puck.path.vx;
  }
  expect(swipe(1 / 3)).toBeCloseTo(swipe(1) / 3);
});

it.each([true, false])('caps a lighter cat at the striker’s speed in either pair order (%s)', (reverse) => {
  const big = cat(500, 0);
  const small = cat(549, 0);
  big.mass = small.mass * 4;
  big.path.limitBoost = small.path.limitBoost = true;
  small.path.vy = 150;
  release(big.path, { x: 500, y: 0 });
  if (reverse) collide(small, big);
  else collide(big, small);
  finishImpact(big, small);
  expect(Math.hypot(small.path.vx, small.path.vy)).toBeCloseTo(500);
  expect(small.path.vy).toBe(150);
  expect(big.path.vx * 4 + small.path.vx).toBeCloseTo(2000);
});

it('respects the Soup ceiling on a heavy hit even with boost limiting off', () => {
  const big = cat(500, 0);
  const small = cat(549, 0);
  big.mass = small.mass * 4;
  big.path.response = small.path.response = 1 / 3;
  release(big.path, { x: 1500, y: 0 });
  collide(big, small);
  finishImpact(big, small);
  expect(small.path.vx).toBeCloseTo(600);
});

it.each([true, false])('bounds a split cat through a glancing hit and clears the cap on rethrow (%s)', (reverse) => {
  const a = cat(500, 0);
  a.path.damping = 0;
  a.path.rules = { borders: 'hot', hitImmunity: false, borderSeconds: 0 };
  release(a.path, { x: 365, y: 0 });
  const { first, twin } = splitAtWall(a.path, { ...stage, radius: 35 }, 'x')!;
  Object.assign(a.path, first);
  const b = { ...a, path: twin };
  b.path.x = 600;
  collide(a, b, 1 / 240);
  Object.assign(a.path, { vx: 365, vy: 0 });
  Object.assign(b.path, { x: 549, vx: 0, vy: 250 });
  if (reverse) collide(b, a);
  else collide(a, b);
  finishImpact(a, b);
  expect(Math.hypot(b.path.vx, b.path.vy)).toBeCloseTo(365);
  expect(a.path.vx + b.path.vx).toBeCloseTo(365);
  release(b.path, { x: 1100, y: 0 });
  stepFlight(b.path, stage, 0.016);
  expect(b.path.vx).toBeCloseTo(1100);
});

it('does not turn overlap correction into a burst of fragment speed', () => {
  const a = cat(500, 365);
  const b = cat(475, 0);
  a.path.splitSpeed = 365;
  a.path.damping = 0;
  a.path.yeet = 1;
  const dt = 1 / 240;
  stepFlight(a.path, stage, dt);
  collide(a, b, dt);
  expect(a.path.x - 500).toBeCloseTo(365 * dt);
});

it.each([1, 4])('keeps both independent carriers hot through a %i:1 hit', ratio => {
  const a = cat(500, 0);
  const b = cat(549, 0);
  a.mass = b.mass * ratio;
  a.path.rules = b.path.rules = { borders: 'hot', borderSeconds: 10, hitImmunity: false };
  a.path.damping = b.path.damping = 0;
  release(a.path, { x: 1000, y: 0 });
  release(b.path, { x: -400, y: 0 });
  const previous = Symbol();
  Object.assign(a.path, { heat: 0.5, hotFrom: previous, borderAge: 2, wallHits: 1 });
  b.path.borderAge = 4;
  collide(a, b);
  const duration = a.path.impact!.duration;
  finishImpact(a, b);
  expect(a.path.vx).toBeLessThan(1000);
  expect(b.path.vx).toBeGreaterThan(0);
  expect(a.path).toMatchObject({ heat: 0.5, hotFrom: previous, wallHits: 1 });
  expect(b.path).toMatchObject({ heat: 1, hotFrom: b.path.id, wallHits: 0 });
  expect(a.path.borderAge).toBeCloseTo(2 + duration);
  expect(b.path.borderAge).toBeCloseTo(4 + duration);
  const next = cat(b.path.x + 49, 0);
  next.path.rules = a.path.rules;
  collide(b, next);
  expect(next.path.hotFrom).toBe(b.path.id);
  expect(b.path.hotFrom).toBeNull();
  expect(a.path.heat).toBe(0.5);
});

it.each([true, false])('limits heat transfer in proportion to the delivered impulse, reversed=%s', (reverse) => {
  const big = cat(500, 0);
  const small = cat(549, 0);
  big.mass = small.mass * 3;
  big.path.rules = small.path.rules = { borders: 'hot', borderSeconds: 0, hitImmunity: false };
  big.path.damping = small.path.damping = 0;
  big.path.limitBoost = small.path.limitBoost = true;
  release(big.path, { x: 900, y: 0 });
  if (reverse) collide(small, big);
  else collide(big, small);
  finishImpact(big, small);
  // Without a cap the small cat would have reached 1350 px/s.
  expect(small.path.vx).toBeCloseTo(900);
  expect(small.path.heat).toBeCloseTo(2 / 3);
  expect(big.path.heat).toBeCloseTo(1 - (2 / 3) / 3);
  expect(big.path.hotFrom).toBe(big.path.id);
});
