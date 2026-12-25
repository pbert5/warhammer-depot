import { guideList, guides, type GangGuide } from './gang-guide-data';
import stock from './guide-stock.json';
import weapons from './guide-weapons.json';

// N26 gang equipment lists and weapon reference tables. Keep the price on
// the list, since the same profile may be sold at different prices.
const prices = new Map(Object.entries(stock));
const weaponsByGang = new Map(Object.entries(weapons));
const normalize = (name: string) =>
  name
    .toLowerCase()
    .split(/ with | \(| - | · /)[0]
    .replace(/[^a-z0-9]/g, '');

export function listStock(guide: GangGuide, variant?: string) {
  const { url } = guideList(guide, variant);
  const slug = url.split('/').pop() || guide.slug;
  const ids = [slug];
  if (slug === 'house-cawdor') ids.push('redemptionist');
  if (slug === 'outcasts') ids.push('aranthian');
  return ids.flatMap((id) =>
    (prices.get(id) ?? []).map(([name, cost, kind, category]) => ({
      id,
      name: String(name),
      cost: Number(cost),
      kind: String(kind),
      category: String(category)
    }))
  );
}

export function guideWeapons(guide: GangGuide, variant?: string) {
  const stock = listStock(guide, variant);
  const profiles = weaponsByGang.get(guide.slug) ?? [];
  const names = new Set(stock.map((entry) => normalize(entry.name)));
  const local = new Set(profiles.map((row) => normalize(row[0])));
  const shared = (weaponsByGang.get('trading-post') ?? []).filter(
    ([name]) => names.has(normalize(name)) && !local.has(normalize(name))
  );
  return [...profiles, ...shared].map(([name, short, long, strength, ap, lethality, traits]) => ({
    name,
    short,
    long,
    strength,
    ap,
    lethality,
    traits
  }));
}

const savedName = (name: string) =>
  name.replace("SLHG pattern assault ram 'Sledge Hammer'", 'SLHG assault ram');

// Roster items preserve the printed list name and cost, including any footnotes.
// Keep those names scoped to their gang when looking up the original category.
const recruitmentStock = new Map(
  guides.map((guide) => [
    guide.house,
    new Map(
      guide.lists.flatMap((list) =>
        listStock(guide, list.name).map((item) => [savedName(item.name), item] as const)
      )
    )
  ])
);

export function guideStockFor(house: string, name: string) {
  return recruitmentStock.get(house)?.get(savedName(name));
}

export function guideGear(guide: GangGuide, variant: string | undefined, fighterName: string) {
  const fighter = guide.fighters.find((f) => f.name === fighterName);
  if (
    !fighter ||
    /Brute|Vehicle/.test(fighter.role) ||
    (fighter.role.includes('Pet') && fighterName !== 'Techmite Exovator') ||
    (guide.slug === 'the-malstrain' && fighterName !== 'Malstrain Brood Scum')
  )
    return [];

  return listStock(guide, variant)
    .filter(({ id, category, kind, name }) => {
      // Pets are separate roster entries with their own XP and profiles.
      if (
        category === 'PETS' ||
        fighter.equipment.some((item) => normalize(item) === normalize(name))
      )
        return false;
      const only = name.match(/\(([^()]+) only\)/i)?.[1];
      if (
        only &&
        !only.includes(',') &&
        !only.includes('specialist') &&
        !fighterName.endsWith(only)
      )
        return false;
      if (guide.slug === 'house-cawdor')
        return (id === 'redemptionist') === fighterName.startsWith('Redemptionist');
      if (guide.slug === 'corpse-grinder-cults' && !fighter.role.includes('Prospect'))
        return kind !== 'Ranged Weapons';
      if (fighterName === 'Genestealer Cult Aberrant') return kind !== 'Ranged Weapons';
      if (guide.slug === 'palanite-enforcers' && category === 'SUBJUGATOR WEAPONS')
        return fighterName.includes('Subjugator');
      if (guide.slug === 'spyre-hunters' && kind === 'Spyrer Weapons')
        return category.startsWith(
          fighterName.startsWith('Spyre') ? 'HUNT MASTER' : fighterName.split(' ')[0].toUpperCase()
        );
      if (guide.slug === 'ironhead-squats') {
        if (fighterName === 'Techmite Exovator') return category === 'POWER PACK';
        if (fighterName.includes('Exo'))
          return category === 'EXO WEAPONS' || category === 'POWER PACK' || kind === 'Wargear';
        return category !== 'EXO WEAPONS';
      }
      return true;
    })
    .map(({ name, cost }) => ({
      name: savedName(name),
      cost
    }));
}
