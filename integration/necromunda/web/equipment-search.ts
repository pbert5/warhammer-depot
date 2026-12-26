import { useMemo } from 'react';
import catalogue from './catalogue.json';
import { equipmentKind } from './equipment-layout';
type CatalogueEquipment = (typeof catalogue.equipment)[number];
export type Source = 'fighter' | 'trading' | 'all';
const entries = catalogue.equipment;

const equivalentFighterName = (left: string, right: string) =>
  left
    .trim()
    .toLowerCase()
    .replace(/[‐‑‒–—-]/g, ' ')
    .replace(/\s+/g, ' ') ===
  right
    .trim()
    .toLowerCase()
    .replace(/[‐‑‒–—-]/g, ' ')
    .replace(/\s+/g, ' ');

/**
 * Munda Manager's classic seed uses short fighter names, while some roster
 * imports qualify the same name with its house (for example, "Goliath Forge
 * Boss").  Resolve that presentation difference only against an explicit
 * fighterTypes entry and the selected house; never turn a house-only offer
 * into an inferred fighter eligibility rule.
 */
export function fighterTypeMatches(
  entry: Pick<CatalogueEquipment, 'fighterTypes' | 'houses'>,
  fighterType: string,
  gang = ''
) {
  if (entry.fighterTypes.includes(fighterType) && (!gang || entry.houses.includes(gang)))
    return true;
  if (!gang || !entry.houses.includes(gang)) return false;
  const houseName = gang.replace(/^House\s+/i, '').trim();
  const prefixes = [gang, houseName].filter(Boolean);
  const shortName = prefixes.reduce(
    (name, prefix) =>
      name.replace(new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+`, 'i'), ''),
    fighterType.trim()
  );
  return entry.fighterTypes.some((name) =>
    [shortName, ...prefixes.map((prefix) => `${prefix} ${shortName}`)].some((candidate) =>
      equivalentFighterName(name, candidate)
    )
  );
}

// Avoid mounting thousands of interactive stat cells for a whole market at once.
export const autoExpandLimit = 500;
export const availabilityLabel = (entry: CatalogueEquipment) =>
  entry.availability === 'C'
    ? 'Common'
    : entry.availability?.startsWith('R') && entry.rarity
      ? 'Rare ' + entry.rarity
      : entry.availability;
const text = (entry: CatalogueEquipment) =>
  [
    entry.name,
    entry.category,
    entry.itemClass,
    entry.availability,
    availabilityLabel(entry),
    ...entry.houses,
    ...entry.fighterTypes,
    entry.restriction,
    ...(entry.profiles ?? []).flatMap((p) => [p.name, p.traits])
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

export function useEquipment(
  query: string,
  source: Source,
  fighterType: string | undefined,
  availability: string,
  maxPrice: string,
  edition = '',
  market = '',
  gang = ''
) {
  const filtered = useMemo(
    () =>
      entries.filter((entry) => {
        if (source === 'fighter' && fighterType && !fighterTypeMatches(entry, fighterType, gang))
          return false;
        if (source === 'trading' && !entry.tradingPost) return false;
        if (gang && !entry.houses.includes(gang)) return false;
        if (edition && entry.edition !== edition) return false;
        if (market && entry.market !== market) return false;
        return (
          (!availability || availabilityLabel(entry) === availability) &&
          (!maxPrice || (!entry.variable && entry.cost <= Number(maxPrice))) &&
          (!query.trim() || text(entry).includes(query.trim().toLowerCase()))
        );
      }),
    [availability, edition, fighterType, gang, market, maxPrice, query, source]
  );
  const groups = useMemo(() => {
    const grouped = new Map<string, Map<string, CatalogueEquipment[]>>();
    filtered.forEach((entry) => {
      const category = entry.category || 'General';
      const kind = equipmentKind(entry.itemClass, category);
      if (!grouped.has(kind)) grouped.set(kind, new Map());
      const categories = grouped.get(kind)!;
      if (!categories.has(category)) categories.set(category, []);
      categories.get(category)!.push(entry);
    });
    return grouped;
  }, [filtered]);
  return { filtered, groups };
}
