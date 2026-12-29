import { clamp, type FlightPath, type Point, type Stage } from './flight-motion';

export type Body = {
  path: FlightPath;
  stage: Stage;
  radius: number;
  offsetX: number;
  offsetY: number;
  held: boolean;
  rate: number;
};

// A sliver of trail can show before the actual sprite enters. Don't knock a
// new arrival straight back off the edge before the user has a chance to see it.
function inPlay({ path, stage, offsetX, offsetY, held }: Body) {
  const x = path.x + offsetX;
  const y = path.y + offsetY;
  return held || (path.entered && x >= 0 && x <= stage.width && y >= 0 && y <= stage.height);
}

function impact(body: Body, vx: number, vy: number, dx: number, dy: number, duration: number) {
  const path = body.path;
  const impulse = Math.hypot(dx, dy);
  const scale = Math.min(1, 1800 / Math.max(1, Math.hypot(vx + dx, vy + dy)));
  const to = { x: (vx + dx) * scale, y: (vy + dy) * scale };
  path.impact = {
    from: { x: vx, y: vy }, to, duration, elapsed: 0,
    angle: Math.atan2(dy, dx), squash: clamp(impulse / 1700, 0.08, 0.25),
    // A heavier cat receives less change in velocity from the same hit.
    dizzy: impulse < 80 ? 0 : clamp(0.55 + impulse / 1500, 0.55, 1.2)
  };
  path.immunity = duration + 0.48;
  path.airborne = Math.min(path.airborne, 0.18);
  path.drift = 0;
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
  if (a.held || b.held || p.settle || q.settle || p.dizzy || q.dizzy) return;
  const vx = p.vx * a.rate - q.vx * b.rate;
  const vy = p.vy * a.rate - q.vy * b.rate;
  const speed = Math.hypot(vx, vy);
  if (!speed) return;
  const ahead = (dx * vx + dy * vy) / speed;
  const side = (dy * vx - dx * vy) / speed;
  const gap = a.radius + b.radius + 20;
  if (ahead <= 0 || ahead > gap + speed * 0.6 || Math.abs(side) >= gap) return;
  const turn = (Math.sign(side) || 1) * 110 * dt * (1 - Math.abs(side) / gap) / speed;
  p.vx += vy * turn;
  p.vy -= vx * turn;
  q.vx -= vy * turn;
  q.vy += vx * turn;
}

export function collide(a: Body, b: Body, dt = 0, paddleX = 0, paddleY = 0) {
  const p = a.path;
  const q = b.path;
  if (!a.radius || !b.radius || (a.held && b.held) || (!a.held && p.immunity) || (!b.held && q.immunity)
    || !inPlay(a) || !inPlay(b)) return;
  const dx = q.x + b.offsetX - p.x - a.offsetX;
  const dy = q.y + b.offsetY - p.y - a.offsetY;
  const distance = Math.hypot(dx, dy);
  const overlap = a.radius + b.radius - distance;
  if (overlap <= 0) {
    if (dt) avoid(a, b, dx, dy, dt);
    return;
  }

  const ax = a.held ? paddleX : p.vx * a.rate;
  const ay = a.held ? paddleY : p.vy * a.rate;
  const bx = b.held ? 0 : q.vx * b.rate;
  const by = b.held ? 0 : q.vy * b.rate;
  const relative = distance ? 0 : Math.hypot(ax - bx, ay - by);
  const nx = distance ? dx / distance : relative ? (ax - bx) / relative : 1;
  const ny = distance ? dy / distance : relative ? (ay - by) / relative : 0;
  // Mass scales with size. The grabbed paddle has infinite mass.
  const invA = a.held ? 0 : 1 / (a.radius * a.radius);
  const invB = b.held ? 0 : 1 / (b.radius * b.radius);
  const shareA = invA / (invA + invB);
  const shareB = 1 - shareA;
  // A pair can overlap deeply when hit immunity expires. Spread the correction
  // over simulation steps, keeping pointer sweeps in direct contact.
  const correction = dt ? Math.min(overlap, 360 * dt) : overlap;
  p.x -= nx * correction * shareA;
  p.y -= ny * correction * shareA;
  q.x += nx * correction * shareB;
  q.y += ny * correction * shareB;

  const closing = (ax - bx) * nx + (ay - by) * ny;
  if (closing <= 0) return;
  // Spend a few frames compressing and releasing, less time for fast hits.
  const duration = clamp(Math.min(a.radius, b.radius) * 0.95 / closing, 0.035, 0.105);
  const impulse = closing * 1.88;
  if (!a.held) impact(a, ax, ay, -impulse * shareA * nx, -impulse * shareA * ny, duration);
  if (!b.held) impact(b, bx, by, impulse * shareB * nx, impulse * shareB * ny, duration);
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
  const duration = Math.max(distance / 950, clamp(seconds, 0.008, 0.08));
  p.entered = true;
  for (let i = 1; i <= steps; i++) {
    p.x = x + dx * i / steps;
    p.y = y + dy * i / steps;
    for (const other of peers) {
      if (body !== other) collide(body, other, 0, dx / duration, dy / duration);
    }
  }
}
