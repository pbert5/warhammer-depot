import type { Body } from './flight-collisions';
import { clamp, splitAtWall, stepFlight, throwSpeed, type FlightPath, type Point } from './flight-motion';
import { contactDistance } from './flight-shape';

const lookAhead = 2.5;
export const bankTurn = Math.PI / 144; // 1.25 degrees at reflection
export const turnRate = 0.24; // radians per second, about 0.23 degrees per frame at 60 Hz
const coast = 0.1;
const fadeDuration = 0.25;

export function steeringFade(time: number) {
  return clamp((time - coast) / fadeDuration, 0, 1);
}

type Leg = {
  start: number; end: number; x: number; y: number; vx: number; vy: number;
  travelled: number; orientation: number; radius: number; wallHits: number; airborne: number;
};

type Route = Leg[];
export type Forecasts = Map<Body, Route[]>;

function cruising(path: FlightPath) {
  return !path.yeet && !path.airborne && !path.dizzy && !path.impact;
}

// Use the live integrator for gravity, heat and border expiry. Keep the
// common path once and trace both halves of the next split independently.
function forecast(body: Body, from = 0): Route[] {
  const { path, offsetX, offsetY, held, rate, radius } = body;
  if (held || (cruising(path) && path.borderAge === null)) {
    return [[{
      start: from, end: lookAhead, x: path.x + offsetX, y: path.y + offsetY,
      vx: held ? 0 : path.vx * rate, vy: held ? 0 : path.vy * rate,
      travelled: 0, orientation: 1, radius, wallHits: path.wallHits, airborne: 0
    }]];
  }
  const routes: Route[] = [];
  function trace(p: FlightPath, radius: number, start: number, travelled: number, orientation: number) {
    const stage = { ...body.stage, radius, offsetX: 0, offsetY: 0 };
    const r = Math.min(radius, stage.width / 2, stage.height / 2);
    const legs: Route = [];
    routes.push(legs);
    let reflections = 0;
    let splitAxis: 'x' | 'y' | undefined;
    function rebound(axis: 'x' | 'y', splits: boolean) {
      reflections++;
      if (splits && body.canSplit !== false) splitAxis = axis;
    }

    while (start < lookAhead && reflections <= 2) {
      const { x, y, vx, vy, wallHits, airborne } = p;
      let seconds = lookAhead - start;
      // Straight shots need one step per leg. Use coarser samples for
      // hypothetical follow-ups, which are re-evaluated after the real hit.
      if (cruising(p)) seconds = Math.min(seconds, 1 / 20);
      else if (p.impact || !p.yeet) seconds = Math.min(seconds, 1 / (from ? 40 : 120));
      else if (p.damping || p.scrollRemaining) {
        seconds = Math.min(seconds, 1 / Math.max(20, (from ? 40 : 120) * p.damping * p.response));
      }
      if (p.borderAge !== null) {
        // Step just across the edge so the integrator reflects at the body radius.
        const tx = vx ? ((vx > 0 ? stage.width - r : r) - x) / (vx * rate) : Infinity;
        const ty = vy ? ((vy > 0 ? stage.height - r : r) - y) / (vy * rate) : Infinity;
        seconds = Math.min(seconds, Math.max(1 / 240, Math.min(tx, ty) + 1e-6));
      }
      const previous = reflections;
      const exited = stepFlight(p, stage, seconds * rate, undefined, undefined, seconds, rebound);
      const dx = p.x - x;
      const dy = p.y - y;
      legs.push({ start, end: start + seconds, x, y, vx: dx / seconds, vy: dy / seconds,
        travelled, orientation, radius, wallHits, airborne });
      if (exited || (cruising(p) && !cruising(path))) break;
      // One reflected axis reverses the turn. At a corner both axes flip.
      if (reflections !== previous && (vx * p.vx < 0) !== (vy * p.vy < 0)) orientation *= -1;
      travelled += Math.hypot(dx, dy);
      start += seconds;
      if (!splitAxis) continue;
      const parts = splitAtWall(p, stage, splitAxis);
      splitAxis = undefined;
      if (!parts) continue;
      if (radius === body.radius) {
        const half = radius * Math.SQRT1_2;
        trace({ ...p, ...parts.first }, half, start, travelled, orientation);
        trace(parts.twin, half, start, travelled, orientation);
      }
      break;
    }
  }
  trace({ ...path, x: path.x + offsetX, y: path.y + offsetY,
    impact: path.impact && { ...path.impact } }, radius, from, 0, 1);
  return routes;
}

function onStage(body: Body, leg: Leg, time: number) {
  const x = leg.x + leg.vx * (time - leg.start);
  const y = leg.y + leg.vy * (time - leg.start);
  return x > -leg.radius && x < body.stage.width + leg.radius
    && y > -leg.radius && y < body.stage.height + leg.radius;
}

// Walk the two timelines together, including any bounce by the target.
function approach(body: Body, shot: Route, other: Body, target: Route, wall: boolean, before: number, from = 0) {
  const immuneUntil = body.path.rules.hitImmunity
    ? Math.max(from + body.path.immunity, other.held ? 0 : other.path.immunity) : 0;
  let i = 0;
  let j = 0;
  let closing = false;
  while (i < shot.length && j < target.length) {
    const a = shot[i];
    const b = target[j];
    const start = Math.max(a.start, b.start);
    if (start >= before) break;
    if (a.end <= b.end) i++;
    if (b.end <= a.end) j++;
    if (start >= Math.min(a.end, b.end)) continue;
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
    if (time < immuneUntil || time >= before || !onStage(body, a, time) || !onStage(other, b, time)) continue;
    const side = dy * rx - dx * ry;
    const gap = along <= 0 ? Math.hypot(dx, dy) : Math.abs(side) / Math.hypot(rx, ry);
    const reach = a.radius + b.radius;
    const travel = a.travelled + Math.hypot(a.vx, a.vy) * (time - a.start);
    const budget = Math.min(0.085, (time - from) * turnRate / 2) + (wall ? bankTurn : 0);
    if (gap > reach + travel * budget) continue;
    const miss = Math.max(0, gap - reach * 0.75);
    const angle = a.orientation * Math.sign(side) * Math.atan2(miss, travel);
    return { a, b, other, time, angle, reach, travel, budget, offset: Math.sign(side) * gap };
  }
}

type Aim = NonNullable<ReturnType<typeof approach>>;

// Read the painted outline but keep motion, callbacks and contacts private.
function probe(body: Body, leg: Leg, time: number): Body {
  const { path } = body;
  const borderAge = path.borderAge === null ? null : path.borderAge + time;
  const expired = borderAge !== null && path.rules.borderSeconds > 0 && borderAge >= path.rules.borderSeconds;
  return {
    stage: body.stage, radius: leg.radius, mass: body.mass, shape: body.shape,
    held: body.held, rate: 1, offsetX: 0, offsetY: 0, canSplit: body.canSplit, catSprite: body.catSprite,
    path: {
      ...path, x: leg.x + leg.vx * (time - leg.start), y: leg.y + leg.vy * (time - leg.start),
      vx: leg.vx, vy: leg.vy, airborne: leg.airborne, wallHits: leg.wallHits, borderAge: expired ? null : borderAge,
      hotFrom: expired ? null : path.hotFrom, heat: expired ? 0 : path.heat,
      immunity: Math.max(0, path.immunity - time), impact: null, contacts: new WeakSet<Point>(),
      scrollVy: 0, splitPair: null
    }
  };
}

type Target = { body: Body; routes: Route[] };
type ResolveHit = (a: Body, b: Body) => void;
type Plan = { first: symbol; next?: symbol; side?: number; remaining: number; time: number };
const plans = new WeakMap<FlightPath, Plan>();

// Keep the preferred point of contact stable for a few frames. Recompute the
// steering itself every frame and replan immediately after a bank or retarget.
function lineUpNext(body: Body, aim: Aim, targets: Target[], resolve: ResolveHit, elapsed: number, wall: boolean) {
  const { a, b, other, offset, reach, travel, time, budget } = aim;
  if (time < 0.25 || targets.length < 2 || a.radius !== body.radius || b.radius !== other.radius) return;
  let plan = plans.get(body.path);
  const next = plan?.next;
  if (!plan || wall || plan.first !== other.path.id || plan.remaining <= elapsed
    || Math.abs(plan.time - time) > 0.12 || (next && !targets.some(target => target.body.path.id === next))) {
    plan = { first: other.path.id, remaining: 0.08, time };
    selectContact(body, aim, targets, resolve, plan);
    plans.set(body.path, plan);
  } else {
    plan.remaining -= elapsed;
  }
  if (plan.side === undefined) return;
  const shift = offset - plan.side * reach;
  if (Math.abs(shift) > travel * budget) return;
  // Allow for the unsteered end of the throw and half of the linear fade.
  // Otherwise a planned glancing hit can land on the flat face of the cat.
  const active = wall ? 1 : Math.max(0.55, 1 - (coast + fadeDuration / 2) / time);
  aim.angle = a.orientation * Math.atan2(shift, travel * active);
}

// Moving the point of impact by a few pixels can send either cat toward
// another target. Compare both outgoing trajectories for each contact.
function selectContact(body: Body, aim: Aim, targets: Target[], resolve: ResolveHit, plan: Plan) {
  const { a, b, other, offset, reach, travel, time, budget } = aim;
  const rx = a.vx - b.vx;
  const ry = a.vy - b.vy;
  const speed = Math.hypot(rx, ry);
  const ux = rx / speed;
  const uy = ry / speed;
  const outline = body.shape && other.shape && contactDistance(body.shape, other.shape, ux, uy);
  let bestScore = Infinity;
  const natural = clamp(offset / reach, -0.75, 0.75);
  for (const side of new Set([natural, 0, -0.2, 0.2, -0.4, 0.4, -0.6, 0.6, -0.75, 0.75])) {
    const shift = offset - side * reach;
    if (Math.abs(shift) > travel * budget) continue;
    const across = side * reach;
    // Allow one substep of penetration for the painted contact test.
    const forward = outline ? outline(across) - Math.min(speed / 240, reach * 0.06)
      : Math.sqrt(1 - side * side) * reach - 0.01;
    if (forward <= 0) continue;
    const hitTime = time - forward / speed;
    if (hitTime <= 0) continue;
    const striker = probe(body, a, hitTime);
    const struck = probe(other, b, hitTime);
    striker.path.x = struck.path.x - ux * forward + uy * across;
    striker.path.y = struck.path.y - uy * forward - ux * across;
    resolve(striker, struck);
    for (const outgoing of [striker, struck]) {
      const velocity = outgoing.path.impact?.to;
      if (!velocity || Math.hypot(velocity.x, velocity.y) <= throwSpeed) continue;
      const routes = forecast(outgoing, hitTime);
      for (const next of targets) {
        if (next.body === other) continue;
        for (const route of routes) {
          for (const target of next.routes) {
            const follow = approach(outgoing, route, next.body, target, false, lookAhead, hitTime);
            if (!follow) continue;
            // Prefer solid follow-ups with little change to the user's throw.
            const score = Math.abs(follow.offset) / follow.reach
              + (follow.time - hitTime) * 0.25 + Math.abs(shift) / reach * 0.3;
            if (score >= bestScore) continue;
            bestScore = score;
            plan.side = side;
            plan.next = next.body.path.id;
          }
        }
      }
    }
  }
}

export function predictContact(body: Body, peers: Body[], elapsed: number, wall: boolean, paths: Forecasts, resolve: ResolveHit) {
  if (!peers.length) return;
  function routes(flight: Body) {
    if (!paths.has(flight)) paths.set(flight, forecast(flight));
    return paths.get(flight)!;
  }

  const targets = peers.map(other => ({ body: other, routes: routes(other) }));
  let best: Aim | undefined;
  for (const shot of routes(body)) {
    let first: Aim | undefined;
    for (const target of targets) {
      for (const route of target.routes) {
        const hit = approach(body, shot, target.body, route, wall, first?.time ?? lookAhead);
        if (hit) first = hit;
      }
    }
    if (!first) continue;
    if (first.a.radius === body.radius) {
      lineUpNext(body, first, targets, resolve, elapsed, wall);
      return first;
    }
    // The halves share the incoming heading. If a small turn serves both
    // targets, aim between their corrections until they can steer separately.
    if (best && first.other !== best.other) {
      const angle = (best.angle + first.angle) / 2;
      if ([first, best].every(hit => Math.abs(angle - hit.angle) * hit.travel < hit.reach * 0.25)) {
        return { time: Math.min(first.time, best.time), angle };
      }
    }
    if (!best || first.time < best.time) best = first;
  }
  return best;
}
