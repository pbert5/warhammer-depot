import type { WeaponKind } from './weapon-glyph';

const paths = {
  melee: 'M3 2l8 3 16 18-4 4L5 11Zm26 0-2 9-7 7-4-4 5-9ZM7 20l5 5-6 6-5-5Zm18 0 6 6-5 5-6-6Z',
  pistol: 'M2 8h28v9h-9l-5 12H8l4-12H2Z',
  torrent: 'M17 1c2 7 10 11 10 19a11 11 0 0 1-22 0c0-5 3-9 7-12-1 5 0 7 2 8 4-4 4-10 3-15Zm-2 17c-5 5-3 11 1 11 5 0 6-6 2-9l-2 4Z',
  lance: 'M21 2h9v9h-5l-3-3-17 22-3-3L23 6h-4Z',
  blast: 'M16 1l3 9 8-6-2 9 6 3-6 3 2 9-8-6-3 9-3-9-8 6 2-9-6-3 6-3-2-9 8 6Zm0 11-4 4 4 4 4-4Z',
  'rapid-fire': 'M2 5h19l8 4-8 4H2Zm0 14h19l8 4-8 4H2Z',
  heavy: 'M2 10h9V7h14l5 3v8l-5 3H11v-3H2Zm12 13h4l-1 7H8Zm6 0h4l5 7h-9Z',
  ranged: 'M16 3a13 13 0 1 0 0 26 13 13 0 0 0 0-26Zm0 4a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z'
};

export function weaponClass(name: string, kind: WeaponKind | undefined, keywords: readonly string[]) {
  const has = (keyword: RegExp) => keywords.some((entry) => keyword.test(entry));
  const id = kind === 'melee' ? 'melee'
    : has(/^\[?pistol\b/i) || /\bpistol\b/i.test(name) ? 'pistol'
    : has(/^\[?torrent\b/i) || /\bflamer\b/i.test(name) ? 'torrent'
    : has(/^\[?(?:melta|lance|anti-(?:vehicle|monster))\b/i) || /\b(?:fusion gun|lances?|firepike)\b/i.test(name) ? 'lance'
    : has(/^\[?blast\b/i) ? 'blast'
    : has(/^\[?rapid fire\b/i) ? 'rapid-fire'
    : has(/^\[?heavy\b/i) ? 'heavy'
    : 'ranged';
  return { id, path: paths[id] };
}
