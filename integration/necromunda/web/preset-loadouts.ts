import catalogue from './catalogue.json';
import { unqualifiedName } from './equipment-profile';
import { fighterTypeMatches } from './equipment-search';
import { guideFor } from './gang-guide-data';
import { recruitmentGear } from './goliath-equipment';
import { goliathVariant } from './goliath-fighters';
import { guideGear } from './guide-armoury';
import type { Item } from './model';
import type { Edition, Preset } from './presets';

export interface Loadout {
  style: string;
  items: Item[];
}

// Suggestions, not rules. Resolve every item against the fighter's actual
// list below. Never substitute another edition's offer or a partial bundle.
type Build = [style: string, ...names: string[]];
const specialistBuilds: Record<string, Build[]> = {
  'Goliath Forge Boss': [
    ['Hammer & pistol', 'Stub gun', 'Forge hammer'],
    ['Heavy support', 'Heavy flamer']
  ],
  'Goliath Forge Gunner': [
    ['Riveter', '“Krumper” rivet cannon'],
    ['Flamer', 'Flamer']
  ],
  'Goliath Forge Breaker': [
    ['Hooks', 'Crucible hooks'],
    ['Axe', 'Forge axe']
  ],
  'Goliath Forge Patcher': [
    ['Medic', 'Stub gun', 'Medicae kit'],
    ['Chem slugger', 'Chem slugger']
  ],
  'Goliath Forge-Born': [
    ['Welder', 'Storm welder'],
    ['Saw', 'Heavy rock saw']
  ],
  'Goliath Stimmer': [['Paired weapons', 'Paired spud-jackers']],
  'Orlock Road Shooter': [['Shotgun', 'Servo shotgun (Road Shooter only)']],
  'Orlock Road Engineer': [['Welder', 'Scrap welder (Road Engineer only)']],
  'Escher Wyld Runner': [['Archer', 'Wyld bow']],
  'Spyre Hunt Master': [
    ['Duelist', 'Monomolecular sword', 'Mirror shield'],
    ['Fire support', 'Yeld missile gauntlet', 'Yeld laser gauntlet']
  ],
  'Jakara Spyre Hunter': [
    ['Sword', 'Monomolecular sword'],
    ['Blade', 'Naga blade']
  ],
  'Malcadon Spyre Hunter': [
    ['Claws', 'Paired Malcadon slashing claws'],
    ['Whips', 'Paired Malcadon toxin whips']
  ],
  'Orrus Spyre Hunter': [
    ['Bolts & talons', 'Paired bolt launchers', 'Orrus power talons'],
    ['Volkite & fists', 'Paired volkite dischargers', 'Orrus power fists']
  ],
  'Yeld Spyre Hunter': [
    ['Lasers', 'Paired Yeld laser gauntlets'],
    ['Missiles', 'Paired Yeld missile gauntlets']
  ]
};

// First complete recipe wins within each style. This also gives melee-only
// lists alternatives without suggesting a sidearm they cannot buy.
const builds: Build[] = [
  ['Ranged', 'Blast rifle'],
  ['Ranged', 'Stub cannon'],
  ['Ranged', 'Ironhead autogun'],
  ['Ranged', 'Ironhead combat shotgun'],
  ['Ranged', 'Concussive carbine'],
  ['Ranged', 'Autogun'],
  ['Ranged', 'Lasgun'],
  ['Close combat', 'Stub gun', 'Chainsword'],
  ['Close combat', 'Stub gun', 'Spud-jacker'],
  ['Close combat', 'Stub gun', 'Stiletto knife'],
  ['Close combat', 'Laspistol', 'Power knife'],
  ['Close combat', 'Stub gun', 'Shock baton'],
  ['Close combat', 'Fighting knife'],
  ['Close combat', 'Hydraulic drill'],
  ['Close combat', 'Cleaver'],
  ['Assault', "Butcher's chain cleaver"],
  ['Assault', 'Augmetic fist'],
  ['Assault', 'Power hammer'],
  ['Assault', 'Combat shotgun with salvo & shredder ammo'],
  ['Assault', 'Combat shotgun with salvo and shredder ammo'],
  ['Skirmisher', 'Stub gun', 'Fighting knife'],
  ['Skirmisher', 'Autopistol', 'Fighting knife'],
  ['Skirmisher', 'Laspistol', 'Fighting knife'],
  ['Skirmisher', 'Blast pistol', 'Stalking knife'],
  ['Skirmisher', 'Ironhead stub gun', 'Fighting knife'],
  ['Skirmisher', 'Stub gun']
];

const classic = catalogue.equipment.filter(
  (entry) => entry.edition === '2023' && !entry.variable && entry.fighterTypes.length > 0
);

// Venators can recruit from the Trading Post. Use only Common offers so
// suggestions neither assume a Legacy nor spend any of its combined TP limit.
const venatorStock = catalogue.equipment.filter(
  (entry) =>
    entry.edition === '2026' &&
    entry.market === 'General' &&
    entry.availability === 'Common' &&
    !entry.variable &&
    !entry.restriction
);

function offersFor(preset: Preset, edition: Edition, variant?: string) {
  const offers = new Map<string, Item>();
  if (edition === '2023' || preset.house === 'Venators') {
    for (const entry of edition === '2023' ? classic : venatorStock) {
      if (edition === '2023' && !fighterTypeMatches(entry, preset.name, preset.house)) continue;
      const key = unqualifiedName(entry).toLowerCase();
      // Prefer a matching house price, retaining its qualified name on save.
      if (!offers.has(key) || entry.market === 'House')
        offers.set(key, { name: entry.name, cost: entry.cost });
    }
  } else {
    const guide = guideFor(preset.house);
    const stock =
      preset.house === 'House Goliath'
        ? recruitmentGear(preset.name, goliathVariant(variant), [])
        : guide
          ? guideGear(guide, variant, preset.name)
          : [];
    for (const { name, cost } of stock) offers.set(name.toLowerCase(), { name, cost });
  }
  for (const included of preset.equipment) offers.delete(included.toLowerCase());
  return offers;
}

export function loadoutsFor(preset: Preset, edition: Edition, variant?: string): Loadout[] {
  if (preset.hired || /\b(Pet|Brute|Vehicle|Beast)\b/.test(preset.role)) return [];
  const offers = offersFor(preset, edition, variant);
  if (!offers.size) return [];
  const specific = edition === '2026' ? specialistBuilds[preset.name] : undefined;
  const choices = new Map<string, Loadout>();
  for (const [style, ...names] of [...(specific ?? []), ...builds]) {
    if (choices.has(style)) continue;
    const items = names.map((name) => offers.get(name.toLowerCase()));
    if (items.every((item): item is Item => !!item && item.cost > 0))
      choices.set(style, { style, items });
  }
  return [...choices.values()];
}
