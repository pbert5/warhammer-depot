import { shapeContact, type FlightShape } from './flight-shape';
import { clamp, speedLimit, stepFlight, throwSpeed, type FlightPath, type Point, type Stage } from './flight-motion';

export type Body = {
  catSprite?: string;
  path: FlightPath;
  stage: Stage;
  radius: number;
  mass: number;
  shape?: FlightShape;
  offsetX: number;
  offsetY: number;
  held: boolean;
  rate: number;
  onContact?: (contact: FlightContact) => void;
};

export type FlightContactBody = {
  mass: number;
  radius: number;
  heat: number;
  normalSpeed: number;
};

export type FlightContact = {
  a: FlightContactBody;
  b: FlightContactBody;
  closing: number;
  impulse: number;
  pan: number;
};

function onStage({ stage, radius }: Body, x: number, y: number) {
  return x > -radius && x < stage.width + radius && y > -radius && y < stage.height + radius;
}

// A spawning cat is fair game as soon as its body (not just its trail) appears.
function inPlay(body: Body) {
  const { path, offsetX, offsetY } = body;
  return body.held || (path.entered && onStage(body, path.x + offsetX, path.y + offsetY));
}

const chainSpeed = 220;

function blockedPass(p: FlightPath, q: FlightPath) {
  // Split siblings can collide, but can't cancel the heat they just inherited.
  return p.hotFrom === q.id || q.hotFrom === p.id
    || (p.hotFrom !== null && q.hotFrom !== null && p.splitFamily === q.splitFamily);
}

const lookAhead = 2.5;
const bankTurn = Math.PI / 144; // 1.25 degrees at reflection
const turnRate = 0.24; // radians per second, about 0.23 degrees per frame at 60 Hz

type Leg = {
  start: number; end: number; x: number; y: number; vx: number; vy: number;
  travelled: number; orientation: number;
};

function cruising(path: FlightPath) {
  return !path.yeet && !path.airborne && !path.dizzy && !path.impact;
}

// Reuse the flight integrator so gravity, heat and border expiry determine
// which banks are possible. An undamped throw needs just one step per leg.
function forecast(body: Body): Leg[] {
  const { path, offsetX, offsetY, held, rate } = body;
  if (held || (cruising(path) && path.borderAge === null)) {
    // Cruising cats can dodge the cursor at any time. Lead their current drift.
    return [{
      start: 0, end: lookAhead, x: path.x + offsetX, y: path.y + offsetY,
      vx: held ? 0 : path.vx * rate, vy: held ? 0 : path.vy * rate,
      travelled: 0, orientation: 1
    }];
  }
  const p = { ...path, impact: path.impact && { ...path.impact } };
  const stage = { ...body.stage, radius: body.radius, offsetX, offsetY };
  const r = Math.min(body.radius, stage.width / 2, stage.height / 2);
  const legs: Leg[] = [];
  let start = 0;
  let travelled = 0;
  let reflections = 0;
  let split = false;
  let orientation = 1;
  function rebound(_axis: 'x' | 'y', splits: boolean) {
    reflections++;
    split = splits;
  }

  while (start < lookAhead && reflections <= 2 && !split) {
    const x = p.x + offsetX;
    const y = p.y + offsetY;
    const { vx, vy } = p;
    let seconds = lookAhead - start;
    // Sample faster when drag and gravity bend the path more sharply.
    if (cruising(p)) seconds = Math.min(seconds, 1 / 20);
    else if (p.impact || !p.yeet) seconds = Math.min(seconds, 1 / 120);
    else if (p.damping || p.scrollRemaining) {
      seconds = Math.min(seconds, 1 / Math.max(20, 120 * p.damping * p.response));
    }
    if (p.borderAge !== null) {
      // Step just across the edge so the integrator reflects at the body radius.
      const tx = vx ? ((vx > 0 ? stage.width - r : r) - x) / (vx * rate) : Infinity;
      const ty = vy ? ((vy > 0 ? stage.height - r : r) - y) / (vy * rate) : Infinity;
      seconds = Math.min(seconds, Math.max(1 / 240, Math.min(tx, ty) + 1e-6));
    }
    const previous = reflections;
    const exited = stepFlight(p, stage, seconds * rate, undefined, undefined, seconds, rebound);
    const dx = p.x + offsetX - x;
    const dy = p.y + offsetY - y;
    legs.push({ start, end: start + seconds, x, y, vx: dx / seconds, vy: dy / seconds, travelled, orientation });
    if (exited || (cruising(p) && !cruising(path))) break;
    // One reflected axis reverses the steering direction. At a corner
    // both axes flip, so the incoming and outgoing turns have the same sign.
    if (reflections !== previous && (vx * p.vx < 0) !== (vy * p.vy < 0)) orientation *= -1;
    travelled += Math.hypot(dx, dy);
    start += seconds;
  }
  return legs;
}

type Forecasts = Map<Body, Leg[]>;

function predictContact(body: Body, peers: Iterable<Body>, wall: boolean, paths: Forecasts) {
  function legs(flight: Body) {
    if (!paths.has(flight)) paths.set(flight, forecast(flight));
    return paths.get(flight)!;
  }

  let best;
  for (const other of peers) {
    if (other === body || !other.radius || !inPlay(other) || blockedPass(body.path, other.path)) continue;
    const shot = legs(body);
    const target = legs(other);
    const immuneUntil = body.path.rules.hitImmunity ? Math.max(body.path.immunity, other.held ? 0 : other.path.immunity) : 0;
    // Walk the two timelines together, including any bounce by the target.
    let i = 0;
    let j = 0;
    let closing = false;
    while (i < shot.length && j < target.length) {
      const a = shot[i];
      const b = target[j];
      const start = Math.max(a.start, b.start);
      if (best && start >= best.time) break;
      if (a.end <= b.end) i++;
      if (b.end <= a.end) j++;
      const dx = b.x + b.vx * (start - b.start) - a.x - a.vx * (start - a.start);
      const dy = b.y + b.vy * (start - b.start) - a.y - a.vy * (start - a.start);
      const rx = a.vx - b.vx;
      const ry = a.vy - b.vy;
      const wasClosing = closing;
      closing = false;
      if (rx * a.vx + ry * a.vy <= 0) continue;
      const along = (dx * rx + dy * ry) / (rx * rx + ry * ry);
      if (start + along > Math.min(a.end, b.end)) {
        closing = true;
        continue;
      }
      // A bend or reflection can put closest approach exactly at the join.
      if (along <= 0 && !wasClosing) continue;
      const time = start + Math.max(0, along);
      if (time < immuneUntil || (best && time >= best.time)) continue;
      if (!onStage(body, a.x + a.vx * (time - a.start), a.y + a.vy * (time - a.start))
        || !onStage(other, b.x + b.vx * (time - b.start), b.y + b.vy * (time - b.start))) continue;
      const side = dy * rx - dx * ry;
      const gap = along <= 0 ? Math.hypot(dx, dy) : Math.abs(side) / Math.hypot(rx, ry);
      const reach = body.radius + other.radius;
      const travel = a.travelled + Math.hypot(a.vx, a.vy) * (time - a.start);
      // Only consider misses a gradual arc can cover. A wall offers a
      // little extra steering, even when the outgoing leg is short.
      const budget = Math.min(0.085, time * turnRate / 2) + (wall ? bankTurn : 0);
      if (gap > reach + travel * budget) continue;
      const miss = Math.max(0, gap - reach * 0.75);
      best = { time, angle: a.orientation * Math.sign(side) * Math.atan2(miss, travel) };
      break;
    }
  }
  return best;
}

// Share one forecast per body across all the throws in this animation frame.
export function assistFlights(flights: Set<Body>, elapsed: number) {
  const paths: Forecasts = new Map();
  for (const flight of flights) assistFlight(flight, flights, elapsed, false, paths);
}

export function assistFlight(body: Body, peers: Iterable<Body>, dt: number, wall = false, paths: Forecasts = new Map()) {
  const p = body.path;
  if (body.held || !body.radius || p.impact || !(p.yeet || p.airborne || p.dizzy)
    || Math.hypot(p.vx, p.vy) < (wall ? throwSpeed : chainSpeed)) return;
  const aim = predictContact(body, peers, wall, paths);
  let turn = 0;
  if (aim) {
    // Ease out before contact. Never try to rescue a miss with a late hook.
    const fade = clamp((aim.time - 0.1) / 0.25, 0, 1);
    turn = wall ? clamp(aim.angle * 0.65, -bankTurn, bankTurn)
      : clamp(3 * aim.angle / aim.time, -turnRate, turnRate) * dt * fade;
  } else if (wall) {
    // Break parallel loops with less than half a degree of variation.
    const jitter = Math.random() - 0.5;
    turn = (jitter < 0 ? -1 : 1) * (0.002 + 0.012 * Math.abs(jitter));
  }
  if (!turn) return;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  let vx = p.vx * c - p.vy * s;
  let vy = p.vx * s + p.vy * c;
  if (wall) {
    const x = p.x + body.offsetX;
    const y = p.y + body.offsetY;
    if (x <= body.radius) vx = Math.abs(vx);
    else if (x >= body.stage.width - body.radius) vx = -Math.abs(vx);
    if (y <= body.radius) vy = Math.abs(vy);
    else if (y >= body.stage.height - body.radius) vy = -Math.abs(vy);
  }
  steer(p, vx - p.vx, vy - p.vy);
}

// Keep physical steering out of the pose, including when it crosses vertical.
function steer(path: FlightPath, dx: number, dy: number) {
  path.vx += dx;
  path.vy += dy;
  path.assistX += dx;
  path.assistY += dy;
}

// Bound the shared impulse, so limiting the speed of a tiny cat still
// removes exactly the same momentum from its heavier partner.
function impulseLimit(vx: number, vy: number, nx: number, ny: number, share: number, ceiling: number) {
  if (!share) return Infinity;
  const along = vx * nx + vy * ny;
  const across = vy * nx - vx * ny;
  const limit = Math.sqrt(Math.max(0, ceiling ** 2 - across ** 2));
  return Math.max(0, limit - along) / share;
}

function impact(body: Body, vx: number, vy: number, dx: number, dy: number, duration: number,
  thrown: boolean, matching: boolean) {
  const path = body.path;
  const impulse = Math.hypot(dx, dy);
  const to = { x: vx + dx, y: vy + dy };
  path.assistX = path.assistY = 0;
  path.impact = {
    from: { x: vx, y: vy }, to, duration, elapsed: 0,
    angle: Math.atan2(dy, dx), squash: clamp(impulse / 1700, 0.08, 0.25),
    // A heavier cat receives less change in velocity from the same hit.
    dizzy: !matching && impulse < 80 ? 0 : clamp(0.55 + impulse / 1500, 0.55, 1.2)
  };
  path.immunity = duration + 0.48;
  path.airborne = thrown && !path.damping ? 0 : Math.min(path.airborne, 0.18);
  if (thrown) {
    path.yeet = Math.max(path.airborne, path.impact.dizzy, 0.18);
  } else {
    path.yeet = 0;
  }
  path.scrollRemaining = path.scrollVy = 0;
  if (impulse >= 80) {
    path.vertical = Math.abs(to.y) > Math.abs(to.x);
    path.sign = Math.sign(path.vertical ? to.y : to.x) || path.sign;
  }
}

// A small sideways correction only for cruising cats on intersecting paths.
// A paddle, a throw or a scroll can still make a clean hit.
function avoid(a: Body, b: Body, dx: number, dy: number, dt: number) {
  const p = a.path;
  const q = b.path;
  if (a.held || b.held || p.yeet || q.yeet || p.impact || q.impact || p.settle || q.settle || p.dizzy || q.dizzy) return;
  const vx = p.vx * a.rate - q.vx * b.rate;
  const vy = p.vy * a.rate - q.vy * b.rate;
  const speed = Math.hypot(vx, vy);
  if (!speed) return;
  const ahead = (dx * vx + dy * vy) / speed;
  const side = (dy * vx - dx * vy) / speed;
  const gap = a.radius + b.radius + 20;
  if (ahead <= 0 || ahead > gap + speed * 0.6 || Math.abs(side) >= gap) return;
  const turn = (Math.sign(side) || 1) * 110 * dt * (1 - Math.abs(side) / gap) / speed;
  steer(p, vy * turn, -vx * turn);
  steer(q, -vy * turn, vx * turn);
}

// Transfer only on a new closing contact. Physical momentum can keep
// travelling after a handoff, but it cannot create another flag by itself.
function passBorders(a: Body, b: Body, impulseFraction: number) {
  const p = a.path;
  const q = b.path;
  if (p.rules.borders === 'hard') {
    const age = p.borderAge ?? q.borderAge;
    p.borderAge ??= age;
    q.borderAge ??= age;
    return;
  }
  if (p.rules.borders !== 'hot') return;
  // Only a hot-to-cold hit transfers heat. Two carriers still exchange
  // momentum, keeping their own heat, sender, deadline and bounce count.
  const fromP = p.hotFrom !== null;
  const fromQ = q.hotFrom !== null;
  if (fromP === fromQ || blockedPass(p, q)) return;
  const [sender, receiver] = fromP ? [p, q] : [q, p];
  // Count whole smaller cats per larger cat. A 10:3 pairing trades thirds.
  const parts = Math.floor(Math.max(a.mass, b.mass) / Math.min(a.mass, b.mass));
  const shareP = a.mass > b.mass ? 1 / parts : 1;
  const shareQ = b.mass > a.mass ? 1 / parts : 1;
  const cost = fromP ? shareP : shareQ;
  const gain = fromP ? shareQ : shareP;
  // When a lighter target's speed is limited, only the delivered fraction
  // of the usual impulse carries heat away from the heavier sender.
  const heavier = fromP ? a.mass > b.mass : b.mass > a.mass;
  const transferred = Math.min(sender.heat, cost) * (heavier ? impulseFraction : 1);
  receiver.heat = gain * (transferred / cost);
  receiver.wallHits = 0;
  receiver.hotFrom = sender.id;
  receiver.splitFamily = Symbol();
  receiver.borderAge = sender.borderAge;
  cool(sender, transferred);
}

function cool(path: FlightPath, amount: number) {
  path.heat -= amount;
  if (path.heat < 1e-9) {
    path.heat = 0;
    path.hotFrom = null;
    path.borderAge = null;
  }
}

export function hasActiveThrow(bodies: Iterable<Body>) {
  for (const { path, held } of bodies) {
    if (!held && (path.yeet || path.borderAge !== null)) return true;
  }
  return false;
}

// Overlap correction moves the body directly, outside the velocity solver.
// Keep the total distance travelled by a fragment within its step budget.
function separate(path: FlightPath, dx: number, dy: number, dt: number) {
  path.x += dx;
  path.y += dy;
  if (!dt || path.splitSpeed === Infinity) return;
  const x = path.x - path.stepX;
  const y = path.y - path.stepY;
  const distance = Math.hypot(x, y);
  const limit = speedLimit(path) * dt;
  if (distance > limit) {
    path.x = path.stepX + x * limit / distance;
    path.y = path.stepY + y * limit / distance;
  }
}

function hot(path: FlightPath) {
  return path.rules.borders === 'hot' && path.hotFrom !== null && path.heat > 0;
}

// The first flight keeps its slot. Average in body coordinates and real
// seconds, before either the overlap correction or the rebound impulse.
function mergeCats(a: Body, b: Body, ax: number, ay: number, bx: number, by: number) {
  const p = a.path;
  const q = b.path;
  const total = a.mass + b.mass;
  const mix = (x: number, y: number) => (x * a.mass + y * b.mass) / total;
  const carrier = hot(q) && (!hot(p) || (q.borderAge ?? 0) > (p.borderAge ?? 0)) ? q : p;
  p.x = mix(p.x + a.offsetX, q.x + b.offsetX) - a.offsetX;
  p.y = mix(p.y + a.offsetY, q.y + b.offsetY) - a.offsetY;
  p.stepX = p.x;
  p.stepY = p.y;
  p.vx = mix(ax, bx);
  p.vy = mix(ay, by);
  p.vertical = Math.abs(p.vy) > Math.abs(p.vx);
  p.sign = Math.sign(p.vertical ? p.vy : p.vx) || p.sign;
  p.assistX = p.assistY = 0;
  p.impact = null;
  p.dizzy = 0;
  p.scrollRemaining = mix(p.scrollRemaining, q.scrollRemaining);
  p.scrollVy = mix(p.scrollVy, q.scrollVy);
  p.yeet = Math.max(p.yeet, q.yeet);
  p.airborne = Math.max(p.airborne, q.airborne);
  p.settle = 1;
  p.splitSpeed = Math.max(p.splitSpeed, q.splitSpeed);
  p.splitPair = null;
  // Heat is a fraction of painted mass. Keep the older throw's clock and
  // provenance so recombining fragments cannot renew the potato.
  p.heat = mix(hot(p) ? p.heat : 0, hot(q) ? q.heat : 0);
  p.hotFrom = carrier.hotFrom === q.id ? p.id : carrier.hotFrom;
  p.borderAge = carrier.borderAge;
  p.wallHits = carrier.wallHits;
  p.splitFamily = carrier.splitFamily;
  return { scaleBy: Math.sqrt(total / a.mass) };
}

export function collide(a: Body, b: Body, dt = 0, paddleX = 0, paddleY = 0,
  activeThrow = hasActiveThrow([a, b])) {
  const p = a.path;
  const q = b.path;
  if (!a.radius || !b.radius || (a.held && b.held) || !inPlay(a) || !inPlay(b)) return;
  const dx = q.x + b.offsetX - p.x - a.offsetX;
  const dy = q.y + b.offsetY - p.y - a.offsetY;
  const distance = Math.hypot(dx, dy);
  const hit = shapeContact(a.shape, b.shape, dx, dy);
  const overlap = hit?.overlap ?? a.radius + b.radius - distance;
  // New siblings overlap by design. Ignore just this pair until the art
  // separates, including the positional correction below.
  if (p.splitPair && p.splitPair === q.splitPair) {
    if (overlap > 0 && !a.held && !b.held) return;
    p.splitPair = q.splitPair = null;
  }
  if (overlap <= 0) {
    if (dt && overlap < -2) {
      p.contacts.delete(q);
      q.contacts.delete(p);
    }
    if (dt) avoid(a, b, dx, dy, dt);
    return;
  }

  // Only suppress the same continuous contact. Fast shots can hit a new
  // target even while the first squash animation is still playing.
  const ax = a.held ? paddleX : p.impact?.to.x ?? p.vx * a.rate;
  const ay = a.held ? paddleY : p.impact?.to.y ?? p.vy * a.rate;
  const bx = b.held ? 0 : q.impact?.to.x ?? q.vx * b.rate;
  const by = b.held ? 0 : q.impact?.to.y ?? q.vy * b.rate;
  if ((!a.held && p.immunity) || (!b.held && q.immunity)) {
    if (p.contacts.has(q) && q.contacts.has(p)) return;
    if (activeThrow ? p.rules.hitImmunity : Math.max(Math.hypot(ax, ay), Math.hypot(bx, by)) < chainSpeed) return;
  }
  const relative = distance ? 0 : Math.hypot(ax - bx, ay - by);
  const nx = hit?.nx ?? (distance ? dx / distance : relative ? (ax - bx) / relative : 1);
  const ny = hit?.ny ?? (distance ? dy / distance : relative ? (ay - by) / relative : 0);
  const matching = Boolean(a.catSprite && a.catSprite === b.catSprite && !a.held && !b.held);
  const approach = (ax - bx) * nx + (ay - by) * ny;
  // Camera motion can push a cat into a paddle, but cannot cause a merge.
  const scrollA = a.held ? 0 : p.scrollVy;
  const scrollB = b.held ? 0 : q.scrollVy;
  const closing = approach + (scrollA - scrollB) * ny;
  if (matching && approach > 0 && closing > 0 && (hot(p) || hot(q))) {
    return mergeCats(a, b, ax, ay, bx, by);
  }
  // The grabbed paddle has infinite mass.
  const invA = a.held ? 0 : 1 / a.mass;
  const invB = b.held ? 0 : 1 / b.mass;
  const shareA = invA / (invA + invB);
  const shareB = 1 - shareA;
  // A pair can overlap deeply when hit immunity expires. Spread the correction
  // over simulation steps, keeping pointer sweeps in direct contact.
  const correction = dt ? Math.min(overlap, 360 * dt) : overlap;
  if (!a.held) separate(p, -nx * correction * shareA, -ny * correction * shareA, dt);
  if (!b.held) separate(q, nx * correction * shareB, ny * correction * shareB, dt);

  if (closing <= 0) return;
  // Spend a few frames compressing and releasing, less time for fast hits.
  const duration = clamp(Math.min(a.radius, b.radius) * 0.95 / closing, 0.035, 0.105);
  const thrown = Boolean((!a.held && p.yeet) || (!b.held && q.yeet) || Math.hypot(paddleX, paddleY) > throwSpeed);
  const damping = thrown ? (!a.held && p.yeet ? p.damping : q.damping) : 1;
  let limitA = speedLimit(p);
  let limitB = speedLimit(q);
  if (p.limitBoost && a.mass !== b.mass) {
    // A heavier striker can push a lighter cat up to its own incoming speed.
    // Keep the lighter cat's existing speed if it was already faster.
    const incoming = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by));
    if (a.mass > b.mass && ax * nx + ay * ny > 0) limitB = Math.min(limitB, incoming);
    if (b.mass > a.mass && bx * nx + by * ny < 0) limitA = Math.min(limitA, incoming);
  }
  const fullImpulse = closing * (2 - 0.12 * damping);
  const impulse = Math.min(fullImpulse,
    impulseLimit(ax, ay, -nx, -ny, shareA, limitA), impulseLimit(bx, by, nx, ny, shareB, limitB));
  if (!impulse) return;
  // Capture both sides before heat changes hands, once for the pair.
  (a.onContact ?? b.onContact)?.({
    a: { mass: a.mass, radius: a.radius, heat: p.heat, normalSpeed: ax * nx + (ay + scrollA) * ny },
    b: { mass: b.mass, radius: b.radius, heat: q.heat, normalSpeed: -(bx * nx + (by + scrollB) * ny) },
    closing,
    impulse,
    pan: clamp((p.x + a.offsetX + q.x + b.offsetX) / Math.max(1, a.stage.width) - 1, -1, 1)
  });
  passBorders(a, b, p.limitBoost ? impulse / fullImpulse : 1);
  p.contacts.add(q);
  q.contacts.add(p);
  if (!a.held) impact(a, ax, ay, -impulse * shareA * nx, -impulse * shareA * ny, duration, thrown, matching);
  if (!b.held) impact(b, bx, by, impulse * shareB * nx, impulse * shareB * ny, duration, thrown, matching);
}

// A single coalesced pointer event can cross the whole viewport between frames.
// Sweep the actual clamped drag, including the final motion before pointerup.
export function sweepGrab(body: Body, peers: Iterable<Body>, to: Point, seconds: number) {
  const p = body.path;
  const x = p.x;
  const y = p.y;
  const dx = to.x - x;
  const dy = to.y - y;
  const distance = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(distance / 8));
  // Keep the drag pinned to the pointer. Only its push is softened.
  const duration = Math.max(distance / 950, clamp(seconds, 0.008, 0.08)) / p.response;
  const activeThrow = hasActiveThrow(peers) || distance / duration > throwSpeed;
  p.entered = true;
  for (let i = 1; i <= steps; i++) {
    p.x = x + dx * i / steps;
    p.y = y + dy * i / steps;
    for (const other of peers) {
      if (body !== other) collide(body, other, 0, dx / duration, dy / duration, activeThrow);
    }
  }
}
