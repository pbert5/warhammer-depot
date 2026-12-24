import catalogue from './catalogue.json';

export type EquipmentEntry = (typeof catalogue.equipment)[number];
export type WeaponProfile = EquipmentEntry['profiles'][number];

type Edition = '2023' | '2026';

const normalise = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();

const exactEntries = new Map<string, EquipmentEntry>();
const baseEntries = new Map<string, EquipmentEntry[]>();

/*
 * buildStock qualifies house, Nomad and N26 offers in their display name. A
 * saved fighter, however, keeps the name from its list (for example, plain
 * "Bolt pistol"). Only remove qualifiers that the catalogue itself adds;
 * arbitrary imported names must never be reduced to a plausible weapon.
 */
function unqualifiedName(entry: EquipmentEntry) {
  if (entry.market !== 'House' && entry.market !== 'Nomad' && entry.edition !== '2026')
    return entry.name;
  return entry.name.replace(/\s+\[[^\]]+\]$/, '');
}

function addIndexed(map: Map<string, EquipmentEntry[]>, key: string, entry: EquipmentEntry) {
  const entries = map.get(key) ?? [];
  entries.push(entry);
  map.set(key, entries);
}

for (const entry of catalogue.equipment) {
  exactEntries.set(normalise(entry.name), entry);
  addIndexed(baseEntries, normalise(unqualifiedName(entry)), entry);
}

const isQualified = (name: string) => /\s+\[[^\]]+\]\s*$/.test(name.trim());
const forHouse = (entry: EquipmentEntry, house: string | undefined) =>
  !!house && entry.houses.some((candidate) => normalise(candidate) === normalise(house));
const isGeneral = (entry: EquipmentEntry) => entry.houses.length === 0;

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

  let candidates = baseEntries.get(requested) ?? [];
  candidates = candidates.filter((entry) => !edition || entry.edition === edition);
  if (!candidates.length) return undefined;

  // For N26 recruits, the list entry for the fighter's house is more specific
  // than the general N26 stock entry. General stock has no house restrictions
  // and remains a valid fallback for an unknown owner.
  if (edition === '2026') {
    const houseEntry = candidates.filter((entry) => forHouse(entry, house));
    if (houseEntry.length === 1) return houseEntry[0];
    const general = candidates.filter(isGeneral);
    return general.length === 1 ? general[0] : undefined;
  }

  // Without an edition, never infer a list across editions. This also keeps
  // imported/custom names from borrowing a plausible-looking profile.
  const editions = new Set(candidates.map((entry) => entry.edition));
  if (editions.size !== 1) return undefined;
  const houseEntry = candidates.filter((entry) => forHouse(entry, house));
  if (houseEntry.length === 1) return houseEntry[0];
  const general = candidates.filter(isGeneral);
  return general.length === 1 ? general[0] : candidates.length === 1 ? candidates[0] : undefined;
}
