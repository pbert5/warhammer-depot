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
// cat has mass. The entire button (including its trail) remains draggable.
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
