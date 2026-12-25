import { guides } from './gang-guide-data';
import catalogue from './catalogue.json';
import { gorkFighters } from '../gorkamunda/gork-fighters';
import { gorkGear, gorkGearHouses } from '../gorkamunda/gork-gear';
import { goliathFighters } from './goliath-fighters';
import { presets2026 } from './presets-2026';
import { skillSets } from './skills-2026';
import type { WeaponKind } from '@/weapon-icons/weapon-glyph';

export type GlyphKind =
  | 'gang'
  | 'all'
  | 'fighter'
  | 'vehicle'
  | 'equipment'
  | 'weapon'
  | 'skill'
  | 'trait'
  | 'rule'
  | 'stat'
  | 'status'
  | 'cost';

export interface GlyphSubject {
  kind: GlyphKind;
  name: string;
  role?: string;
  category?: string;
}

const roles = new Map(
  [...catalogue.fighters, ...presets2026, ...guides.flatMap((guide) => guide.fighters), ...goliathFighters, ...gorkFighters].map((f) => [
    f.name,
    f.role
  ])
);
const gear = new Map(
  [...catalogue.equipment, ...gorkGearHouses.flatMap((house) => gorkGear(house))].map((item) => [
    item.name.toLowerCase(),
    item.category.toLowerCase()
  ])
);
const weaponProfiles = new Map(
  catalogue.equipment
    .filter((item) => item.itemClass === 'Weapons' || item.profiles.length > 0)
    .map((item) => [
      item.name.toLowerCase(),
      !item.profiles.length
        ? 'unknown'
        : item.profiles.every((profile) => /\bmelee\b/i.test(profile.traits))
          ? 'melee'
          : 'ranged'
    ] as const)
);
const skillFamilies = new Map(
  Object.entries(skillSets).flatMap(([family, skills]) =>
    [family, ...Object.keys(skills)].map((name) => [name, family] as const)
  )
);

// Catalogue categories take priority. Custom equipment and N26 offers can have only a name.
export function weaponType({
  kind,
  name,
  category
}: GlyphSubject): WeaponKind | 'unknown' | undefined {
  if (kind !== 'equipment' && kind !== 'weapon') return;
  const group = category?.toLowerCase() || gear.get(name.toLowerCase());
  if (group === 'melee' || group === 'close combat weapons') return 'melee';
  if (group && /^(pistols?|basic|special|heavy|grenades?|ranged)( weapons)?$/.test(group))
    return 'ranged';
  const knownProfile = weaponProfiles.get(name.toLowerCase());
  if (knownProfile) return knownProfile;
  if (kind === 'equipment' && group) return;
  if (
    /knife|axe|blade|club|sword|hammer|hooks|maul\b|cleaver|pulverizer|spud-jacker|servo-arm|saw|claw|jaw|bite|talon|tendril|choppa|klaw|melee|fist|spear/i.test(
      name
    )
  )
    return 'melee';
  if (
    /gun|pistol|rifle|bolter|flamer|stubber|cannon|launcher|grenade|incendiary charge|storm welder|cloud breath|shoota|slugga|ranged/i.test(
      name
    )
  )
    return 'ranged';
  return kind === 'weapon' ? 'unknown' : undefined;
}

const stats = new Map(
  Object.entries({
    M: 'wazza',
    WS: 'snik',
    BS: 'slug',
    S: 'unki',
    T: 'eavy',
    W: 'gor',
    I: 'zag',
    A: 'dakka',
    Ld: 'boss',
    Cl: 'grim',
    Wil: 'wurr',
    Int: 'fink',
    Sv: 'dur'
  })
);
const statuses = new Map(
  Object.entries({
    Active: 'troopa',
    Recovery: 'urty',
    Captured: 'lokk',
    Enslaved: 'runtherd',
    Starved: 'fung',
    Retired: 'tuf',
    Dead: 'gul'
  })
);
const skills = new Map(
  Object.entries({
    Agility: 'wazza',
    Brawn: 'unki',
    Combat: 'duff',
    Cunning: 'grub',
    Savant: 'fink',
    Shooting: 'slug',
    Inherent: 'grim',
    Finesse: 'snik',
    Muscle: 'snog',
    Bravado: 'flash'
  })
);

function fighterMark(name: string, role: string) {
  if (/^boy$/i.test(name)) return 'boy';
  if (/^aktivist$/i.test(name)) return 'grot';
  if (/^dakkaboss$|^shooty nob$/i.test(name)) return 'dakka';
  if (/^ardboss$/i.test(name)) return 'meganob';
  if (/^hitty nob$/i.test(name)) return 'duff';
  if (/killa kan/i.test(name)) return 'kan';
  if (/weirdboy|psyker/i.test(name)) return 'weirdboy';
  if (/mek|engineer/i.test(name)) return 'mek';
  if (/patcher|\bdoc\b|medic/i.test(name)) return 'painboy';
  if (/runtherd|squigherder|runtwhisperer/i.test(name)) return 'runtherd';
  if (/snotling/i.test(name)) return 'snot';
  if (/squig/i.test(name)) return 'squig';
  if (/banna wava/i.test(name)) return 'flash';
  if (/sneaky git/i.test(name)) return 'kommando';
  if (/stabby git/i.test(name)) return 'snik';
  if (/noizy git/i.test(name)) return 'krump';
  if (/leader|bossnob/i.test(role)) return 'boss';
  if (/champion/i.test(role)) return 'nob';
  if (/brute/i.test(role)) return 'mega';
  if (/beast/i.test(role)) return 'snaga';
  if (/grot|gretchin/i.test(name + ' ' + role)) return 'grot';
  if (/specialist/i.test(role)) return 'speshul';
  if (/prospect|juve|yoof/i.test(role)) return 'yoof';
  if (/crew|driver|passenger/i.test(role + ' ' + name)) return 'krew';
  if (/bounty hunter|hired/i.test(role)) return 'villun';
  return /ganger/i.test(role) ? 'troopa' : 'ooman';
}

function vehicleMark(name: string) {
  if (/walker|\bkan\b/i.test(name)) return 'kan';
  if (/track/i.test(name)) return 'trak';
  if (/bike|mauler/i.test(name)) return 'vrum';
  if (/heavy|hauler/i.test(name)) return 'wagon';
  if (/light|quad|wheel/i.test(name)) return 'kart';
  return 'trukka';
}

function itemMark(name: string, category?: string) {
  if (/warpaint/i.test(name)) return 'splatta';
  if (/skullz/i.test(name)) return 'gul';
  if (/reinforced ram/i.test(name)) return 'bonk';
  if (/spikey feet|wheel slashas/i.test(name)) return 'stomp';
  if (/burna exhaust/i.test(name)) return 'skorch';
  if (/grabbin/i.test(name)) return 'snaga';
  if (/armour\b|^squig hide/i.test(name)) return 'eavy';
  if (/field/i.test(name)) return 'duruk';
  if (/sight|goggles|scope/i.test(name)) return 'kop';
  if (/medi|stim|chem|juice/i.test(name)) return 'urty';
  if (/bike|walker|mauler/i.test(name)) return vehicleMark(name);
  if (/squig hog/i.test(name)) return 'squighog';
  if (/squig/i.test(name) || category === 'pet') return 'squig';
  if (/exotic beast/i.test(name)) return 'snaga';
  if (/booster|rokkit pack/i.test(name)) return 'rokkit';
  if (/banna|banner|bosspole/i.test(name)) return 'flash';
  if (/cybork|bionic/i.test(name)) return 'stud';
  if (/ammo/i.test(name)) return 'slug';
  if (/tellyport/i.test(name)) return 'tellyport';
  if (/gubbinz|engine/i.test(name)) return 'gubbinz';
  if (/stash/i.test(name)) return 'stash';
  if (/trading post/i.test(name)) return 'ripoff';
  return 'bitz';
}

export function orkMark({ kind, name, role, category }: GlyphSubject) {
  switch (kind) {
    case 'fighter':
      return fighterMark(name, role || roles.get(name) || name);
    case 'vehicle':
      return vehicleMark(name);
    case 'gang':
      if (/gretchin|rebel grot/i.test(name)) return 'grot-rebels';
      if (/ork mobs|gorkamunda/i.test(name)) return 'orky';
      if (name === 'Hired Guns') return 'villun';
      return 'mob';
    case 'equipment':
      return itemMark(name, category);
    case 'stat':
      return stats.get(name) ?? 'drill';
    case 'skill':
      return skills.get(skillFamilies.get(name) ?? name) ?? 'zag';
    case 'status':
      return statuses.get(name) ?? 'lurk';
    case 'cost':
      return 'teef';
    case 'trait':
      if (/rapid fire/i.test(name)) return 'dakka';
      if (/blast/i.test(name)) return 'bomm';
      if (/melee/i.test(name)) return 'dreg';
      if (/toxin|gas/i.test(name)) return 'rot';
      return 'speshul';
    case 'rule':
      if (/kommittee|gretchin|rebel grot/i.test(name)) return 'grot-rebels';
      if (/^ork$/i.test(name)) return 'orky';
      if (/squig/i.test(name)) return 'squig';
      if (/charge/i.test(name)) return 'rukk';
      if (/^gork/i.test(name)) return 'gork';
      if (/^mork/i.test(name)) return 'mork';
      return 'roolz';
    default:
      return 'mob';
  }
}
