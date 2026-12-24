import { shortName, type Variant } from './goliath-fighters';

// Recruitment costs from the three N26 gang lists. These offers do not alter
// the separate Trading Post sample or reprice equipment on existing fighters.
type Offer = { name: string; cost: number; fighters?: string[]; requires?: string };
const primitive: Offer[] = [
  { name: 'Cleaver', cost: 25 },
  { name: 'Fighting knife', cost: 5 },
  { name: 'Maul', cost: 20 },
  { name: '“Pulverizer” serrated axe', cost: 35 },
  { name: 'Paired “Pulverizers”', cost: 55 },
  { name: '“Renderizer” serrated axe', cost: 65 },
  { name: 'Two-handed axe', cost: 40 },
  { name: 'Two-handed hammer', cost: 40 }
];
const assault = 'Assault grenade launchers with frag grenades';
const launcher = 'Grenade launcher with frag and krak grenades';
const common: Offer[] = [
  { name: 'Heavy stubber', cost: 70 },
  { name: 'Stub cannon', cost: 35 },
  { name: 'Stub gun', cost: 5 },
  { name: 'Boltgun', cost: 55 },
  { name: 'Bolt pistol', cost: 45 },
  { name: 'Flamer', cost: 70 },
  { name: 'Heavy flamer', cost: 95 },
  { name: assault, cost: 45, fighters: ['Stimmer'] },
  { name: 'Assault launchers · krak grenades', cost: 50, requires: assault },
  { name: 'Assault launchers · smoke grenades', cost: 20, requires: assault },
  { name: launcher, cost: 80 },
  { name: 'Grenade launcher · smoke grenades', cost: 15, requires: launcher },
  { name: 'Ignition cannon', cost: 110 },
  { name: '“Krumper” rivet cannon', cost: 45 },
  { name: 'Storm welder', cost: 60, fighters: ['Forge-Born'] },
  { name: 'Combat shotgun with salvo and shredder ammo', cost: 35 },
  { name: 'Shotgun with solid and scatter ammo', cost: 35 },
  { name: 'Power hammer', cost: 40 },
  ...primitive,
  { name: 'Crucible hooks', cost: 60, fighters: ['Forge Breaker'] },
  { name: 'Forge axe', cost: 45, fighters: ['Forge Breaker'] },
  { name: 'Forge hammer', cost: 45 },
  { name: 'Heavy rock saw', cost: 100, fighters: ['Forge-Born'] },
  { name: 'Servo-arm', cost: 65 },
  { name: 'Spud-jacker', cost: 25 },
  { name: 'Paired spud-jackers', cost: 40 }
];
const wargear: Offer[] = [
  { name: 'Frag grenades', cost: 30 },
  { name: 'Krak grenades', cost: 45 },
  { name: 'Smoke grenades', cost: 15 },
  { name: 'Mesh armour', cost: 40 },
  { name: 'Refractor field', cost: 50 },
  { name: 'Chem slugger', cost: 45, fighters: ['Forge Patcher', 'Unborn Doc'] },
  { name: 'Drop rig', cost: 10 },
  { name: 'Medicae kit', cost: 20 },
  { name: 'Photo-goggles', cost: 35 },
  { name: 'Respirator', cost: 15 },
  { name: 'Servo-medicae', cost: 30, fighters: ['Forge Patcher', 'Unborn Doc'] },
  { name: 'Stimm-slug stash', cost: 25 },
  { name: 'Dirt bike', cost: 35 },
  { name: 'Goliath Mauler', cost: 100 }
];
// Sumpkrocs have their own fighter card and cost. Don't also charge the owner.
const coreExtras: Offer[] = [
  { name: 'Incendiary charges', cost: 40 },
  { name: 'Telescopic sight', cost: 20 }
];
const combi: Offer = { name: 'Combi-pistol (stub gun/plasma pistol)', cost: 75 };
const specials: Offer[] = [
  { name: 'Hand flamer', cost: 45 },
  { name: 'Meltagun', cost: 140 },
  { name: 'Power axe', cost: 40 }
];
const doc: Offer = { name: 'Medi skull', cost: 45, fighters: ['Unborn Doc'] };

export function recruitmentGear(
  name: string,
  list: Variant | undefined,
  equipped: { name: string }[]
) {
  const type = shortName(name);
  if (type === 'Sumpkroc') return [];
  if (type === "'Zerker")
    return [
      { name: 'Mutated fists and bone spurs', cost: 45 },
      { name: 'Stimm-slug stash', cost: 25 }
    ].filter((entry) => !equipped.some((item) => item.name === entry.name));
  const extra =
    list === 'Furnace Brutes'
      ? [combi]
      : list === 'Unborn'
        ? [...specials, doc]
        : [...coreExtras, combi, ...specials];
  const offers =
    type === 'Malformed' ? [...primitive, ...wargear] : [...common, ...wargear, ...extra];
  return offers
    .filter(
      (item) =>
        (!item.fighters || item.fighters.includes(type)) &&
        (!item.requires || equipped.some((gear) => gear.name === item.requires))
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function updateGoliathGear(name: string, items: { name: string; cost: number }[]) {
  if (name !== "Goliath 'Zerker") return items;
  if (items.some((item) => item.name === 'Mutated fists and bone spurs'))
    return items.filter((item) => item.name !== 'Open fists');
  return items.some((item) => item.name === 'Open fists')
    ? items
    : [{ name: 'Open fists', cost: 0 }, ...items];
}
