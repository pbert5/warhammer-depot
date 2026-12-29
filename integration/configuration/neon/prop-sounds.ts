import type { Recipe } from './sound-palette';

const chime =
  (base: number, lift: number, grit = 0): Recipe =>
  ({ tone, noise, random, take }) => {
    const d = take % 3;
    tone(0, 42 + d * 6, base, base * (1.35 + lift * random()), 0.33, 4);
    tone(34, 76, base * 1.5, base * (2.1 + lift), 0.2, 6, 22);
    if (grit) noise(8, 30, 900 + grit * 100, 2600 + grit * 300, 0.08, 10);
  };
const thump =
  (base: number, snap: number): Recipe =>
  ({ tone, noise, random, take }) => {
    tone(0, 34 + (take % 4) * 4, base * (1 + random() * 0.12), base * 0.42, 0.48, 8);
    tone(12, 70, base * 2.2, base * (1.1 + snap * 0.1), 0.16, 12);
    noise(0, 18 + (take % 3) * 3, 120, 650 + snap * 90, 0.16, 9);
  };
const fizz =
  (base: number, pitch: number): Recipe =>
  ({ tone, noise, random, take }) => {
    noise(0, 42 + (take % 5) * 5, 700 + take * 20, 3200 + pitch * 500, 0.18, 7);
    tone(12, 65, base, base * (1.7 + random() * 0.4), 0.22, 5, 18);
    if (take % 2) tone(62, 44, base * 2.1, base * 2.8, 0.1, 8);
  };
const wobble =
  (base: number, span: number): Recipe =>
  ({ tone, noise, take }) => {
    tone(0, 90 + (take % 4) * 5, base, base * (1 + span), 0.28, 4, 8 + (take % 4) * 3);
    tone(52, 90, base * 1.5, base * 0.7, 0.16, 5, 6);
    noise(20, 36, 180, 900, 0.07, 8);
  };
const cloth =
  (base: number): Recipe =>
  ({ tone, noise, take }) => {
    noise(0, 58 + (take % 4) * 6, 240, 1500 + take * 30, 0.14, 6);
    tone(8, 80, base, base * 0.65, 0.2, 7);
    if (take % 3 === 0) tone(70, 55, base * 1.7, base * 1.1, 0.1, 8);
  };
const chirp =
  (base: number, high: number): Recipe =>
  ({ tone, random, take }) => {
    tone(0, 75 + (take % 3) * 7, base, high * (1 + random() * 0.1), 0.27, 4, 16);
    tone(35, 60, high * 0.7, base * 0.8, 0.13, 7);
  };

const metalClang =
  (base: number): Recipe =>
  ({ tone, noise, random, take }) => {
    tone(0, 179 + (take % 3) * 17, base * 2, base * 2.01, 0.23, 5);
    tone(2, 145, base * 4.8, base * (4.76 + random() * 0.04), 0.16, 6, 5);
    noise(0, 20, 1800, 6200, 0.11, 12);
  };
const buzz =
  (base: number): Recipe =>
  ({ tone, noise, take }) => {
    tone(0, 100 + (take % 4) * 6, base, base * 0.82, 0.21, 5, 28);
    tone(12, 84, base * 1.98, base * 1.55, 0.14, 7, 31);
    noise(4, 72, 320, 1900, 0.09, 4);
  };
const squash =
  (base: number): Recipe =>
  ({ tone, noise, take }) => {
    noise(0, 28 + (take % 4) * 3, 90, 420, 0.2, 7);
    tone(0, 48, base, base * 0.42, 0.42, 8);
    tone(22, 90, base * 2.2, base * 1.15, 0.12, 11);
  };
const growl =
  (base: number): Recipe =>
  ({ tone, noise, random, take }) => {
    tone(0, 130 + (take % 3) * 9, base, base * (0.7 + random() * 0.2), 0.35, 3, 9);
    tone(12, 120, base * 1.47, base * 0.91, 0.2, 4, 11);
    noise(8, 90, 110, 760, 0.13, 5);
  };
const hollowRattle =
  (base: number): Recipe =>
  ({ tone, noise, take }) => {
    tone(0, 75, base, base * 0.52, 0.27, 10);
    tone(12, 55, base * 2.3, base * 1.6, 0.16, 12);
    noise(20, 70 + (take % 4) * 5, 600, 2500, 0.1, 8);
  };
const coin =
  (base: number): Recipe =>
  ({ tone, noise, take }) => {
    tone(0, 30, base * 1.2, base * 2.3, 0.3, 7);
    tone(22, 110, base * 2.7, base * 1.7, 0.22, 7, 14);
    noise(0, 13 + (take % 3) * 2, 3200, 7600, 0.1, 10);
  };
const ufoRise =
  (base: number): Recipe =>
  ({ tone, noise, random, take }) => {
    tone(0, 145 + (take % 3) * 8, base, base * (3.2 + random() * 0.4), 0.23, 3, 15);
    tone(30, 110, base * 1.5, base * 0.68, 0.13, 5, 18);
    noise(12, 95, 500, 2700, 0.08, 6);
  };
const petYip =
  (base: number): Recipe =>
  ({ tone, noise, take }) => {
    tone(0, 46, base, base * 1.7, 0.3, 4, 20);
    tone(35, 62, base * 1.8, base * 0.9, 0.21, 6, 16);
    noise(4, 25 + (take % 3) * 4, 900, 3100, 0.06, 8);
  };
const blossom =
  (base: number): Recipe =>
  ({ tone, noise, take }) => {
    tone(0, 58, base, base * 1.6, 0.2, 5);
    tone(32, 72, base * 1.7, base * 2.35, 0.16, 7, 17);
    noise(36, 65 + (take % 3) * 5, 1500, 4200, 0.06, 10);
  };
const crunch =
  (base: number): Recipe =>
  ({ tone, noise, take }) => {
    noise(0, 24 + (take % 4) * 3, 700, 4300, 0.19, 6);
    tone(4, 42, base, base * 0.54, 0.22, 9);
    noise(34, 26, 1000, 4700, 0.1, 8);
  };

export const propSounds: Record<string, Recipe> = {
  winky: chirp(520, 1120),
  'misc-alien': chirp(740, 1820),
  'misc-alien-wave': chirp(410, 980),
  'misc-art-window-aqua': fizz(540, 2),
  'misc-art-window-classic': chime(680, 0.8, 2),
  fish: fizz(430, 1),
  bat: cloth(210),
  bee: buzz(185),
  'misc-bloop': fizz(360, 1),
  'misc-blossom': blossom(820),
  'misc-blossom-branch': cloth(260),
  'misc-blossom-branch-2': cloth(310),
  'misc-blossom-branch-3': cloth(370),
  'misc-blossom-branch-4': cloth(430),
  'misc-blue-diamond': chime(1150, 0.3),
  'misc-burger': squash(118),
  'misc-candy-cane': crunch(210),
  'walking-cat': thump(145, 1),
  'misc-chili': fizz(580, 3),
  'misc-clover': coin(650),
  'misc-cowboy-hat': cloth(180),
  'misc-crescent-moon': wobble(230, 0.65),
  'misc-daisy': chime(960, 0.35),
  'misc-earth': thump(82, 5),
  'misc-eyeball': wobble(290, 1.1),
  'misc-flying-saucer': ufoRise(330),
  'misc-full-moon': wobble(190, 0.55),
  'misc-grubb': chirp(390, 720),
  'misc-holiday-tree': chime(520, 0.75, 2),
  'misc-lion': growl(95),
  'misc-little-flowers': chime(1080, 0.55, 1),
  'misc-logo-aqua': wobble(310, 1.2),
  'misc-logo-mini': chime(740, 0.9, 3),
  'misc-logo-rainbow': chime(550, 1.2, 2),
  'misc-lovebot-flavor-chooser': fizz(620, 4),
  'misc-meat': squash(94),
  'misc-mini-ufo': ufoRise(290),
  'misc-moon': wobble(205, 0.6),
  'misc-mosaic-tower': chime(450, 1.1, 3),
  'misc-parrot': chirp(680, 1420),
  'misc-petals': cloth(410),
  'misc-pizza': squash(132),
  'misc-planet': wobble(260, 0.8),
  'jack-o-lantern': cloth(125),
  'misc-pup': petYip(470),
  'misc-shades': cloth(360),
  'misc-shimmer-diamond': chime(1320, 0.5, 2),
  skull: hollowRattle(155),
  'misc-skyline': fizz(380, 2),
  'misc-sparkle-strip': chime(760, 1.2, 2),
  'misc-sparkles': chime(1220, 0.8, 3),
  'misc-star': chime(1060, 0.4, 1),
  'misc-stripe-tower': chime(470, 1.0, 2),
  sunflower: chime(900, 0.45, 1),
  'misc-sunset-tower': wobble(280, 0.9),
  'misc-surfer-sparkle': fizz(510, 3),
  'misc-sushi': fizz(470, 1),
  'misc-sword': metalClang(590),
  'misc-taco': crunch(180),
  'misc-tang': fizz(520, 2),
  'misc-tiny-flowers': chime(1180, 0.65, 1),
  'misc-tower': thump(110, 4),
  'misc-twinkles': chime(860, 1.0, 2),
  construction: thump(165, 5),
  'balloon-collection': wobble(250, 1.4),
  collection: chime(620, 1.1, 2)
};
