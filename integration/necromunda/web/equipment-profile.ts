import catalogue from './catalogue.json';
import { toolProfiles } from './goliath-rules';
import { guideFor } from './gang-guide-data';
import { guideStockFor, guideWeapons } from './guide-armoury';

export type EquipmentEntry = (typeof catalogue.equipment)[number];
export type WeaponProfile = EquipmentEntry['profiles'][number];

type Edition = '2023' | '2026';

const normalise = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();
const guideKey = (value: string) =>
  normalise(value)
    .replace(/[*†]/g, '')
    .replace(/ \([^()]+ only\)$/, '')
    .replaceAll(' - ', ' — ');

// The recruitment picker spells out ammo bundles and uses journal typography.
const recruitmentNames = new Map([
  ['servo-arm', 'servo arm'],
  [
    'assault launchers · krak grenades',
    'assault grenade launchers with frag grenades — krak grenades'
  ],
  [
    'assault launchers · smoke grenades',
    'assault grenade launchers with frag grenades — smoke grenades'
  ],
  [
    'grenade launcher · smoke grenades',
    'grenade launcher with frag & krak grenades — smoke grenades'
  ]
]);
function recruitmentName(name: string) {
  const key = normalise(name);
  return recruitmentNames.get(key) ?? key.replace(/[“”]/g, "'").replace(' and ', ' & ');
}

const exactEntries = new Map<string, EquipmentEntry>();
const baseEntries = new Map<string, EquipmentEntry[]>();

/*
 * buildStock qualifies house, Nomad and N26 offers in their display name. A
 * saved fighter, however, keeps the name from its list (for example, plain
 * "Bolt pistol"). Only remove qualifiers that the catalogue itself adds;
 * arbitrary imported names must never be reduced to a plausible weapon.
 */
export function unqualifiedName(entry: EquipmentEntry) {
  if (entry.market !== 'House' && entry.market !== 'Nomad' && entry.edition !== '2026')
    return entry.name;
  return entry.name.replace(/\s+\[[^\]]+\]$/, '');
}

for (const entry of catalogue.equipment) {
  exactEntries.set(normalise(entry.name), entry);
  const key = normalise(unqualifiedName(entry));
  const entries = baseEntries.get(key) ?? [];
  entries.push(entry);
  baseEntries.set(key, entries);
}

/** Keep edition and market prices distinct while comparing equivalent listings. */
export function offersFor(entry: EquipmentEntry) {
  return baseEntries.get(normalise(unqualifiedName(entry))) ?? [entry];
}

const isQualified = (name: string) => /\s+\[[^\]]+\]\s*$/.test(name.trim());
const forHouse = (entry: EquipmentEntry, house: string | undefined) =>
  !!house && entry.houses.some((candidate) => normalise(candidate) === normalise(house));

/** Find an authoritative catalogue entry for a saved equipment name. */
export function equipmentFor(
  name: string,
  edition?: Edition,
  house?: string
): EquipmentEntry | undefined {
  const requested = normalise(name);
  if (!requested) return undefined;

  const exact = exactEntries.get(requested);
  // A qualified saved name carries its own list identity. It must not be
  // rejected merely because the current fighter context differs (Trading
  // Post equipment can be bought by any fighter).
  if (exact && (isQualified(name) || !edition || exact.edition === edition)) return exact;

  let key = requested;
  if (edition === '2026' && house === 'House Goliath') key = recruitmentName(name);
  else if (edition === '2026' && house && guideStockFor(house, name) && !baseEntries.has(key))
    key = guideKey(name);
  const candidates = (baseEntries.get(key) ?? []).filter(
    (entry) => !edition || entry.edition === edition
  );
  if (new Set(candidates.map((entry) => entry.edition)).size !== 1) return undefined;
  const houseEntry = candidates.filter((entry) => forHouse(entry, house));
  if (houseEntry.length === 1) return houseEntry[0];
  const general = candidates.filter((entry) => entry.market === 'General');
  return general.length === 1 ? general[0] : undefined;
}

export function gearGroup(name: string, edition?: Edition, house?: string) {
  const entry = equipmentFor(name, edition, house);
  const stock = edition === '2026' && house ? guideStockFor(house, name) : undefined;
  return {
    entry,
    itemClass: stock
      ? stock.kind === 'Wargear'
        ? 'Wargear'
        : 'Weapons'
      : entry?.itemClass || 'Wargear',
    category: entry?.category || stock?.category || 'General'
  };
}

const guideProfiles = new Map<string, ReturnType<typeof guideWeapons>>();

function journalProfile(entry: EquipmentEntry): WeaponProfile[] {
  if (entry.edition !== '2026' || entry.itemClass !== 'Weapons') return [];
  const name = normalise(unqualifiedName(entry));
  const fields = {
    name: 'Standard',
    accuracyShort: '',
    accuracyLong: '',
    ammo: '',
    damage: '',
    priceText: '',
    availability: ''
  };
  if (entry.houses.includes('House Goliath')) {
    const tool = toolProfiles.find((row) => recruitmentName(row.name) === name);
    return tool ? [{ ...tool, ...fields, traits: tool.text }] : [];
  }
  if (entry.houses.length !== 1) return [];
  let profiles = guideProfiles.get(entry.houses[0]);
  if (!profiles) {
    const guide = guideFor(entry.houses[0]);
    if (!guide) return [];
    profiles = guideWeapons(guide);
    guideProfiles.set(guide.house, profiles);
  }
  // Only a single matching name can supply a missing attack. Never infer extra ammunition.
  const matches = profiles.filter((row) => guideKey(row.name) === guideKey(name));
  return matches.length === 1 ? [{ ...matches[0], ...fields }] : [];
}

export function profilesFor(entry: EquipmentEntry) {
  const profiles = entry.profiles.length ? entry.profiles : journalProfile(entry);
  // Some multi-mode offers have a blank parent row above the real ammunition profiles.
  return profiles.filter((p) =>
    [p.short, p.long, p.strength, p.ap, p.damage, p.ammo, p.lethality, p.traits].some(
      (v) => v && v !== '-'
    )
  );
}
