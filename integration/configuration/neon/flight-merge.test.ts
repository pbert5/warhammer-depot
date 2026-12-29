import { expect, it, vi } from 'vitest';
import { collide, type Body } from './flight-collisions';
import { joinFlights } from './flight-loop';
import { flightPath, release, splitAtWall, stepFlight } from './flight-motion';

const stage = { width: 1200, height: 800, halfWidth: 60, halfHeight: 25, radius: 25 };

function cat(x: number, vx: number, heat = 0): Body {
  const path = flightPath(stage, 'roamer', { x, y: 300 });
  path.rules = { borders: 'hot', borderSeconds: 10, hitImmunity: false };
  path.damping = 0;
  if (heat) release(path, { x: vx, y: 0 });
  Object.assign(path, { vx, vy: 0, heat });
  return { stage, path, radius: 25, mass: 100, catSprite: 'aqua--gif',
    held: false, rate: 1, offsetX: 0, offsetY: 0 };
}

it.each([false, true])('combines painted mass, heat and both components of momentum (reverse=%s)', reverse => {
  const hot = cat(500, 800, 0.6);
  hot.mass = 300;
  hot.offsetX = 10;
  Object.assign(hot.path, { vy: -120, borderAge: 4, wallHits: 1, splitSpeed: 850 });
  const cold = cat(550, -50);
  cold.rate = 2;
  cold.path.vy = 20;
  cold.offsetY = 10;
  const [a, b] = reverse ? [cold, hot] : [hot, cold];
  const merge = collide(a, b)!;
  expect(a.mass * merge.scaleBy ** 2).toBeCloseTo(400);
  expect(a.path.x + a.offsetX).toBeCloseTo(520);
  expect(a.path.y + a.offsetY).toBeCloseTo(302.5);
  expect(a.path.vx).toBeCloseTo(575);
  expect(a.path.vy).toBeCloseTo(-80);
  expect(a.path.heat).toBeCloseTo(0.45);
  expect(a.path).toMatchObject({ borderAge: 4, wallHits: 1, impact: null, dizzy: 0 });
  expect(a.path.hotFrom).not.toBeNull();
  stepFlight(a.path, stage, 0.01);
  expect(a.path.vx).toBeCloseTo(575);
  expect(a.path.borderAge).toBeCloseTo(4.01);
});

it('merges two hot cats without extending the earlier deadline or inventing speed', () => {
  const a = cat(500, 600, 1);
  const b = cat(549, -600, 0.5);
  b.path.borderAge = 8;
  expect(collide(a, b)?.scaleBy).toBeCloseTo(Math.SQRT2);
  expect(a.path.heat).toBeCloseTo(0.75);
  expect(a.path.borderAge).toBe(8);
  expect(a.path.vx).toBe(0);
  stepFlight(a.path, stage, 1 / 240);
  expect(a.path.yeet).toBe(0);
  expect(a.path.hotFrom).toBeNull();
});

it('uses the outgoing momentum of a hit still animating and does not play a second bump', () => {
  const sender = cat(450, 1000, 1);
  sender.catSprite = 'lime--gif';
  const carrier = cat(499, 0);
  const target = cat(548, 0);
  const bump = vi.fn();
  carrier.onContact = bump;
  collide(sender, carrier);
  expect(carrier.path.impact?.to.x).toBeCloseTo(1000);
  expect(carrier.path.vx).toBe(0);
  expect(collide(carrier, target)?.scaleBy).toBeCloseTo(Math.SQRT2);
  expect(carrier.path).toMatchObject({ hotFrom: sender.path.id, heat: 0.5, vx: 500, impact: null });
  expect(bump).toHaveBeenCalledOnce();
  stepFlight(carrier.path, stage, 1.1);
  expect(carrier.path.vx).toBeCloseTo(500);
  expect(carrier.path.heat).toBe(0.5);
});

it('lets split siblings reunite only after separating and approaching again', () => {
  const a = cat(500, 600, 1);
  const { first, twin } = splitAtWall(a.path, stage, 'x')!;
  Object.assign(a.path, first);
  const b = { ...a, path: twin };
  expect(collide(a, b)).toBeUndefined();
  b.path.x += 80;
  expect(collide(a, b, 1 / 240)).toBeUndefined();
  b.path.x = 549;
  b.path.vx = -200;
  expect(collide(a, b)?.scaleBy).toBeCloseTo(Math.SQRT2);
  expect(a.path.splitPair).toBeNull();
  expect(a.path.heat).toBe(1);
});

it('keeps a gentle cold match separate and leaves both cats briefly confused', () => {
  const a = cat(500, 20);
  const b = cat(549, -10);
  expect(collide(a, b)).toBeUndefined();
  for (const { path } of [a, b]) {
    stepFlight(path, stage, path.impact!.duration);
    expect(path.dizzy).toBeGreaterThan(0);
    stepFlight(path, stage, 1.5);
    expect(path.dizzy).toBe(0);
  }
});

it('skips stationary and separating overlap, held cats, immunity and unrelated artwork', () => {
  const a = cat(500, 600, 1);
  const b = cat(549, 600);
  expect(collide(a, b)).toBeUndefined();
  b.path.x = a.path.x + 49;
  b.path.vx = 700;
  expect(collide(a, b)).toBeUndefined();
  expect(a.path.impact).toBeNull();
  a.path.vx = b.path.vx = 0;
  b.path.x = a.path.x;
  b.path.y += 49;
  a.path.scrollVy = 500;
  expect(collide(a, b)).toBeUndefined();
  for (const mode of ['held', 'immune', 'other', 'unidentified']) {
    const p = cat(500, 600, 1);
    const q = cat(549, -100);
    if (mode === 'held') q.held = true;
    if (mode === 'immune') {
      p.path.rules.hitImmunity = true;
      q.path.immunity = 1;
    }
    if (mode === 'other') q.catSprite = 'aqua--still';
    if (mode === 'unidentified') p.catSprite = q.catSprite = undefined;
    expect(collide(p, q)).toBeUndefined();
    if (mode === 'immune') expect(p.path.impact).toBeNull();
    else expect(p.path.impact).not.toBeNull();
  }
});

it('retires the absorbed flight before the next pair and emits one merge cue', () => {
  const overlay = document.createElement('div');
  const flight = (body: Body) => ({
    ...body, advance: vi.fn(() => false), paint: vi.fn(), exit: vi.fn(), merge: vi.fn()
  });
  const a = flight(cat(500, 900, 1));
  const b = flight(cat(549, 200));
  const c = flight(cat(598, 0));
  const tick = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
  const handles = [a, b, c].map(body => joinFlights(overlay, body));
  try {
    tick.mock.calls[0][0](performance.now() + 32);
    expect(a.merge).toHaveBeenCalledExactlyOnceWith(Math.SQRT2);
    expect(b.exit).toHaveBeenCalledOnce();
    expect(b.advance).toHaveBeenCalledOnce();
    expect(b.paint).not.toHaveBeenCalled();
    expect(c.path.impact).toBeNull();
  } finally {
    handles.forEach(handle => handle.leave());
    tick.mockRestore();
  }
});
