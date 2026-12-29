import type { Point } from './flight-motion';

export type Circle = Point & { radius: number };
type ArtKind = 'cat' | 'balloon' | 'prop';

// Centers measured in the source artwork. Most hanging cats have 14 pixels
// below their chest. These variants add a trailing rainbow, a beam or props.
const balloonCenters: Record<string, [number, number]> = {
  super: [16, 37], clover: [21, 41], starry: [24, 45], ufo: [26, 38],
  cupid: [22, 42], vampire: [28, 39], 'honey-bee': [22, 42], mighty: [21, 44],
  lumberjack: [19, 38], burger: [19, 37], disco: [29, 53], multi: [29, 53],
  snowflake: [22, 49], fishbowl: [20, 44]
};

function anchor(kind: ArtKind, id: string, w: number, h: number): Circle {
  if (kind === 'balloon') {
    const name = id.split('-nyan-balloon')[0];
    if (id === 'disco-nyan-balloon--still') return { x: 21, y: 45, radius: 10 };
    const [x, y] = w === 83 && h === 83
      ? [45, name === 'multi' ? 62 : 54]
      : balloonCenters[name] ?? [w - 10, h - 14];
    return { x, y, radius: 10 };
  }
  if (kind === 'prop') return { x: w / 2, y: h / 2, radius: Math.min(w, h) * 0.4 };
  // The standalone rainbow and palette have no cat to collide with.
  if (id === 'nyan-cat--x7' || id === 'nyan-cat--x8') return { x: w / 2, y: h / 2, radius: 0 };
  if (id.includes('--dot')) return { x: w - 5, y: h / 2, radius: 3.5 };
  if (w === h || (w === 119 && h === 70) || (w === 128 && h === 72) || (w === 96 && h === 54)) {
    return { x: w / 2 + 3, y: h / 2, radius: 11 };
  }
  // Normal, still and long-trail sprites share the same 26 × 20 body.
  // Extra width is behind the cat, extra height is usually a hat.
  const name = id.split('--')[0];
  const x = Math.min(w - 12, w >= 400 ? 392 : w >= 160 ? 150 : 38);
  const y = ['biker', 'demonic', 'ice'].includes(name) ? 10.5 : h - (h === 20 ? 10 : 10.5);
  return { x, y, radius: 11 };
}

// Object-fit: contain centers the actual image within the button. Only the
// cat makes contact. The entire button (including its trail) remains draggable.
export function flightCircle(kind: ArtKind, id: string, w: number, h: number, width: number, height: number): Circle {
  if (!w || !h) return { x: 0, y: 0, radius: Math.max(1, Math.min(width, height) * 0.4) };
  const source = anchor(kind, id, w, h);
  const scale = Math.min(width / w, height / h);
  return { x: (source.x - w / 2) * scale, y: (source.y - h / 2) * scale, radius: source.radius * scale };
}

export function orientCenter(local: Circle, angle: number, flipped: boolean) {
  const x = flipped ? -local.x : local.x;
  return {
    x: x * Math.cos(angle) - local.y * Math.sin(angle),
    y: x * Math.sin(angle) + local.y * Math.cos(angle)
  };
}

// Sample a single frame per asset. An animated trail or a blinking eye
// shouldn't change the mass mid-flight. Transparent padding weighs nothing.
type Run = Point & { half: number };
type Pixels = { area: number; runs: Run[] };
const coloredPixels = new Map<string, Pixels>();

function samplePixels(image: HTMLImageElement) {
  const key = image.currentSrc || image.src;
  const cached = coloredPixels.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  const { naturalWidth: w, naturalHeight: h } = image;
  canvas.width = w;
  canvas.height = h;
  const runs: Run[] = [];
  let alpha = 0;
  try {
    const context = canvas.getContext('2d');
    if (context) {
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, w, h);
      for (let y = 0; y < h; y++) {
        let start = -1;
        for (let x = 0; x <= w; x++) {
          const opacity = x < w ? data[(y * w + x) * 4 + 3] : 0;
          alpha += opacity;
          if (opacity && start === -1) start = x;
          if (!opacity && start !== -1) {
            runs.push({ x: (start + x) / 2, y: y + 0.5, half: (x - start) / 2 });
            start = -1;
          }
        }
      }
    }
  } catch {
    // A restricted canvas can still display the image.
  }
  const pixels = { area: alpha / 255, runs };
  coloredPixels.set(key, pixels);
  return pixels;
}

export function flightMass(image: HTMLImageElement | null, width: number, height: number, radius: number) {
  // Models and artwork that hasn't decoded yet use the contact disk.
  const disk = Math.PI * radius * radius;
  if (!image?.naturalWidth || !image.naturalHeight) return disk;
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  return samplePixels(image).area * scale * scale || disk;
}

export type FlightShape = {
  runs: Run[];
  scale: number;
  size: number;
  reach: number;
  c: number;
  s: number;
  flip: number;
};

export function flightShape(image: HTMLImageElement | null, kind: ArtKind, id: string,
  width: number, height: number): FlightShape | undefined {
  if (!image?.naturalWidth || !image.naturalHeight) return;
  const { naturalWidth: w, naturalHeight: h } = image;
  const body = anchor(kind, id, w, h);
  if (!body.radius) return;
  // Cut the body out of the source frame before any rotation or mirroring.
  const rx = kind === 'prop' ? w / 2 : kind === 'balloon' ? 10 : Math.round(body.radius * 13 / 11);
  const ry = kind === 'prop' ? h / 2 : Math.min(10, body.radius);
  const runs: Run[] = [];
  let reach = 0;
  for (const row of samplePixels(image).runs) {
    const y = row.y - body.y;
    if (Math.abs(y) >= ry) continue;
    const left = Math.max(-rx, row.x - body.x - row.half);
    const right = Math.min(rx, row.x - body.x + row.half);
    if (right <= left) continue;
    runs.push({ x: (left + right) / 2, y, half: (right - left) / 2 });
    reach = Math.max(reach, Math.hypot(Math.max(-left, right), Math.abs(y) + 0.5));
  }
  if (!runs.length) return;
  const scale = Math.min(width / w, height / h);
  return { runs, scale, size: scale, reach, c: 1, s: 0, flip: 1 };
}

export function orientShape(shape: FlightShape | undefined, angle: number, flipped: boolean, factor = 1) {
  if (!shape) return;
  shape.c = Math.cos(angle);
  shape.s = Math.sin(angle);
  shape.flip = flipped ? -1 : 1;
  shape.size = shape.scale * factor;
}

// Furthest painted edge along a world-space axis, relative to the cat's anchor.
function support(shape: FlightShape, x: number, y: number) {
  const u = (x * shape.c + y * shape.s) * shape.flip;
  const v = y * shape.c - x * shape.s;
  let edge = -Infinity;
  for (const row of shape.runs) edge = Math.max(edge, row.x * u + row.y * v + row.half * Math.abs(u));
  return (edge + Math.abs(v) * 0.5) * shape.size;
}

// Project the same outline normals as shapeContact once for a whole range
// of glancing shots. For a given sideways offset, the first face we reach
// determines how far apart the centers are along the approach direction.
export function contactDistance(a: FlightShape, b: FlightShape, ux: number, uy: number) {
  const faces: { edge: number; slope: number }[] = [];
  for (const shape of [a, b]) {
    let x = shape.c;
    let y = shape.s;
    for (let i = 0; i < 8; i++) {
      const along = x * ux + y * uy;
      if (along > 1e-6) {
        faces.push({
          edge: (support(a, x, y) + support(b, -x, -y)) / along,
          slope: (y * ux - x * uy) / along
        });
      }
      const next = (x - y) * Math.SQRT1_2;
      y = (x + y) * Math.SQRT1_2;
      x = next;
    }
  }
  return (offset: number) => {
    let distance = Infinity;
    for (const { edge, slope } of faces) distance = Math.min(distance, edge - offset * slope);
    return distance;
  };
}

// Test the four edge normals of each pair of painted strips in A's frame.
// This rejects empty space between ears or legs, even on rotated sprites.
function paintedOverlap(a: FlightShape, b: FlightShape, dx: number, dy: number) {
  const c = a.c * b.c + a.s * b.s;
  const s = a.c * b.s - a.s * b.c;
  const x = dx * a.c + dy * a.s;
  const y = dy * a.c - dx * a.s;
  const ac = Math.abs(c);
  const as = Math.abs(s);
  const ah = a.size / 2;
  const bh = b.size / 2;
  for (const row of b.runs) {
    const bx = x + (row.x * b.flip * c - row.y * s) * b.size;
    const by = y + (row.x * b.flip * s + row.y * c) * b.size;
    const bw = row.half * b.size;
    for (const other of a.runs) {
      const vy = by - other.y * a.size;
      if (Math.abs(vy) >= ah + bw * as + bh * ac) continue;
      const vx = bx - other.x * a.flip * a.size;
      const aw = other.half * a.size;
      if (Math.abs(vx) < aw + bw * ac + bh * as
        && Math.abs(vx * c + vy * s) < bw + aw * ac + ah * as
        && Math.abs(vy * c - vx * s) < bh + aw * as + ah * ac) return true;
    }
  }
  return false;
}

export function shapeContact(a: FlightShape | undefined, b: FlightShape | undefined, dx: number, dy: number) {
  if (!a || !b) return;
  const gap = Math.hypot(dx, dy) - a.reach * a.size - b.reach * b.size;
  if (gap > 0) return { overlap: -gap, nx: 0, ny: 0 };
  // Use the least penetration of the two oriented outlines for the impulse.
  // Individual pixel edges would turn every glancing hit into a square hit.
  let overlap = Infinity;
  let nx = 0;
  let ny = 0;
  for (const shape of [a, b]) {
    let x = shape.c;
    let y = shape.s;
    for (let i = 0; i < 8; i++) {
      const depth = support(a, x, y) + support(b, -x, -y) - dx * x - dy * y;
      if (depth <= 0) return { overlap: depth, nx: x, ny: y };
      if (depth < overlap) {
        overlap = depth;
        nx = x;
        ny = y;
      }
      const next = (x - y) * Math.SQRT1_2;
      y = (x + y) * Math.SQRT1_2;
      x = next;
    }
  }
  return { overlap: paintedOverlap(a, b, dx, dy) ? overlap : 0, nx, ny };
}
