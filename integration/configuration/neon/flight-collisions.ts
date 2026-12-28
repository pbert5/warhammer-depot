import { clamp, type FlightPath, type Point, type Stage } from './flight-motion';

export type Body = {
  path: FlightPath;
  stage: Stage;
  radius: number;
  offsetX: number;
  arm: Point;
  held: boolean;
  rate: number;
};

// A sliver of trail can show before the actual sprite enters. Don't knock a
// new arrival straight back off the edge before the user has a chance to see it.
function inPlay({ path, stage, offsetX, held }: Body) {
  const x = path.x + offsetX;
  const y = path.y + path.scroll;
  return held || (path.entered && x >= 0 && x <= stage.width && y >= 0 && y <= stage.height);
}

function rebound(path: FlightPath, vx: number, vy: number, impact: number) {
  const scale = Math.min(1, 1800 / Math.max(1, Math.hypot(vx, vy)));
  path.vx = vx * scale;
  path.vy = vy * scale;
  path.dizzy = clamp(0.72 + impact / 1600, 0.72, 1.25);
  path.airborne = Math.min(path.airborne, 0.18);
  path.vertical = Math.abs(vy) > Math.abs(vx);
  path.sign = Math.sign(path.vertical ? vy : vx) || path.sign;
}

// Contact normal points from a to b. A grab has infinite mass, so the pointer
// can strike or block a free cat without being displaced by the reaction.
export function collide(a: Body, b: Body, paddleX = 0, paddleY = 0) {
  const p = a.path;
  const q = b.path;
  if ((a.held && b.held) || !inPlay(a) || !inPlay(b)) return;
  const dx = q.x + b.offsetX - p.x - a.offsetX;
  const dy = q.y + q.scroll - p.y - p.scroll;
  const ax = a.held ? paddleX : p.vx * a.rate;
  const ay = a.held ? paddleY : p.vy * a.rate;
  const bx = b.held ? 0 : q.vx * b.rate;
  const by = b.held ? 0 : q.vy * b.rate;
  const distance = Math.hypot(dx, dy);
  const relative = distance ? 0 : Math.hypot(ax - bx, ay - by);
  const nx = distance ? dx / distance : relative ? (ax - bx) / relative : 1;
  const ny = distance ? dy / distance : relative ? (ay - by) / relative : 0;
  // Project each rounded sprite onto the contact normal. Long trails can
  // touch end-on without giving the cat a huge hitbox on either side.
  const span = a.radius + b.radius
    + Math.abs(a.arm.x * nx + a.arm.y * ny) + Math.abs(b.arm.x * nx + b.arm.y * ny);
  if (distance >= span) return;

  // Mass scales with visible area. Split penetration by inverse mass, even
  // when the cats are already separating (no second kick on the way out).
  const invA = a.held ? 0 : 1 / (a.radius * a.radius);
  const invB = b.held ? 0 : 1 / (b.radius * b.radius);
  const shareA = invA / (invA + invB);
  const shareB = 1 - shareA;
  const overlap = span - distance;
  p.x -= nx * overlap * shareA;
  p.y -= ny * overlap * shareA;
  q.x += nx * overlap * shareB;
  q.y += ny * overlap * shareB;

  const closing = (ax - bx) * nx + (ay - by) * ny;
  if (closing <= 0) return;
  // Restitution 0.88 along the normal. Glancing hits keep tangential speed.
  const impulse = closing * 1.88;
  if (!a.held) rebound(p, ax - impulse * shareA * nx, ay - impulse * shareA * ny, closing);
  if (!b.held) rebound(q, bx + impulse * shareB * nx, by + impulse * shareB * ny, closing);
}

// A single coalesced pointer event can cross the whole viewport between frames.
// Sweep the actual clamped drag, including the final motion before pointerup.
export function sweepGrab(body: Body, peers: Iterable<Body>, to: Point, seconds: number) {
  const p = body.path;
  const x = p.x;
  const y = p.y + p.scroll;
  const dx = to.x - x;
  const dy = to.y - y;
  const distance = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(distance / 8));
  const duration = Math.max(distance / 950, clamp(seconds, 0.008, 0.08));
  p.scroll = 0;
  p.entered = true;
  for (let i = 1; i <= steps; i++) {
    p.x = x + dx * i / steps;
    p.y = y + dy * i / steps;
    for (const other of peers) {
      if (body !== other) collide(body, other, dx / duration, dy / duration);
    }
  }
}
