import type { Recipe } from './sound-palette';

// Short character voices. The small timing differences keyed by take keep a
// repeated tap recognizable while avoiding an identical machine-like chirp.

export const catSounds: Record<string, Recipe> = {
  'nyan-cat': ({ tone, random }) => {
    tone(0, 74, 640, 1020, 0.66, 3, 18);
    tone(79, 68, 820, 1340, 0.48, 4, 14);
    if (random() > 0.5) tone(153, 42, 1120, 760, 0.24, 7, 10);
  },
  angel: ({ tone, noise }) => {
    tone(0, 122, 1280, 1510, 0.55, 2.2, 7);
    tone(118, 96, 1500, 1680, 0.32, 3, 6);
    noise(4, 190, 6200, 9000, 0.07, 7);
  },
  apple: ({ tone, noise, random }) => {
    noise(0, 26, 900, 3100, 0.28, 10);
    tone(20, 72, 430, 270, 0.58, 4, 6);
    tone(86, 50, 330, 470, 0.3, 5, 5);
    if (random() > 0.5) noise(112, 24, 1800, 4300, 0.14, 10);
  },
  aqua: ({ tone }) => {
    tone(0, 88, 490, 840, 0.5, 3, 13);
    tone(94, 92, 710, 1180, 0.4, 4, 15);
  },
  biker: ({ tone, noise, random, take }) => {
    const top = 139 + random() * 56;
    const throttle = 84 + (take % 6) * 11;
    for (const harmonic of [1, 2, 3]) {
      tone(0, throttle + 14, 74 * harmonic, top * harmonic, 0.21 / harmonic, 0.6, 8);
      tone(throttle, 142, top * harmonic, 61 * harmonic, 0.18 / harmonic, 2.5, 9);
    }
    for (let i = 0; i < 8; i++) noise(i * (22 - i), 32, 125, 930, 0.23, 3);
  },
  gameboy: ({ tone, random }) => {
    tone(0, 38, 340, 520, 0.52, 5, 12);
    tone(44, 58, 620, 390, 0.43, 6, 9);
    if (random() > 0.5) tone(108, 37, 440, 730, 0.24, 8, 8);
  },
  'bunny-nyan-cat': ({ tone, random }) => {
    tone(0, 45, 760, 1240, 0.5, 5, 20);
    tone(54, 42, 920, 1490, 0.42, 6, 18);
    tone(111, 74, 1200, 680, 0.3, 5, 16);
    if (random() > 0.5) tone(190, 36, 620, 810, 0.22, 7, 10);
  },
  burger: ({ tone, noise }) => {
    noise(0, 20, 220, 1200, 0.25, 9);
    tone(9, 102, 170, 112, 0.65, 4, 3);
    tone(113, 62, 128, 82, 0.3, 6, 3);
  },
  'candy-corn-nyan-cat': ({ tone }) => {
    tone(0, 64, 820, 980, 0.5, 4, 16);
    tone(67, 66, 1020, 1240, 0.48, 4, 14);
    tone(136, 52, 1240, 860, 0.28, 6, 12);
  },
  cowboy: ({ tone, noise, random }) => {
    noise(0, 18, 500, 2600, 0.2, 12);
    tone(8, 100, 330, 242, 0.57, 4, 5);
    tone(113, 74, 248, 178, 0.32, 5, 4);
    if (random() > 0.55) noise(184, 35, 900, 2800, 0.12, 8);
  },
  demonic: ({ tone, noise }) => {
    tone(0, 140, 166, 108, 0.66, 3.2, 5);
    noise(6, 172, 90, 420, 0.17, 4);
    tone(144, 72, 120, 82, 0.31, 5, 4);
  },
  'fiesta-dog': ({ tone, noise, random, take }) => {
    for (let i = 0; i < 5 + take % 6; i++) {
      noise(i * 8 + random() * 7, 8 + random() * 14, 950, 8400, 0.28, 4);
    }
    tone(21, 96, 560, 278, 0.13, 3, 24);
  },
  'french-fry': ({ tone, noise }) => {
    noise(0, 24, 1800, 6000, 0.22, 9);
    tone(11, 72, 1000, 620, 0.5, 5, 12);
    tone(86, 48, 710, 1180, 0.25, 6, 10);
  },
  microwave: ({ tone, noise }) => {
    noise(0, 28, 1200, 3800, 0.18, 7);
    tone(8, 82, 520, 760, 0.5, 4, 13);
    tone(94, 74, 770, 1060, 0.35, 5, 11);
  },
  'gingerbread-nyan-cat': ({ tone, noise }) => {
    noise(0, 22, 700, 2600, 0.24, 10);
    tone(10, 86, 380, 520, 0.53, 4, 8);
    tone(100, 56, 520, 340, 0.28, 6, 7);
  },
  'glitch-nyan-cat': ({ tone, noise, random }) => {
    tone(0, 34, 680, 1100, 0.52, 9, 8);
    noise(34, 22, 2000, 7000, 0.2, 10);
    tone(58, 35, 1240, 460, 0.44, 8, 6);
    if (random() > 0.5) noise(100, 18, 4000, 8000, 0.13, 10);
  },
  butter: ({ tone }) => {
    tone(0, 112, 760, 1040, 0.48, 3, 10);
    tone(116, 88, 980, 780, 0.34, 4, 10);
  },
  'holiday-nyan-cat': ({ tone, noise }) => {
    tone(0, 62, 850, 1250, 0.44, 4, 14);
    tone(68, 56, 1300, 1730, 0.34, 5, 12);
    noise(10, 160, 3600, 8200, 0.06, 7);
  },
  'jolly-elf-nyan-cat': ({ tone }) => {
    tone(0, 48, 1030, 1450, 0.46, 4, 16);
    tone(54, 52, 1400, 1810, 0.41, 4, 15);
    tone(111, 54, 1780, 1220, 0.27, 6, 12);
  },
  ice: ({ tone, noise }) => {
    tone(0, 112, 540, 910, 0.38, 3, 18);
    tone(114, 86, 900, 1280, 0.34, 4, 18);
    noise(4, 186, 4000, 9000, 0.055, 8);
  },
  lucky: ({ tone }) => {
    tone(0, 60, 1220, 1620, 0.44, 4, 14);
    tone(66, 54, 1540, 2010, 0.37, 5, 12);
  },
  moon: ({ tone, noise }) => {
    tone(0, 156, 330, 194, 0.52, 3, 3);
    noise(8, 180, 180, 900, 0.08, 5);
  },
  magical: ({ tone, noise }) => {
    tone(0, 60, 760, 1200, 0.43, 4, 15);
    tone(66, 70, 1120, 1760, 0.38, 4, 14);
    noise(5, 180, 4800, 9500, 0.06, 8);
  },
  mummy: ({ tone, noise }) => {
    noise(0, 110, 230, 920, 0.18, 5);
    tone(3, 116, 340, 190, 0.49, 4, 4);
    tone(123, 68, 220, 130, 0.25, 6, 3);
  },
  lime: ({ tone, noise }) => {
    tone(0, 52, 420, 1040, 0.47, 5, 18);
    noise(58, 78, 2800, 7600, 0.12, 8);
    tone(74, 74, 1000, 1410, 0.32, 5, 14);
  },
  easter: ({ tone, noise }) => {
    tone(0, 43, 620, 1020, 0.43, 5, 16);
    tone(49, 46, 1010, 1480, 0.37, 5, 15);
    noise(100, 110, 2400, 7000, 0.08, 8);
  },
  ninja: ({ tone, noise }) => {
    noise(0, 100, 700, 2600, 0.14, 9);
    tone(4, 86, 900, 420, 0.39, 6, 12);
  },
  orange: ({ tone }) => {
    tone(0, 78, 540, 920, 0.49, 4, 16);
    tone(84, 82, 880, 1380, 0.37, 5, 13);
  },
  pirate: ({ tone, noise, random, take }) => {
    for (const at of [0, 90 + (take % 5) * 15]) {
      const plank = 290 + 180 * random();
      tone(at, 80, plank, plank * 0.94, at ? 0.14 : 0.22, 6);
      tone(at, 32, plank * 2.66, plank * 2.56, 0.1, 4);
      noise(at, 36, 120, 1800, 0.33, 6);
    }
  },
  'puerto-rico': ({ tone, noise }) => {
    tone(0, 48, 330, 500, 0.4, 5, 9);
    noise(8, 72, 900, 2600, 0.16, 8);
    tone(54, 44, 520, 760, 0.37, 5, 12);
    tone(104, 44, 790, 560, 0.26, 6, 10);
  },
  pumpkin: ({ tone, noise }) => {
    noise(0, 20, 180, 820, 0.22, 8);
    tone(8, 126, 160, 110, 0.62, 4, 3);
  },
  'shiny-nyan-cat': ({ tone, noise }) => {
    tone(0, 68, 1480, 1880, 0.4, 4, 13);
    tone(73, 72, 1820, 1500, 0.33, 5, 12);
    noise(5, 155, 5000, 10000, 0.05, 8);
  },
  vampire: ({ tone, noise }) => {
    tone(0, 86, 720, 390, 0.46, 5, 7);
    noise(8, 130, 100, 650, 0.12, 4);
    tone(92, 75, 340, 180, 0.28, 6, 4);
  },
  'skrillnyan-cat': ({ tone, noise }) => {
    noise(0, 170, 120, 820, 0.2, 3);
    tone(2, 94, 200, 340, 0.5, 4, 4);
    tone(102, 96, 340, 170, 0.3, 5, 3);
  },
  'snowy-nyan-cat': ({ tone, noise }) => {
    tone(0, 100, 1260, 940, 0.4, 4, 15);
    noise(4, 180, 3800, 9000, 0.05, 8);
    tone(108, 68, 900, 1420, 0.27, 5, 12);
  },
  sombrero: ({ tone, noise }) => {
    noise(0, 34, 500, 2100, 0.16, 10);
    tone(8, 54, 580, 790, 0.4, 4, 12);
    tone(66, 64, 780, 430, 0.32, 5, 10);
  },
  'star-sheep': ({ tone, noise }) => {
    tone(0, 74, 250, 360, 0.46, 4, 5);
    tone(78, 84, 370, 250, 0.3, 5, 5);
    noise(10, 170, 1200, 4300, 0.05, 8);
  },
  america: ({ tone, noise }) => {
    tone(0, 44, 560, 820, 0.44, 5, 14);
    tone(50, 48, 840, 1140, 0.38, 5, 14);
    noise(106, 88, 2500, 6500, 0.08, 8);
  },
  surfer: ({ tone, noise }) => {
    noise(0, 175, 180, 1200, 0.16, 4);
    tone(0, 132, 430, 280, 0.4, 4, 5);
    tone(136, 70, 260, 390, 0.25, 5, 6);
  },
  taco: ({ noise, tone }) => {
    noise(0, 30, 900, 3600, 0.23, 8);
    tone(8, 72, 520, 310, 0.47, 5, 8);
    tone(86, 54, 330, 470, 0.25, 6, 7);
  },
  earth: ({ tone, noise }) => {
    noise(0, 150, 70, 380, 0.17, 4);
    tone(0, 136, 130, 82, 0.58, 3, 2);
  },
  'tv-nyan-cat': ({ tone, noise }) => {
    noise(0, 72, 1000, 5000, 0.22, 10);
    tone(6, 55, 440, 680, 0.37, 8, 8);
    noise(78, 80, 1500, 6000, 0.16, 8);
  },
  pastel: ({ tone }) => {
    tone(0, 106, 420, 620, 0.4, 3, 11);
    tone(112, 90, 600, 460, 0.29, 4, 10);
  },
  'watermelon-bird': ({ tone, noise }) => {
    tone(0, 68, 960, 1480, 0.42, 5, 18);
    tone(74, 75, 1460, 1020, 0.33, 5, 16);
    noise(5, 170, 3600, 8500, 0.045, 8);
  },
  zombie: ({ tone, noise, random, take }) => {
    tone(0, 210, 151, 59, 0.21, 2, 16);
    noise(0, 119, 98, 1250, 0.35, 3);
    for (let i = 0; i < 4 + take % 5; i++) {
      const f = 135 + 235 * random();
      tone(43 + random() * 163, 39, f, f * 2.7, 0.1, 2.6, 8);
    }
  }
};
