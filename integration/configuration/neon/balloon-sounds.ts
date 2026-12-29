import type { Recipe } from './sound-palette';

type Material =
  | 'bubble'
  | 'glass'
  | 'rubber'
  | 'cloth'
  | 'wood'
  | 'motor'
  | 'thump'
  | 'aurora'
  | 'bells'
  | 'laser'
  | 'yip'
  | 'fizz'
  | 'whistle'
  | 'pixel'
  | 'growl'
  | 'shaker';

/** Small material-specific gesture library for the balloon actors. */
const make =
  (base: number, ratio: number, material: Material, shape: number): Recipe =>
  ({ tone, noise, random, take }) => {
    const wobble = (random() - 0.5) * 0.12;
    const b = base * (1 + wobble + ((take % 5) - 2) * 0.012);
    const p = (at: number, d: number, a: number, z: number, level: number, decay = 4, vibrato = 0) =>
      tone(at, d, b * a, b * a * z, level, decay, vibrato);
    const n = (at: number, d: number, lo: number, hi: number, level: number, decay = 8) =>
      noise(at, d, lo, hi, level, decay);
    const v = take % 4;
    if (material === 'bubble') {
      p(0, 62 + v * 5, 0.76, 1.28 * ratio, 0.56, 7, 5);
      p(66, 72, 1.22, 0.72, 0.38, 8, 4);
      n(5, 35, b * 2, b * 7, 0.14, 12);
    } else if (material === 'glass') {
      p(0, 92, 1.48, ratio, 0.45, 5, 7);
      p(76, 82, 2.1, 0.84, 0.27, 8, 3);
      n(3, 24, b * 5, b * 12, 0.08, 16);
    } else if (material === 'rubber') {
      p(0, 74, 0.72, ratio, 0.5, 8, 2);
      p(54, 90, 1.1, 0.62, 0.32, 10, 1);
      n(0, 30, 90, b * 2.4, 0.16, 13);
    } else if (material === 'cloth') {
      n(0, 82, 110, b * 2.2, 0.28, 6);
      p(15, 78, 0.9, ratio, 0.25, 9, 2);
    } else if (material === 'wood' || material === 'thump') {
      p(0, 44, 0.62, 0.72 * ratio, 0.56, 10, 0);
      n(0, 32, 70, b * 1.8, 0.3, 12);
      p(42, 104, 0.86, ratio, 0.25, 8, 1);
    } else if (material === 'motor') {
      p(0, 125, 0.7, ratio, 0.26, 3, 10);
      n(12, 110, b * 0.7, b * 2.2, 0.18, 4);
    } else if (material === 'aurora') {
      p(0, 130, 0.8, ratio, 0.3, 4, 8);
      p(38, 94, 1.24, 0.86, 0.2, 7, 5);
      n(28, 70, b * 3, b * 9, 0.09, 7);
    } else if (material === 'bells') {
      p(0, 64, 1.0, 1.18 * ratio, 0.36, 7, 2);
      p(54, 86, 1.5, 0.78, 0.29, 9, 1);
      p(108, 64, 2.0, 0.9, 0.2, 10, 1);
    } else if (material === 'laser' || material === 'pixel') {
      p(0, 70, 0.85, ratio, 0.43, 6, 3);
      p(58, 70, 1.62, 0.7, 0.3, 8, 2);
      n(0, 18, b * 6, b * 14, 0.1, 20);
    } else if (material === 'yip' || material === 'whistle') {
      p(0, 96, 0.9, ratio, 0.42, 5, 14);
      p(62, 82, 1.24, 0.72, 0.25, 7, 9);
    } else if (material === 'fizz' || material === 'shaker') {
      n(0, 120, b * 1.5, b * 8, 0.23, 5);
      p(8, 82, 1.05, ratio, 0.3, 8, 4);
      n(82, 48, b * 3, b * 11, 0.13, 9);
    } else {
      p(0, 96, 0.8, ratio, 0.4, 6, 3);
    }
    // A tiny take-keyed tick or bloom makes repeated balloon clicks less alike.
    if (shape % 3 === v % 3) p(132 + (take % 3) * 4, 40, 1.8, 0.72, 0.11, 11, 1);
  };

// The hollow tap recoils into a short latex squeak. The bunch rebounds
// against itself a second time, with a slightly different tension.
const helium = (hz: number, bunch = false): Recipe => ({ tone, noise, take, random }) => {
  const tension = hz * (0.92 + 0.16 * random());
  const release = 23 + (take % 5) * 5;
  tone(0, 104, tension * 1.28, tension * 0.64, 0.26, 5, 7);
  noise(0, 39, 220, 2500, 0.17, 5);
  tone(release, 97 + random() * 61, tension * 1.64, tension * 3.1, 0.105, 3.3, 37);
  if (bunch) tone(release + 61, 110, tension * 1.7, tension * 0.9, 0.18, 4, 18);
};

export const balloonSounds: Record<string, Recipe> = {
  'blue-nyan-balloon': helium(267),
  'burger-nyan-balloon': make(204, 0.68, 'rubber', 2),
  'blossom-nyan-balloon': make(1430, 0.88, 'glass', 3),
  'clover-nyan-balloon': make(1050, 1.22, 'bells', 4),
  'vampire-nyan-balloon': make(241, 0.67, 'cloth', 5),
  'diamond-nyan-balloon': make(1662, 1.06, 'glass', 6),
  'fiesta-dog-balloon': make(630, 0.84, 'yip', 7),
  'fishbowl-nyan-balloon': make(560, 2.4, 'bubble', 8),
  'green-nyan-balloon': helium(242),
  'honey-bee-nyan-balloon': make(275, 1.28, 'motor', 10),
  'lumberjack-nyan-balloon': make(306, 0.73, 'wood', 11),
  'mighty-nyan-balloon': make(206, 0.55, 'thump', 12),
  'multi-nyan-balloon': helium(289, true),
  'orange-nyan-balloon': helium(313),
  'pizza-nyan-balloon': make(295, 1.37, 'rubber', 15),
  'purple-nyan-balloon': helium(220),
  'red-nyan-balloon': helium(283),
  'snowflake-nyan-balloon': make(1720, 1.03, 'glass', 18),
  'spicy-nyan-balloon': make(1240, 1.65, 'fizz', 19),
  'spoopy-nyan-balloon': make(493, 0.55, 'whistle', 20),
  'starry-nyan-balloon': make(1179, 1.08, 'bells', 21),
  'super-nyan-balloon': make(570, 1.94, 'pixel', 22),
  'ufo-nyan-balloon': make(441, 2.36, 'laser', 23),
  'vaporwave-nyan-balloon': make(770, 0.58, 'aurora', 24),
  'yellow-nyan-balloon': helium(334),
  'zombie-nyan-balloon': make(190, 0.56, 'growl', 26)
};
