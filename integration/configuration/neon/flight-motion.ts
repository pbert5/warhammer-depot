import type { neonChoices } from '../schema';

export type Point = { x: number; y: number };
export type Stage = {
  width: number; height: number; halfWidth: number; halfHeight: number;
  offsetX?: number; offsetY?: number; radius?: number;
};
export type Impact = {
  from: Point;
  to: Point;
  angle: number;
  squash: number;
  duration: number;
  elapsed: number;
  dizzy: number;
};
export type WallContact = { speed: number; tangent: number; heat: number; axis: 'x' | 'y' };
export type BorderSettings = {
  borders: (typeof neonChoices.neonBorders)[number];
  borderSeconds: number;
  hitImmunity: boolean;
};

export const throwSpeed = 100;

// Soup increases inertia without changing the relative masses of two cats.
export const soupResponse = (percent: number) => 1 / (1 + percent / 50);
export const speedLimit = (path: FlightPath) => Math.min(1800 * path.response, path.splitSpeed);
export const openBorders: BorderSettings = { borders: 'none', borderSeconds: 0, hitImmunity: false };

export type FlightKind = 'banner' | 'roamer' | 'prop';

export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

export function launchDelay(every: number, jitter: number) {
  const drift = (Math.random() * 2 - 1) * jitter / 100;
  return Math.max(250, every * 1000 * (1 + drift));
}

// Each spot in a launch batch has its own cooldown. A group knocked off
// together returns in waves, and even the last departure waits a full roll.
export function roamerReturns(every: number, jitter: number, batch: number) {
  const pending = new Map<number, number>();
  return (enter: () => void) => {
    if (!every) return;
    const now = performance.now();
    const ahead = Array.from(pending.values()).sort((a, b) => a - b);
    const start = Math.max(now, ahead[ahead.length - batch] ?? now);
    const due = start + launchDelay(every, jitter);
    const timer = window.setTimeout(() => {
      pending.delete(timer);
      enter();
    }, due - now);
    pending.set(timer, due);
    return () => {
      clearTimeout(timer);
      pending.delete(timer);
    };
  };
}

export function catWidth(mean: number, sd: number) {
  if (sd === 0) return mean;
  const z = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  return clamp(Math.round(mean + sd * z), 44, 320);
}

// Coordinates are the center of the actual button in its fixed overlay, in CSS pixels.
export function flightPath(stage: Stage, kind: FlightKind, start?: Point, reverse = false, lane = 0.5, response = 1) {
  const banner = kind === 'banner';
  const vertical = !banner && Math.random() < 0.4;
  const sign = banner ? (reverse ? -1 : 1) : Math.random() < 0.5 ? -1 : 1;
  const span = vertical ? stage.height : stage.width;
  const edge = vertical ? stage.halfHeight : stage.halfWidth;
  const entry = sign === 1 ? -edge : span + edge;
  const cross = banner ? lane : 0.15 + 0.7 * Math.random();
  const point = start ?? (vertical
    ? { x: cross * stage.width, y: entry }
    : { x: entry, y: cross * stage.height });
  const pace = banner ? (span + 2 * edge) / 6.8
    : (kind === 'prop' ? 36 : 70) + Math.random() * (kind === 'prop' ? 42 : 95);
  return {
    ...point, stepX: point.x, stepY: point.y, kind, vertical, sign, pace,
    vx: vertical ? 0 : sign * pace * response, vy: vertical ? sign * pace * response : 0,
    phase: Math.random() * Math.PI * 2, frequency: 0.8 + Math.random() * 1.65,
    sway: banner ? 12 : 35 + Math.random() * 85,
    target: banner ? lane : 0.12 + Math.random() * 0.76,
    response, limitBoost: false,
    damping: 1, yeet: 0, airborne: 0, scrollRemaining: 0, scrollVy: 0, settle: 0, dizzy: 0, immunity: 0,
    rules: openBorders, id: Symbol(), borderAge: null as number | null, hotFrom: null as symbol | null,
    heat: 0, retainHeat: false, wallHits: 0,
    splitFamily: Symbol(), splitPair: null as symbol | null, splitSpeed: Infinity,
    // Subtract helper steering when orienting the sprite.
    assistX: 0, assistY: 0,
    contacts: new WeakSet<Point>(),
    impact: null as Impact | null, entered: Boolean(start)
  };
}

export type FlightPath = ReturnType<typeof flightPath>;

// The art faces right before mirroring. Balloon trails are drawn pointing down.
export function trailAngle(vx: number, vy: number, left: boolean, upright: boolean) {
  if (upright) return Math.atan2(vx, -vy);
  return left ? Math.atan2(-vy, -vx) : Math.atan2(vy, vx);
}

export function release(path: FlightPath, velocity: Point, mergedDuringDrag = false) {
  const speed = Math.hypot(velocity.x, velocity.y);
  const scale = path.response * Math.min(1, 1500 / Math.max(1, speed));
  path.vx = velocity.x * scale;
  path.vy = velocity.y * scale;
  path.assistX = path.assistY = 0;
  path.impact = null;
  path.immunity = 0;
  path.contacts = new WeakSet<Point>();
  path.dizzy = 0;
  path.scrollRemaining = path.scrollVy = 0;
  path.airborne = speed * scale > throwSpeed ? 0.46 : 0;
  path.yeet = path.airborne;
  path.settle = 1;
  // A follow-through can redirect a merge without refilling its heat or timer.
  if (mergedDuringDrag && path.yeet && path.hotFrom) return;
  path.splitSpeed = Infinity;
  path.splitPair = null;
  // A drop or another flick can't remove heat left over from a hit.
  if (path.retainHeat) return;
  path.borderAge = path.yeet && path.rules.borders !== 'none' ? 0 : null;
  // The original throw has no previous player, so any first hit qualifies.
  path.hotFrom = path.yeet && path.rules.borders === 'hot' ? path.id : null;
  path.heat = path.hotFrom ? 1 : 0;
  path.wallHits = 0;
  path.splitFamily = Symbol();
}

// Scroll moves the scene beneath the camera. Bound the outstanding distance
// so a restored page position cannot sweep a cat across the viewport.
export function scrollFlight(path: FlightPath, delta: number, scale = 0.5) {
  const limit = 200 * scale;
  path.scrollRemaining = clamp(path.scrollRemaining + delta * scale, -limit, limit);
}

// Bend sideways around an approaching pointer or control. Stop dodging close to
// the sprite so that it is still easy to catch, even with a slow mouse.
function dodge(path: FlightPath, obstacle?: Point) {
  if (!obstacle) return 0;
  const dx = path.x - obstacle.x;
  const dy = path.y - obstacle.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 38 || distance > 165) return 0;
  return Math.sign((path.vertical ? dx : dy) || path.sign) * (165 - distance) * 1.35;
}

// Reflect the cat's body, independently of the rotating trail or caption.
// If a collision is still animating, use its outgoing velocity at the wall.
function bounceAtEdges(path: FlightPath, stage: Stage, onWall?: (contact: WallContact) => void) {
  const { width, height, offsetX = 0, offsetY = 0, radius = 0 } = stage;
  const r = Math.min(radius, width / 2, height / 2);
  const x = path.x + offsetX;
  const y = path.y + offsetY;
  const left = x < r;
  const right = x > width - r;
  const top = y < r;
  const bottom = y > height - r;
  if (!left && !right && !top && !bottom) return;
  path.airborne = 0;
  if (path.impact) {
    path.vx = path.impact.to.x;
    path.vy = path.impact.to.y;
    path.dizzy = path.impact.dizzy;
    path.impact = null;
  }
  path.x = clamp(x, r, width - r) - offsetX;
  path.y = clamp(y, r, height - r) - offsetY;
  const reflectX = (left && path.vx < 0) || (right && path.vx > 0);
  const reflectY = (top && path.vy < 0) || (bottom && path.vy > 0);
  if (reflectX || reflectY) {
    path.assistX = path.assistY = 0;
    const axis = reflectX ? 'x' : 'y';
    onWall?.({
      speed: reflectX && reflectY ? Math.hypot(path.vx, path.vy)
        : reflectX ? Math.abs(path.vx) : Math.abs(path.vy),
      tangent: reflectX && reflectY ? 0 : Math.abs(reflectX ? path.vy : path.vx),
      heat: path.heat,
      axis
    });
    if (path.hotFrom) {
      path.vx *= path.heat;
      path.vy *= path.heat;
    }
  }
  if (reflectX) path.vx *= -1;
  if (reflectY) path.vy *= -1;
  // A cat that has resumed cruising must also steer away from the wall.
  if (path.vertical ? top || bottom : left || right) {
    path.sign = (path.vertical ? top : left) ? 1 : -1;
  } else {
    path.target = 0.5;
  }
  if (reflectX || reflectY) return reflectX ? 'x' : 'y';
}

// Fan out around the reflected heading. Keep even a grazing shot pointed
// inward, and rotate the hidden steering component along with its velocity.
function splitVelocities(path: FlightPath, axis: 'x' | 'y') {
  const normal = axis === 'x' ? path.vx : path.vy;
  const tangent = axis === 'x' ? path.vy : path.vx;
  const heading = Math.atan2(tangent, Math.abs(normal));
  const spread = Math.PI / 12;
  const center = clamp(heading, -Math.PI * 0.39, Math.PI * 0.39);
  const direction = Math.sign(normal) * (axis === 'x' ? 1 : -1);
  function turn(angle: number) {
    const delta = (angle - heading) * direction;
    const c = Math.cos(delta);
    const s = Math.sin(delta);
    return {
      vx: path.vx * c - path.vy * s, vy: path.vx * s + path.vy * c,
      assistX: path.assistX * c - path.assistY * s,
      assistY: path.assistX * s + path.assistY * c
    };
  }
  return [turn(center - spread), turn(center + spread)];
}

// Half the painted area means 1/√2 of each linear dimension.
export function splitAtWall(path: FlightPath, stage: Stage, axis: 'x' | 'y') {
  const radius = (stage.radius ?? 0) * Math.SQRT1_2;
  if (!path.hotFrom || radius < 6) return;
  // Both bodies start at the contact point. Their different headings create
  // the separation, without a one-frame sideways jump or a collision kick.
  const splitPair = Symbol();
  const splitSpeed = Math.min(speedLimit(path), Math.hypot(path.vx, path.vy));
  const [first, second] = splitVelocities(path, axis);
  const twin = { ...path, ...second, splitPair, splitSpeed, id: Symbol(), contacts: new WeakSet<Point>(),
    x: path.x + (stage.offsetX ?? 0), y: path.y + (stage.offsetY ?? 0) };
  return { first: { ...first, splitPair, splitSpeed }, twin };
}

function hasPartialHeat(path: FlightPath) {
  return path.hotFrom !== null && path.heat > 0 && path.heat < 1;
}

export function canSustainThrow(speed: number, heat: number) {
  return speed > throwSpeed || (speed === throwSpeed && heat > 0 && heat < 1);
}

// At zero damping the throw clock never expires. A slow outgoing velocity
// must still release the cat to its normal cruise, even after a handoff.
// Ignore transient zero velocity halfway through a reversing impact.
function finishSlowThrow(path: FlightPath) {
  if (!path.yeet || path.impact) return;
  if (canSustainThrow(Math.hypot(path.vx, path.vy), path.hotFrom ? path.heat : 0)) return;
  path.yeet = path.airborne = 0;
  path.dizzy = Math.min(path.dizzy, 0.15);
  path.settle = 1;
}

export function stepFlight(
  path: FlightPath, stage: Stage, seconds: number, cursor?: Point, control?: Point, realSeconds = seconds,
  onBounce?: (axis: 'x' | 'y', split: boolean) => void,
  onWall?: (contact: WallContact) => void
) {
  const { width, height, halfWidth, halfHeight } = stage;
  path.immunity = Math.max(0, path.immunity - seconds);
  path.settle = Math.max(0, path.settle - seconds);
  if (path.impact) {
    const hit = path.impact;
    hit.elapsed += seconds;
    const progress = Math.min(1, hit.elapsed / hit.duration);
    const blend = (1 - Math.cos(Math.PI * progress)) / 2;
    path.vx = hit.from.x + (hit.to.x - hit.from.x) * blend;
    path.vy = hit.from.y + (hit.to.y - hit.from.y) * blend;
    if (progress === 1) {
      path.impact = null;
      path.dizzy = hit.dizzy;
    }
  } else if (path.dizzy > 0 || path.airborne > 0 || path.yeet > 0) {
    // Only throws and their chain reactions use the damping control.
    // At zero, momentum persists without accumulating gravity or endless wobble.
    const elapsed = seconds * path.response * (path.yeet ? path.damping : 1);
    const drag = Math.exp(-elapsed * (path.dizzy > 0 ? 2.6 : 1.8));
    path.assistX *= drag;
    path.assistY *= drag;
    path.vx *= drag;
    path.vy *= drag;
    if (path.airborne > 0) path.vy += 1100 * elapsed;
    // Partial carriers coast until speed or the explicit border timer
    // releases them. The short impact animation does not set their range.
    if (!hasPartialHeat(path)) path.yeet = Math.max(0, path.yeet - elapsed);
    path.dizzy = Math.max(0, path.dizzy - seconds);
    path.airborne = Math.max(0, path.airborne - elapsed);
  } else {
    // Apply Soup to cruise speed as well as acceleration. Slow the sway
    // cycle with forward progress so the path keeps its natural shape.
    path.phase += seconds * path.frequency * path.response;
    const { vertical, phase, sign, pace, sway, target } = path;
    const along = sign * pace * path.response * (1 + 0.16 * Math.cos(phase * 0.6));
    const extent = vertical ? width : height;
    const lateral = vertical ? path.x : path.y;
    const steer = path.kind === 'roamer' && !path.settle ? dodge(path, cursor) + dodge(path, control) : 0;
    const across = path.response * (clamp((extent * target - lateral) * 0.55, -90, 90)
      + sway * Math.sin(phase) + steer);
    const blend = 1 - Math.exp(-seconds * 6 * path.response);
    path.assistX *= 1 - blend;
    path.assistY *= 1 - blend;
    path.vx += ((vertical ? across : along) - path.vx) * blend;
    path.vy += ((vertical ? along : across) - path.vy) * blend;
  }
  // Only the current throw inherits the cap. Normal cruising and future
  // throws use the scene's speed limit.
  if (!path.yeet) path.splitSpeed = Infinity;
  // Gravity and changing Soup mid-flight must respect the same ceiling as hits.
  const limit = speedLimit(path);
  const speed = Math.hypot(path.vx, path.vy);
  if (speed > limit) {
    const scale = limit / speed;
    path.vx *= scale;
    path.vy *= scale;
    path.assistX *= scale;
    path.assistY *= scale;
  }
  path.stepX = path.x;
  path.stepY = path.y;
  path.x += path.vx * seconds;
  // Shift the lane too, so steering and trail pitch see the same flight
  // as before the scroll. Camera motion is independent of the cat's speed.
  const shift = path.scrollRemaining * (1 - Math.exp(-4.2 * realSeconds));
  path.scrollRemaining -= shift;
  path.scrollVy = realSeconds ? shift / realSeconds : 0;
  path.stepY += shift;
  path.y += path.vy * seconds + shift;
  if (!path.vertical && height) path.target += shift / height;
  // Resume the original cruise speed from here, without homing back to the
  // old lane or dodging the pointer immediately after a drop.
  if (path.settle > 0) path.target = path.vertical ? path.x / width : path.y / height;
  finishSlowThrow(path);
  if (path.borderAge !== null) {
    const { borders, borderSeconds } = path.rules;
    path.borderAge += realSeconds;
    const expired = borderSeconds > 0 && path.borderAge >= borderSeconds;
    const hot = borders === 'hot';
    if (borders !== 'none' && !expired && (!hot || (path.hotFrom && (path.yeet || path.retainHeat)))) {
      const axis = bounceAtEdges(path, stage, onWall);
      if (!axis) return false;
      // A partial-heat reflection can take a fast incoming throw below
      // the cutoff. Check the outgoing speed before copying its state.
      finishSlowThrow(path);
      if (!hot || path.yeet) {
        const split = hot && ++path.wallHits === 2;
        if (split) path.wallHits = 0;
        onBounce?.(axis, split);
        return false;
      }
      // A slow carrier can cruise and rebound while waiting for another pass.
      if (path.retainHeat) return false;
    }
    path.borderAge = null;
    path.hotFrom = null;
    path.heat = 0;
    path.retainHeat = false;
  }
  // New arrivals start just beyond an edge. Once visible, leaving by any
  // edge ends the flight, even when a scroll pushes against its velocity.
  const outside = path.x < -halfWidth || path.x > width + halfWidth
    || path.y < -halfHeight || path.y > height + halfHeight;
  if (!outside) path.entered = true;
  return outside && path.entered;
}
