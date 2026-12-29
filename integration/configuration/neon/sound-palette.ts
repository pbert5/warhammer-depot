/** One gesture, with times in milliseconds and frequencies in Hz. */
export type Recipe = (paint: {
  take: number;
  random: () => number;
  tone: (at: number, ms: number, from: number, to: number, level: number, decay?: number, vibrato?: number) => void;
  noise: (at: number, ms: number, low: number, high: number, level: number, decay?: number) => void;
}) => void;

// These gestures sit over short recorded details. They also work by themselves
// if the optional recording hasn't made it into the browser cache.
const clink: Recipe = ({ tone, noise, random, take }) => {
  const rim = 1580 + 370 * random();
  const echo = 24 + (take % 5) * 9;
  noise(0, 14, 1900, 8200, 0.23, 5);
  tone(0, 268, rim, rim, 0.17, 3);
  tone(0, 98, rim * 2.68, rim * 2.68, 0.073, 5);
  tone(echo, 214, rim * 1.011, rim * 1.008, 0.13, 3.2);
};

const frosting = (weight: number): Recipe => ({ tone, noise, take, random }) => {
  tone(0, 117, 226 * weight, 54 * weight, 0.48, 4);
  noise(0, 102, 95, 1600, 0.54, 5);
  for (let i = 0; i < 3 + take % 5; i++) {
    const t = 9 + random() * 97;
    const pitch = weight * (190 + 510 * random());
    tone(t, 19 + random() * 28, pitch, pitch * 2.3, 0.12, 3);
    noise(t, 18, 760, 4100, 0.13, 4);
  }
};

const disco = (root: number): Recipe => ({ tone, noise, take, random }) => {
  // The recorded guitar chop gets a syncopated octave pop and a short hi-hat.
  const offbeat = 97 + (take % 4) * 13;
  tone(0, 121, root * 1.25, root, 0.3, 4);
  tone(offbeat, 100, root * 2, root * 1.95, 0.24, 4);
  noise(offbeat, 65 + 30 * random(), 5600, 9400, 0.2, 4);
  if (take % 2) tone(offbeat + 48, 79, root * 6, root * 12, 0.08, 3);
};

const heartbeat = (hz: number): Recipe => ({ tone, noise, random, take }) => {
  const dub = 142 + (take % 7) * 5;
  for (const t of [0, dub]) {
    const f = hz * (t ? 1.24 : 1) * (0.96 + 0.08 * random());
    tone(t, t ? 77 : 120, f * 1.3, f * 0.74, t ? 0.38 : 0.52, 4);
    tone(t, 74, f * 2.55, f * 1.7, 0.19, 4);
    noise(t, 58, 80, 540, 0.25, 5);
  }
};

const save = (hz: number): Recipe => ({ tone, noise, random, take }) => {
  // Spring latch, head stepping and a positive two-part confirmation.
  for (let i = 0; i < 2 + take % 3; i++) {
    noise(i * 12, 14, 500, 5200, 0.39, 4);
    tone(i * 12, 23, 620, 260, 0.15, 5);
  }
  const read = 41 + 19 * random();
  const written = hz * [1.5, 1.66, 2, 1.5][take % 4];
  tone(read, 59, hz, hz, 0.24, 1.5);
  tone(read + 62, 111, written, written, 0.28, 2.3);
};

export const materials = {
  clink: { fancy: clink },
  frosting: {
    'birthday-nyan-balloon': frosting(1.18), 'misc-mini-cake': frosting(1.06), 'misc-birthday-cake': frosting(0.81)
  },
  disco: {
    disco: disco(119), 'misc-disco-ball': disco(99), 'disco-nyan-balloon': disco(144), 'bg-disco-aquarium': disco(87)
  },
  heartbeat: {
    love: heartbeat(106), 'heart-nyan-balloon': heartbeat(121), 'cupid-nyan-balloon': heartbeat(133),
    'misc-heart': heartbeat(101), 'misc-pink-heart': heartbeat(129), 'misc-little-hearts': heartbeat(158),
    'bg-heart-pattern': heartbeat(96), 'bg-rainbow-heart': heartbeat(139)
  },
  save: {
    floppy: save(677), 'floppy-nyan-balloon': save(802), 'misc-floppy-blue': save(661),
    'misc-floppy-green': save(746), 'misc-floppy-orange': save(852), 'misc-floppy-purple': save(584),
    'misc-floppy-red': save(712), 'misc-floppy-yellow': save(939)
  }
};

// Additional recorded textures are shared by related materials. Each sprite
// keeps its own articulation and its own independent set of takes.
export const textures = {
  bee: ['bee', 'honey-bee-nyan-balloon'],
  steel: ['misc-sword', 'construction'],
  engine: ['biker'],
  helium: ['blue-nyan-balloon', 'green-nyan-balloon', 'orange-nyan-balloon', 'purple-nyan-balloon',
    'red-nyan-balloon', 'yellow-nyan-balloon', 'multi-nyan-balloon'],
  fiesta: ['fiesta-dog', 'fiesta-dog-balloon'],
  pirate: ['pirate'],
  zombie: ['zombie', 'zombie-nyan-balloon'],
  water: ['fish', 'misc-tang', 'aqua', 'misc-art-window-aqua', 'bg-aquarium',
    'fishbowl-nyan-balloon', 'surfer', 'misc-surfer-sparkle', 'bg-rainbow-riptide'],
  growl: ['misc-lion', 'demonic'],
  crunch: ['apple', 'misc-candy-cane', 'candy-corn-nyan-cat', 'french-fry', 'taco', 'misc-taco', 'gingerbread-nyan-cat']
};

export type Material = keyof typeof materials | keyof typeof textures;
