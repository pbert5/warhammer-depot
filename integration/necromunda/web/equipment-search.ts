import { useMemo } from 'react';
import catalogue from './catalogue.json';
type CatalogueEquipment = (typeof catalogue.equipment)[number];
export type Source = 'fighter' | 'trading' | 'all';
const entries = catalogue.equipment;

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
        if (source === 'fighter' && fighterType && !entry.fighterTypes.includes(fighterType))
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
      const kind = entry.itemClass || 'Equipment';
      const category = entry.category || 'General';
      if (!grouped.has(kind)) grouped.set(kind, new Map());
      const categories = grouped.get(kind)!;
      if (!categories.has(category)) categories.set(category, []);
      categories.get(category)!.push(entry);
    });
    return grouped;
  }, [filtered]);
  return { filtered, groups };
}
