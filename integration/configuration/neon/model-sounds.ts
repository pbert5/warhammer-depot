import type { Recipe } from './sound-palette';

// These scenes can also be picked up as 3D objects. A small foreground detail
// gives each one a short, recognizable impact without looping its ambience.
export const modelSounds: Record<string, Recipe> = {
  'bg-alien-saucer': ({ tone, random, take }) => {
    const turn = 46 + (take % 5) * 6;
    const whine = 1230 + random() * 520;
    tone(0, turn, 320, whine, 0.65, 0.8, 55);
    tone(turn, 128, whine, 185, 0.58, 2.6, 95);
    tone(0, 165, 164, 78, 0.42, 3);
  },
  'bg-aquarium': ({ tone, noise, random, take }) => {
    noise(0, 122, 140, 850, 0.62, 3);
    for (let i = 0; i < 3 + take % 3; i++) {
      const hz = 240 + i * 107 + random() * 140;
      tone(i * (34 + random() * 10), 55, hz, hz * 2.3, 0.75 - i * 0.1, 2.8);
    }
  },
  'bg-backyard': ({ tone, noise, take, random }) => {
    // A twig breaking under a startled sparrow.
    noise(0, 35, 640, 4500, 0.95, 4);
    tone(0, 48, 510, 185, 0.5, 3);
    const crest = 2220 + 520 * random();
    tone(20, 59, 1280, crest, 0.52, 0.85, 45);
    tone(82 + take % 5 * 7, 84, crest, 1110 + random() * 390, 0.35, 2, 86);
  },
  'bg-sunset': ({ tone, noise, random, take }) => {
    const hz = 245 + 50 * random();
    tone(0, 256, hz, 99 + take * 2, 0.8, 2.9);
    tone(5, 204, hz + 8, 112, 0.52, 3);
    noise(15, 208, 270, 1370, 0.34, 2);
  },
  'bg-cherry-blossoms': ({ noise, tone, take, random }) => {
    // A scattering of petals with a tiny wind chime.
    noise(0, 114, 920, 3900, 0.46, 3);
    const hz = 1380 + random() * 370;
    tone(0, 171, hz, hz - 25, 0.38, 4);
    for (let i = 0; i < 3 + take % 4; i++) {
      noise(16 + i * 30 + random() * 15, 44, 1760, 5840, 0.35 - 0.04 * i, 2.8);
    }
  },
  'bg-circuit-board': ({ tone, noise, random, take }) => {
    // Relay, contact chatter, then the capacitors discharging.
    noise(0, 22, 860, 5100, 1, 3);
    const ticks = 3 + take % 4;
    for (let i = 0; i < ticks; i++) {
      const hz = (i % 2 ? 970 : 1830) + random() * 150;
      tone(6 + i * 17, 11, hz, hz, 0.52, 1.5);
    }
    tone(ticks * 17, 95, 755, 96, 0.32, 3);
  },
  'bg-confetti': ({ noise, tone, random, take }) => {
    tone(0, 70, 520, 83, 0.82, 3);
    noise(0, 39, 270, 6300, 1, 4);
    for (let i = 0; i < 6 + take % 5; i++) {
      noise(19 + i * 19 + 12 * random(), 13 + random() * 21, 1800, 6800, 0.55 - i * 0.04, 2);
    }
  },
  'bg-desert': ({ noise, tone, random, take }) => {
    // Dull impact, then grains skittering across a dune.
    tone(0, 92, 174, 78, 0.4, 3.8);
    noise(0, 178, 420, 2950, 1, 3);
    for (let i = 0; i < 4 + take % 4; i++) {
      noise(17 + i * 25 + random() * 10, 20, 2400, 5200, 0.43 - i * 0.045, 3.1);
    }
  },
  'bg-desert-night': ({ noise, tone, random, take }) => {
    noise(0, 195, 310, 1510, 0.58, 2.9);
    const hz = 2380 + 600 * random();
    const gap = 24 + take % 6;
    for (let i = 0; i < 3 + take % 3; i++) {
      tone(11 + i * gap, 15, hz, hz * 1.1, 0.36, 1.2, 122);
    }
  },
  'bg-diagonal-rainbow': ({ tone, random, take }) => {
    const glide = 980 + random() * 700;
    for (let i = 0; i < 4; i++) {
      tone(i * (15 + take % 8), 110, 230 + i * 131, glide + i * 116, 0.59 - i * 0.09, 2.6);
    }
  },
  'bg-digital-rain': ({ tone, noise, random, take }) => {
    for (let i = 0; i < 5 + take % 3; i++) {
      const at = i * (23 + random() * 6);
      const hz = 2000 - i * 256 + random() * 96;
      tone(at, 30, hz, hz * 0.47, 0.48, 2.6);
      noise(at, 12, 1220, 5350, 0.32, 2.2);
    }
  },
  'bg-flower-garden': ({ noise, tone, random, take }) => {
    // Leaves brushing past a bee which darts away.
    noise(0, 122, 510, 2780, 0.69, 2.5);
    const end = 465 + 85 * random();
    tone(0, 164, 242, end, 0.46, 1.7, 36);
    tone(0, 150, 484, 2 * end, 0.24, 1.9, 72);
    noise(61 + 5 * (take % 7), 76, 1410, 5420, 0.36, 2);
  },
  'bg-ufo-night': ({ tone, noise, take, random }) => {
    // Abduction beam, lifting off in rapidly gated pulses.
    tone(0, 190, 110, 250 + random() * 145, 0.43, 2, 23);
    noise(0, 124, 400, 2360, 0.4, 2.9);
    const count = 5 + take % 4;
    for (let i = 0; i < count; i++) {
      tone(i * 24, 19, 375 + i * 98, 607 + i * 114, 0.56 - i * 0.045, 0.8);
    }
  },
  'bg-mushroom-magic': ({ tone, random, take }) => {
    const release = 48 + 21 * random();
    tone(0, release, 412, 118, 0.92, 1);
    tone(release, 94, 118, 640 + take * 15, 0.72, 2.6, 40);
    tone(release + 69, 96, 1550 + random() * 470, 1850, 0.23, 4.5);
  },
  'bg-neon-ripple': ({ tone, random, take }) => {
    const hz = 450 + random() * 240;
    for (let i = 0; i < 3; i++) {
      tone(i * (53 + take % 9), 109, hz * 1.74, hz, 0.8 * 0.54 ** i, 3.6, 26);
    }
  },
  'bg-pyramid': ({ tone, noise, take, random }) => {
    const step = 43 + take % 11;
    for (let i = 0; i < 3; i++) {
      const at = step * i;
      const weight = 0.6 ** i;
      noise(at, 68, 110, 1900 + random() * 540, 0.88 * weight, 3.8);
      tone(at, 132, 209 - 29 * i, 117 - 14 * i, 0.8 * weight, 4.6);
    }
  },
  'bg-rainbow-riptide': ({ noise, tone, take, random }) => {
    noise(0, 162, 600, 4600, 0.87, 3);
    noise(41, 191, 138, 1230, 0.76, 3.5);
    for (let i = 0; i < 3 + take % 3; i++) {
      tone(9 + i * 29, 50, 690 + 410 * random(), 220 + 80 * i, 0.37, 3);
    }
  },
  'bg-rainbow-scroll': ({ tone, random, take }) => {
    const count = 4 + take % 4;
    const hz = 280 + 148 * random();
    for (let i = 0; i < count; i++) {
      const freq = hz * (1 + i * 0.44);
      tone(i * 24, 22, freq, freq, 0.72 - i * 0.07, 1.8);
      tone(i * 24, 13, freq * 3, freq * 3, 0.14, 3.2);
    }
  },
  'bg-rainbow-stripes': ({ noise, tone, take, random }) => {
    // A flexible card flicking across ridges.
    const spacing = 18 + take % 8;
    for (let i = 0; i < 6; i++) {
      const hz = 410 + random() * 90 + (i % 2) * 290;
      noise(i * spacing, 22, 840, 3810, 0.45, 3);
      tone(i * spacing, 31, hz, hz * 0.67, 0.65 - i * 0.07, 3.3);
    }
  },
  'bg-red-waves': ({ noise, tone, take, random }) => {
    const after = 62 + (take % 6) * 10;
    noise(0, 154, 220, 1320, 0.9, 3.1);
    tone(0, 148, 237 + random() * 56, 76, 0.74, 3.7);
    noise(after, 150, 495, 3660, 0.54, 3.5);
  },
  'bg-squiggle': ({ tone, take, random }) => {
    const arc = 36 + take % 10;
    const high = 860 + 430 * random();
    tone(0, arc, 320, high, 0.62, 0.8, 60);
    tone(arc, arc * 1.4, high, 175, 0.58, 1, 85);
    tone(arc * 2.4, 97, 175, high * 0.68, 0.48, 3, 45);
  },
  'bg-star-pattern': ({ tone, random, take }) => {
    const hz = 1280 + random() * 240;
    tone(0, 222, hz, hz - 18, 0.65, 4.7);
    tone(0, 126, hz * 2.63, hz * 2.63, 0.31, 5.1);
    tone(35 + take % 9 * 7, 143, hz * 1.84, hz * 1.86, 0.32, 4.6);
  },
  'bg-sunset-grid': ({ tone, noise, random, take }) => {
    const hz = 164 + random() * 52;
    tone(0, 207, hz * 2, hz, 0.73, 2.6);
    tone(0, 179, hz * 2 + 13, hz + 7, 0.58, 2.55);
    for (let i = 0; i < 3 + take % 3; i++) {
      noise(i * 39, 13, 870, 2910, 0.49, 2.4);
    }
  },
};
