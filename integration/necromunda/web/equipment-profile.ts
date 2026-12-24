import catalogue from './catalogue.json';

export type EquipmentEntry = (typeof catalogue.equipment)[number];
export type WeaponProfile = EquipmentEntry['profiles'][number];

type Edition = '2023' | '2026';

const normalise = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();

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

function hasHouse(entry: EquipmentEntry, house: string | undefined) {
  return !house || entry.houses.some((candidate) => normalise(candidate) === normalise(house));
}

/** Find an authoritative catalogue entry for a saved equipment name. */
export function equipmentFor(
  name: string,
  edition?: Edition,
  house?: string
): EquipmentEntry | undefined {
  const requested = normalise(name);
  if (!requested) return undefined;

  let candidates = catalogue.equipment.filter(
    (entry) => (!edition || entry.edition === edition) && hasHouse(entry, house)
  );

  // Qualified names are authoritative and should win before list-name
  // matching. Keep the edition and house guards above to prevent a stale card
  // from silently borrowing another edition's profile.
  const exact = candidates.filter((entry) => normalise(entry.name) === requested);
  if (exact.length === 1) return exact[0];
  if (exact.length > 1) return undefined;

  candidates = candidates.filter((entry) => normalise(unqualifiedName(entry)) === requested);
  if (!candidates.length) return undefined;

  // A plain name is safe only when the local catalogue identifies one entry.
  // In particular, do not guess between 2023 and 2026 (or between two house
  // lists) when callers did not provide enough context.
  const identities = new Set(candidates.map((entry) => `${entry.edition}\u0000${entry.name}`));
  return identities.size === 1 ? candidates[0] : undefined;
}
