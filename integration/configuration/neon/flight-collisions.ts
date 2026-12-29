import { shapeContact, type FlightShape } from './flight-shape';
import { clamp, speedLimit, throwSpeed, type FlightPath, type Point, type Stage } from './flight-motion';

export type Body = {
  path: FlightPath;
  stage: Stage;
  radius: number;
  mass: number;
  shape?: FlightShape;
  offsetX: number;
  offsetY: number;
  held: boolean;
  rate: number;
};

// A spawning cat is fair game as soon as its body (not just its trail) appears.
function inPlay({ path, stage, offsetX, offsetY, radius, held }: Body) {
  const x = path.x + offsetX;
  const y = path.y + offsetY;
  return held || (path.entered && x > -radius && x < stage.width + radius
    && y > -radius && y < stage.height + radius);
}

const chainSpeed = 220;

function blockedPass(p: FlightPath, q: FlightPath) {
  // Split siblings can collide, but can't cancel the heat they just inherited.
  return p.hotFrom === q.id || q.hotFrom === p.id
    || (p.hotFrom !== null && q.hotFrom !== null && p.splitFamily === q.splitFamily);
}

// Aim at one approaching body, using relative motion to predict a near miss.
// Turn gradually without adding speed or changing the physical hit area.
export function assistFlight(body: Body, peers: Iterable<Body>, dt: number, wall = false) {
  const p = body.path;
  if (body.held || !body.radius || p.impact || !(p.yeet || p.airborne || p.dizzy) || Math.hypot(p.vx, p.vy) < (wall ? throwSpeed : chainSpeed)) return;
  const bounce = p.dizzy > 0 || (p.yeet > 0 && !p.airborne);
  const maxTurn = Math.PI / 90;
  const speed = Math.hypot(p.vx, p.vy);
  let soonest = wall ? Infinity : bounce ? 0.32 : 0.24;
  let turn = 0;
  for (const other of peers) {
    if (other === body || !other.radius || !inPlay(other)) continue;
    const q = other.path;
    if (blockedPass(p, q)) continue;
    const dx = q.x + other.offsetX - p.x - body.offsetX;
    const dy = q.y + other.offsetY - p.y - body.offsetY;
    if (dx * p.vx + dy * p.vy <= 0) continue;
    const vx = p.vx - (other.held ? 0 : q.vx * other.rate);
    const vy = p.vy - (other.held ? 0 : q.vy * other.rate);
    const relativeSpeed = Math.hypot(vx, vy);
    if (!relativeSpeed) continue;
    const ahead = (dx * vx + dy * vy) / relativeSpeed;
    const time = ahead / relativeSpeed;
    if (time <= 0 || time >= soonest) continue;
    const side = (dy * vx - dx * vy) / relativeSpeed;
    const reach = body.radius + other.radius;
    const travel = speed * time;
    if (wall) {
      // Only target near misses on this leg, before another wall intervenes.
      const x = p.x + body.offsetX + time * p.vx;
      const y = p.y + body.offsetY + time * p.vy;
      if (x < 0 || x > body.stage.width || y < 0 || y > body.stage.height
        || Math.abs(side) > reach + travel * Math.sin(maxTurn)) continue;
    } else if (Math.abs(side) > reach + (bounce ? 44 : 22)) continue;
    soonest = time;
    const miss = Math.max(0, Math.abs(side) - reach * 0.65);
    turn = Math.sign(side) * Math.min(Math.atan2(miss, wall ? travel : ahead), wall ? maxTurn : dt * (bounce ? 3 : 1.6));
  }
  if (wall && soonest === Infinity) {
    // No plausible target. Break parallel loops without changing speed.
    const jitter = Math.random() - 0.5;
    turn = (jitter < 0 ? -1 : 1) * maxTurn * (0.25 + 1.5 * Math.abs(jitter));
  }
  if (!turn) return;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  let vx = p.vx * c - p.vy * s;
  let vy = p.vx * s + p.vy * c;
  if (wall) {
    const x = p.x + body.offsetX;
    const y = p.y + body.offsetY;
    if (x <= body.radius || x >= body.stage.width - body.radius) vx = Math.sign(p.vx) * Math.abs(vx);
    if (y <= body.radius || y >= body.stage.height - body.radius) vy = Math.sign(p.vy) * Math.abs(vy);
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

function impact(body: Body, vx: number, vy: number, dx: number, dy: number, duration: number, thrown: boolean) {
  const path = body.path;
  const impulse = Math.hypot(dx, dy);
  const to = { x: vx + dx, y: vy + dy };
  path.assistX = path.assistY = 0;
  path.impact = {
    from: { x: vx, y: vy }, to, duration, elapsed: 0,
    angle: Math.atan2(dy, dx), squash: clamp(impulse / 1700, 0.08, 0.25),
    // A heavier cat receives less change in velocity from the same hit.
    dizzy: impulse < 80 ? 0 : clamp(0.55 + impulse / 1500, 0.55, 1.2)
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
function passBorders(a: Body, b: Body) {
  const p = a.path;
  const q = b.path;
  if (p.rules.borders === 'hard') {
    const age = p.borderAge ?? q.borderAge;
    p.borderAge ??= age;
    q.borderAge ??= age;
    return;
  }
  if (p.rules.borders !== 'hot') return;
  // Don't count another contact with the same recipient while they still
  // carry this cat's heat, or let the recipient send it straight back.
  if (blockedPass(p, q)) return;
  const fromP = p.hotFrom !== null;
  const fromQ = q.hotFrom !== null;
  if (!fromP && !fromQ) return;
  // Count whole smaller cats per larger cat. A 10:3 pairing trades thirds.
  const parts = Math.floor(Math.max(a.mass, b.mass) / Math.min(a.mass, b.mass));
  const shareP = a.mass > b.mass ? 1 / parts : 1;
  const shareQ = b.mass > a.mass ? 1 / parts : 1;
  if (fromP && fromQ) {
    cool(p, shareP);
    cool(q, shareQ);
  } else if (fromP || fromQ) {
    const [sender, receiver] = fromP ? [p, q] : [q, p];
    const cost = fromP ? shareP : shareQ;
    const gain = fromP ? shareQ : shareP;
    receiver.heat = Math.min(1, receiver.heat + gain * Math.min(1, sender.heat / cost));
    receiver.wallHits = 0;
    receiver.hotFrom = sender.id;
    receiver.splitFamily = Symbol();
    receiver.borderAge = sender.borderAge;
    cool(sender, cost);
  }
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

  // Common camera movement cancels out. It can still carry a cat into
  // a stationary one held by the player.
  const relativeScroll = (a.held ? 0 : p.scrollVy) - (b.held ? 0 : q.scrollVy);
  const closing = (ax - bx) * nx + (ay - by + relativeScroll) * ny;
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
  const impulse = Math.min(closing * (2 - 0.12 * damping),
    impulseLimit(ax, ay, -nx, -ny, shareA, limitA), impulseLimit(bx, by, nx, ny, shareB, limitB));
  if (!impulse) return;
  passBorders(a, b);
  p.contacts.add(q);
  q.contacts.add(p);
  if (!a.held) impact(a, ax, ay, -impulse * shareA * nx, -impulse * shareA * ny, duration, thrown);
  if (!b.held) impact(b, bx, by, impulse * shareB * nx, impulse * shareB * ny, duration, thrown);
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
