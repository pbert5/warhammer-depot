export type Point = { x: number; y: number };
export type Stage = { width: number; height: number; halfWidth: number; halfHeight: number };
export type FlightKind = 'banner' | 'roamer' | 'prop';

export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

export function catWidth(mean: number, sd: number) {
  if (sd === 0) return mean;
  const z = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  return clamp(Math.round(mean + sd * z), 44, 320);
}

// Coordinates are the center of the actual button in its fixed overlay, in CSS pixels.
export function flightPath(stage: Stage, kind: FlightKind, start?: Point, reverse = false, lane = 0.5) {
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
    ...point, kind, vertical, sign, pace,
    vx: vertical ? 0 : sign * pace, vy: vertical ? sign * pace : 0,
    phase: Math.random() * Math.PI * 2, frequency: 0.8 + Math.random() * 1.65,
    sway: banner ? 12 : 35 + Math.random() * 85,
    target: banner ? lane : 0.12 + Math.random() * 0.76,
    scroll: 0, airborne: 0, dizzy: 0, escaping: false, entered: Boolean(start)
  };
}

export type FlightPath = ReturnType<typeof flightPath>;

// The art faces right before mirroring. Balloon trails are drawn pointing down.
export function trailAngle(vx: number, vy: number, left: boolean, upright: boolean) {
  if (upright) return Math.atan2(vx, -vy);
  return left ? Math.atan2(-vy, -vx) : Math.atan2(vy, vx);
}

export function release(path: FlightPath, velocity: Point) {
  const speed = Math.hypot(velocity.x, velocity.y);
  const scale = Math.min(1, 1500 / Math.max(1, speed));
  path.vx = velocity.x * scale;
  path.vy = velocity.y * scale;
  path.dizzy = 0;
  path.airborne = speed > 100 ? 0.58 : 0.2;
  path.escaping = true;
  path.vertical = speed > 100 ? Math.abs(path.vy) > Math.abs(path.vx) : Math.random() < 0.5;
  path.sign = speed > 100 ? Math.sign(path.vertical ? path.vy : path.vx) : Math.random() < 0.5 ? -1 : 1;
  path.pace = 215 + Math.random() * 115;
  path.target = 0.2 + 0.6 * Math.random();
}

// Bend sideways around an approaching pointer or control. Stop dodging close to
// the sprite so that it is still easy to catch, even with a slow mouse.
function dodge(path: FlightPath, obstacle?: Point) {
  if (!obstacle) return 0;
  const dx = path.x - obstacle.x;
  const dy = path.y + path.scroll - obstacle.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 38 || distance > 165) return 0;
  return Math.sign((path.vertical ? dx : dy) || path.sign) * (165 - distance) * 1.35;
}

export function stepFlight(
  path: FlightPath, stage: Stage, seconds: number, cursor?: Point, control?: Point
) {
  const { width, height, halfWidth, halfHeight } = stage;
  path.scroll *= Math.exp(-seconds * 2.2);
  if (path.dizzy > 0) {
    // Coast on the impulse before steering again. Keep a little of a throw's arc.
    path.dizzy = Math.max(0, path.dizzy - seconds);
    const drag = Math.exp(-2.6 * seconds);
    path.vx *= drag;
    path.vy *= drag;
    if (path.airborne > 0) {
      path.airborne = Math.max(0, path.airborne - seconds);
      path.vy += 1100 * seconds;
    }
  } else if (path.airborne > 0) {
    path.airborne = Math.max(0, path.airborne - seconds);
    path.vy += 1100 * seconds;
    path.vx *= Math.exp(-0.75 * seconds);
  } else {
    path.phase += seconds * path.frequency;
    const { vertical, phase, sign, pace, sway, target } = path;
    const along = sign * pace * (1 + 0.16 * Math.cos(phase * 0.6));
    const extent = vertical ? width : height;
    const lateral = vertical ? path.x : path.y;
    const steer = path.kind === 'roamer' ? dodge(path, cursor) + dodge(path, control) : 0;
    const across = clamp((extent * target - lateral) * 0.55, -90, 90)
      + sway * Math.sin(phase) + steer;
    const blend = 1 - Math.exp(-seconds * 6);
    path.vx += ((vertical ? across : along) - path.vx) * blend;
    path.vy += ((vertical ? along : across) - path.vy) * blend;
  }
  path.x += path.vx * seconds;
  path.y += path.vy * seconds;
  // New arrivals start just beyond an edge. Once visible, leaving by any
  // edge ends the flight, even when a scroll pushes against its velocity.
  const outside = path.x < -halfWidth || path.x > width + halfWidth
    || path.y + path.scroll < -halfHeight || path.y + path.scroll > height + halfHeight;
  if (!outside) path.entered = true;
  return outside && path.entered;
}
