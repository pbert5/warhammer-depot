import { expect, it, vi } from 'vitest';
import { assistFlights, collide, type Body } from './flight-collisions';
import { flightPath, splitAtWall, stepFlight, type Stage } from './flight-motion';

const stage: Stage = { width: 1400, height: 850, halfWidth: 25, halfHeight: 25, radius: 25 };
const dt = 1 / 240;

function body(catSprite: string, x: number, y: number, vx = 0): Body {
  const path = flightPath(stage, 'prop', { x, y });
  Object.assign(path, { vx, vy: 0, yeet: vx ? 2 : 0, damping: 0 });
  return { catSprite, path, stage, radius: 25, mass: 100, offsetX: 0, offsetY: 0, held: false, rate: 1 };
}

// Keep the targets still until hit. Record real contacts once per pair at
// the same substep frequency as the flight loop.
function run(flights: Body[], assist: boolean) {
  const events: string[] = [];
  const group = new Set(flights);
  let split = false;
  for (let frame = 0; frame < 480; frame++) {
    for (const flight of [...flights]) {
      const p = flight.path;
      if (!p.yeet && !p.airborne && !p.impact) continue;
      stepFlight(p, { ...stage, radius: flight.radius }, dt, undefined, undefined, dt, (axis, shouldSplit) => {
        events.push(flight.catSprite + ' bank');
        if (!shouldSplit || flight.canSplit === false) return;
        const parts = splitAtWall(p, { ...stage, radius: flight.radius }, axis);
        if (!parts) return;
        Object.assign(p, parts.first);
        flight.mass /= 2;
        flight.radius *= Math.SQRT1_2;
        flights.push({ ...flight, catSprite: 'twin', path: parts.twin });
        split = true;
      });
    }
    // Steer only before the first wall split to isolate the incoming aim.
    if (assist && !split && frame % 4 === 0) assistFlights(group, dt * 4);
    for (const [i, a] of flights.entries()) {
      for (const b of flights.slice(i + 1)) {
        a.onContact = () => events.push(a.catSprite + ' hits ' + b.catSprite);
        collide(a, b, dt, 0, 0, true);
      }
    }
    if (events.includes('a hits b') || events.includes('shot hits b') || events.includes('b hits twin')) break;
  }
  return events;
}

function chain(bank = false) {
  const shot = body('shot', 180, 400, 1050);
  const a = body('a', bank ? 1070 : 820, 400);
  const b = body('b', bank ? 760 : 1200, 570);
  if (bank) {
    shot.path.rules = a.path.rules = b.path.rules = { borders: 'hard', borderSeconds: 10, hitImmunity: false };
    shot.path.borderAge = 0;
  }
  return [shot, a, b];
}

it('sets up a glancing first hit that sends the struck cat into a third', () => {
  expect(run(chain(), false)).toEqual(['shot hits a']);
  expect(run(chain(), true)).toEqual(['shot hits a', 'a hits b']);
});

it('uses the angled edge of the painted body to line up a diagonal follow-up', () => {
  const flights = chain();
  flights[2].path.y = 780;
  const runs = Array.from({ length: 20 }, (_, i) => ({
    x: 0, y: i - 9.5, half: Math.min(13, 18 - Math.abs(i - 9.5))
  }));
  for (const flight of flights) {
    flight.shape = { runs, scale: 25 / 11, size: 25 / 11, reach: 18, c: 1, s: 0, flip: 1 };
  }
  expect(run(flights, true)).toEqual(['shot hits a', 'a hits b']);
});

it('reaches the corner of a held cat before coasting and deflects into the next cat', () => {
  const shot = body('shot', 217, 494, 1050);
  const a = body('a', 1038, 494);
  const b = body('b', 984, 178);
  a.held = b.held = true;
  shot.path.rules = a.path.rules = b.path.rules = { borders: 'hard', borderSeconds: 0, hitImmunity: false };
  shot.path.borderAge = 0;
  const runs = Array.from({ length: 20 }, (_, i) => ({
    x: 0, y: i - 9.5, half: Math.min(13, 20 - Math.abs(i - 9.5))
  }));
  for (const flight of [shot, a, b]) {
    flight.radius = 22;
    flight.shape = { runs, scale: 2, size: 2, reach: 17, c: 1, s: 0, flip: 1 };
  }
  expect(run([shot, a, b], true)).toEqual(['shot hits a', 'shot hits b']);
});

it('lines up a second contact behind the first target via a wall bank', () => {
  expect(run(chain(true), false)).not.toContain('a hits b');
  expect(run(chain(true), true)).toEqual(['shot hits a', 'a bank', 'a hits b']);
});

function splitter() {
  const shot = body('shot', 350, 425, -800);
  shot.path.rules = { borders: 'hot', borderSeconds: 10, hitImmunity: false };
  Object.assign(shot.path, { hotFrom: shot.path.id, heat: 1, borderAge: 0, wallHits: 1 });
  return [shot, body('a', 600, 326), body('b', 600, 634)];
}

it('aims both halves at separate cats before they split', () => {
  expect(run(splitter(), false)).toEqual(['shot bank']);
  expect(run(splitter(), true)).toEqual(['shot bank', 'shot hits a', 'b hits twin']);
});

it('does not plan on a split when the scene is full', () => {
  const [shot, , lower] = splitter();
  const flights = new Set([shot, lower]);
  shot.canSplit = false;
  assistFlights(flights, 1 / 60);
  expect(shot.path.vy).toBe(0);
  shot.canSplit = true;
  assistFlights(flights, 1 / 60);
  expect(shot.path.vy).toBeGreaterThan(0);
});

it('keeps simulated hits out of live momentum, contacts and sound', () => {
  const flights = chain();
  const [shot, a, b] = flights;
  const onContact = vi.fn();
  for (const flight of flights) flight.onContact = onContact;
  assistFlights(new Set(flights), 1 / 60);
  expect(shot.path.vy).toBeLessThan(0);
  expect(Math.hypot(shot.path.vx, shot.path.vy)).toBeCloseTo(1050);
  expect(a.path.vx).toBe(0);
  expect(b.path.vx).toBe(0);
  expect(shot.path.contacts.has(a.path)).toBe(false);
  expect(onContact).not.toHaveBeenCalled();
});

it('leaves a straight shot alone when the second hit would be inside immunity', () => {
  const flights = chain();
  for (const flight of flights) flight.path.rules = { borders: 'none', borderSeconds: 0, hitImmunity: true };
  assistFlights(new Set(flights), 1 / 60);
  expect(flights[0].path.vy).toBe(0);
});
