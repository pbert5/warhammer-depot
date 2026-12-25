import catalogue from './catalogue.json';
import {
  goliathFighters,
  goliathFor,
  shortName,
  variantLists,
  type GoliathFighter,
  type Variant
} from './goliath-fighters';

export type Starter = (typeof catalogue.fighters)[number];
export type ReferenceFighter = Starter | GoliathFighter;

export { classicPrimary, primarySkills, classicSource } from './starter-skills';

export function modernCard(f: ReferenceFighter) {
  if ('primary' in f) return f;
  // Only link the verified equivalents. A 2023 Bully is a Ganger, for example.
  if (f.house === 'House Goliath' && ['Forge Boss', 'Forge Tyrant'].includes(f.name))
    return goliathFighters.find((card) => shortName(card.name) === f.name);
}

export function specialistFor(f: Starter) {
  const base = (name: string) => name.replace(/ \(Specialist\)$/, '');
  return catalogue.fighters.find(
    (other) => other.house === f.house && other.name !== f.name && base(other.name) === base(f.name)
  );
}

const lists: (Variant | undefined)[] = [undefined, 'Furnace Brutes', 'Unborn'];
export function listOptions(f: GoliathFighter) {
  return lists.map((variant) => {
    const available = goliathFor(variant);
    const member = available.some((card) => card.name === f.name);
    return {
      variant,
      name: variant ?? f.house,
      member,
      limit: member && variant ? variantLists[variant][shortName(f.name)] : '',
      alternatives: available.filter(
        (card) => card.name !== f.name && card.role === f.role && (card.variant || !member)
      )
    };
  });
}
