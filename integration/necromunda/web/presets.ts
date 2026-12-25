import { goliathFor } from './goliath-fighters';
import { gorkFighters } from './gork-fighters';
import { isMob, orks } from './gork';
import catalogue from './catalogue.json';
import type { Fighter } from './gang-model';
import { guideFor, guidePresets } from './gang-guide-data';

export type Edition = NonNullable<Fighter['edition']>;
export type Preset = Pick<Fighter, 'role' | 'stats' | 'name' | 'cost' | 'skills' | 'save'> & {
  house: string;
  equipment: string[];
  hired: boolean;
  rules?: string[];
  secondary?: string[];
  guidance?: string;
  primary?: string[];
  url?: string;
  xp?: number;
  freeSkill?: boolean;
};

const classic: Preset[] = catalogue.fighters.map((f) =>
  f.hired
    ? {
        ...f,
        url: 'https://www.necroraw.com.ru/docs/n17-n23/gangs/gang-additions/hired-guns/bounty-hunters/'
      }
    : f
);

export function presetsFor(house: string, edition: Edition, variant = ''): Preset[] {
  if (house === 'House Goliath' && edition === '2026') return goliathFor(variant);
  const guide = edition === '2026' ? guideFor(house) : undefined;
  if (guide)
    return guidePresets(guide, variant).map((fighter) => ({ ...fighter, house, hired: false }));
  if (isMob(house))
    return gorkFighters
      .filter((f) => f.house === house)
      .map((f) =>
        house === orks && variant.startsWith('Mork') && f.primary?.includes('Combat')
          ? { ...f, primary: ['Brawn', 'Cunning'], secondary: ['Agility'] }
          : f
      );
  if (edition === '2026') return [];
  return classic.filter((f) => f.house === house || f.hired);
}

const given = [
  'Axel',
  'Kit',
  'Jax',
  'Nyx',
  'Ash',
  'Vera',
  'Ivo',
  'Juno',
  'Sil',
  'Dax',
  'Tess',
  'Vex'
];
const bynames = [
  'Blackwire',
  'Soot',
  'Bolt',
  'Scrapper',
  'Halfmask',
  'Grinder',
  'Ironhand',
  'Sparks',
  'Cinder',
  'Rust',
  'Kiln',
  'Latch'
];
export function randomName(current: string) {
  const first = given[Math.floor(Math.random() * given.length)];
  const index = Math.floor(Math.random() * bynames.length);
  const name = first + ' ' + bynames[index];
  return name === current.trim() ? first + ' ' + bynames[(index + 1) % bynames.length] : name;
}
