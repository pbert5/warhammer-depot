import { spriteIdentity } from '../messages/sprite-identity';
import { balloonSounds } from './balloon-sounds';
import { catSounds } from './cat-sounds';
import { modelSounds } from './model-sounds';
import { propSounds } from './prop-sounds';
import { materials, textures, type Material, type Recipe } from './sound-palette';

export type Voice = { family: string; recipe: Recipe; material?: Material };
export const voices: Record<string, Voice> = {};
for (const group of [catSounds, balloonSounds, propSounds, modelSounds]) {
  for (const [family, recipe] of Object.entries(group)) voices[family] = { family, recipe };
}
for (const material of Object.keys(materials) as (keyof typeof materials)[]) {
  for (const [family, recipe] of Object.entries(materials[material])) {
    voices[family] = { family, recipe, material };
  }
}

for (const material of Object.keys(textures) as (keyof typeof textures)[]) {
  for (const family of textures[material]) voices[family].material = material;
}

// Match numbered props to their named counterparts in the model catalogue.
const props: Record<string, string> = {
  'misc--x31': 'misc-alien',
  'misc--x32': 'misc-alien-wave',
  'misc--x6': 'misc-art-window-aqua',
  'misc--x5': 'misc-art-window-classic',
  'misc--x66': 'misc-birthday-cake',
  'misc--x95': 'misc-bloop',
  'misc--x25': 'misc-blossom',
  'misc--x45': 'misc-blossom-branch',
  'misc--x46': 'misc-blossom-branch-2',
  'misc--x47': 'misc-blossom-branch-3',
  'misc--x48': 'misc-blossom-branch-4',
  'misc--x24': 'misc-blue-diamond',
  'misc--x35': 'misc-burger',
  'misc--x90': 'misc-candy-cane',
  'misc--x96': 'misc-chili',
  'misc--x33': 'misc-clover',
  'misc--x10': 'misc-cowboy-hat',
  'misc--x12': 'misc-crescent-moon',
  'misc--x71': 'misc-daisy',
  'misc--x37': 'misc-disco-ball',
  'misc--x17': 'misc-earth',
  'misc--x20': 'misc-eyeball',
  'misc--x63': 'misc-floppy-blue',
  'misc--x62': 'misc-floppy-green',
  'misc--x60': 'misc-floppy-orange',
  'misc--x64': 'misc-floppy-purple',
  'misc--x59': 'misc-floppy-red',
  'misc--x61': 'misc-floppy-yellow',
  'misc--x36': 'misc-flying-saucer',
  'misc--x14': 'misc-full-moon',
  'misc--x93': 'misc-grubb',
  'misc--x19': 'misc-heart',
  'misc--x91': 'misc-holiday-tree',
  'misc--x42': 'misc-lion',
  'misc--x21': 'misc-little-flowers',
  'misc--x18': 'misc-little-hearts',
  'misc--x2': 'misc-logo-aqua',
  'misc--x3': 'misc-logo-mini',
  'misc--x1': 'misc-logo-rainbow',
  'misc--x41': 'misc-lovebot-flavor-chooser',
  'misc--x34': 'misc-meat',
  'misc--x67': 'misc-mini-cake',
  'misc--x11': 'misc-mini-ufo',
  'misc--x89': 'misc-moon',
  'misc--x56': 'misc-mosaic-tower',
  'misc--x30': 'misc-parrot',
  'misc--x49': 'misc-petals',
  'misc--x40': 'misc-pink-heart',
  'misc--x27': 'misc-pizza',
  'misc--x38': 'misc-planet',
  'misc--x9': 'misc-pup',
  'misc--x8': 'misc-shades',
  'misc--x23': 'misc-shimmer-diamond',
  'misc--x4': 'misc-skyline',
  'misc--x29': 'misc-sparkle-strip',
  'misc--x7': 'misc-sparkles',
  'misc--x68': 'misc-star',
  'misc--x57': 'misc-stripe-tower',
  'misc--x58': 'misc-sunset-tower',
  'misc--x53': 'misc-surfer-sparkle',
  'misc--x26': 'misc-sushi',
  'misc--x28': 'misc-sword',
  'misc--x22': 'misc-taco',
  'misc--x94': 'misc-tang',
  'misc--x65': 'misc-tiny-flowers',
  'misc--x55': 'misc-tower',
  'misc--x16': 'misc-twinkles',
  '345f45345cb1ee6584bc1e364900f97e': 'balloon-collection',
  decdf6f05cc5cd3f7c294c3148d39fd3: 'collection'
};

export function spriteVoice(assetId: string) {
  const id = spriteIdentity(assetId.replace(/^glb-misc-x(\d+)$/, 'misc--x$1'));
  return props[id] ?? id;
}
