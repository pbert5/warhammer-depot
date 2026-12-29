import { shapeContact, type FlightShape } from './flight-shape';
import { bankTurn, predictContact, steeringFade, turnRate, type Forecasts } from './flight-forecast';
import { canSustainThrow, clamp, speedLimit, throwSpeed, type FlightPath, type Point, type Stage } from './flight-motion';

export type Body = {
  catSprite?: string;
  assetId?: string;
  action?: object;
  canSplit?: boolean;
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
  assetId?: string;
  action?: object;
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

// Share one forecast per body across all the throws in this animation frame.
export function assistFlights(flights: Set<Body>, elapsed: number) {
  const paths: Forecasts = new Map();
  for (const flight of flights) assistFlight(flight, flights, elapsed, false, paths);
}

export function assistFlight(body: Body, peers: Iterable<Body>, dt: number, wall = false, paths: Forecasts = new Map()) {
  const p = body.path;
  if (body.held || !body.radius || p.impact || !(p.yeet || p.airborne || p.dizzy)
    || Math.hypot(p.vx, p.vy) < (wall ? throwSpeed : chainSpeed)) return;
  const targets = Array.from(peers).filter(other =>
    other !== body && other.radius && inPlay(other) && !blockedPass(p, other.path));
  const aim = predictContact(body, targets, dt, wall, paths, collide);
  let turn = 0;
  if (aim) {
    // Ease out before contact. Never try to rescue a miss with a late hook.
    turn = wall ? clamp(aim.angle * 0.65, -bankTurn, bankTurn)
      : clamp(3 * aim.angle / aim.time, -turnRate, turnRate) * dt * steeringFade(aim.time);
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
  const sender = fromP ? p : q;
  const target = fromP ? b : a;
  const receiver = target.path;
  const outgoing = !target.held && receiver.impact?.to;
  if (!outgoing) return;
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
  const heat = gain * (transferred / cost);
  if (!heat || !canSustainThrow(Math.hypot(outgoing.x, outgoing.y), heat)) return;
  receiver.heat = heat;
  receiver.retainHeat = true;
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
    path.retainHeat = false;
  }
}

export function hasActiveThrow(bodies: Iterable<Body>) {
  for (const { path, held } of bodies) {
    if (!held && (path.yeet || (path.borderAge !== null && !path.retainHeat))) return true;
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

export type Merge<T extends Body> = { survivor: T; absorbed: T; scaleBy: number };

// Average in body coordinates and real seconds, before overlap correction.
// A grabbed survivor stays anchored to the pointer as its mass changes.
function mergeCats<T extends Body>(a: T, b: T, ax: number, ay: number, bx: number, by: number): Merge<T> {
  const p = a.path;
  const q = b.path;
  const total = a.mass + b.mass;
  const mix = (x: number, y: number) => (x * a.mass + y * b.mass) / total;
  const carrier = hot(q) && (!hot(p) || (q.borderAge ?? 0) > (p.borderAge ?? 0)) ? q : p;
  if (!a.held) {
    p.x = mix(p.x + a.offsetX, q.x + b.offsetX) - a.offsetX;
    p.y = mix(p.y + a.offsetY, q.y + b.offsetY) - a.offsetY;
  }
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
  p.retainHeat ||= q.retainHeat;
  p.hotFrom = carrier.hotFrom === q.id ? p.id : carrier.hotFrom;
  p.borderAge = carrier.borderAge;
  p.wallHits = carrier.wallHits;
  p.splitFamily = carrier.splitFamily;
  return { survivor: a, absorbed: b, scaleBy: Math.sqrt(total / a.mass) };
}

export function collide<T extends Body>(a: T, b: T, dt = 0, paddleX = 0, paddleY = 0,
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
  const matching = Boolean(a.catSprite && a.catSprite === b.catSprite);
  const approach = (ax - bx) * nx + (ay - by) * ny;
  // Camera motion can push a cat into a paddle, but cannot cause a merge.
  const scrollA = a.held ? 0 : p.scrollVy;
  const scrollB = b.held ? 0 : q.scrollVy;
  const closing = approach + (scrollA - scrollB) * ny;
  if (matching && approach > 0 && closing > 0 && (hot(p) || hot(q))) {
    return b.held ? mergeCats(b, a, bx, by, ax, ay) : mergeCats(a, b, ax, ay, bx, by);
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
  // Any heat this contact leaves behind outlasts the recoil.
  if (hot(p)) p.retainHeat = true;
  if (hot(q)) q.retainHeat = true;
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
    a: { assetId: a.assetId, action: a.action, mass: a.mass, radius: a.radius, heat: p.heat, normalSpeed: ax * nx + (ay + scrollA) * ny },
    b: { assetId: b.assetId, action: b.action, mass: b.mass, radius: b.radius, heat: q.heat, normalSpeed: -(bx * nx + (by + scrollB) * ny) },
    closing,
    impulse,
    pan: clamp((p.x + a.offsetX + q.x + b.offsetX) / Math.max(1, a.stage.width) - 1, -1, 1)
  });
  p.contacts.add(q);
  q.contacts.add(p);
  if (!a.held) impact(a, ax, ay, -impulse * shareA * nx, -impulse * shareA * ny, duration, thrown, matching);
  if (!b.held) impact(b, bx, by, impulse * shareB * nx, impulse * shareB * ny, duration, thrown, matching);
  passBorders(a, b, p.limitBoost ? impulse / fullImpulse : 1);
}

// A single coalesced pointer event can cross the whole viewport between frames.
// Sweep the actual clamped drag, including the final motion before pointerup.
export function sweepGrab<T extends Body>(body: T, peers: Iterable<T>, to: Point, seconds: number,
  onMerge?: (merge: Merge<T>) => void) {
  const p = body.path;
  const x = p.x;
  const y = p.y;
  const dx = to.x - x;
  const dy = to.y - y;
  const distance = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(distance / 8));
  // Keep the drag pinned to the pointer. Only its push is softened.
  const duration = Math.max(distance / 950, clamp(seconds, 0.008, 0.08)) / p.response;
  const targets = new Set(peers);
  targets.delete(body);
  const activeThrow = hasActiveThrow(targets) || distance / duration > throwSpeed;
  p.entered = true;
  for (let i = 1; i <= steps; i++) {
    p.x = x + dx * i / steps;
    p.y = y + dy * i / steps;
    for (const other of targets) {
      const merge = collide(body, other, 0, dx / duration, dy / duration, activeThrow);
      if (merge) {
        targets.delete(other);
        onMerge?.(merge);
      }
    }
  }
}
