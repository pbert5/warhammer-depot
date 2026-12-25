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

// Necromunda 2023 universal skill tables. Keep these separate from skills-2026.
export const primarySkills = {
  Brawn: ['Bull Charge', 'Bulging Biceps', 'Crushing Blow', 'Headbutt', 'Hurl', 'Iron Jaw'],
  Ferocity: ['Berserker', 'Fearsome', 'Impetuous', 'Nerves of Steel', 'True Grit', 'Unstoppable'],
  Leadership: ['Commanding Presence', 'Inspirational', 'Iron Will', 'Mentor', 'Overseer', 'Regroup']
};

// House of Chains, Skill Access tables for the Forge Tyrant and Forge Boss.
// The starter seed records the free choice but has no skill access table.
const chainsAccess = new Map<string, (keyof typeof primarySkills)[]>([
  ['Forge Boss', ['Brawn', 'Ferocity']],
  ['Forge Tyrant', ['Brawn', 'Ferocity', 'Leadership']]
]);

export function classicPrimary(f: Starter) {
  return f.house === 'House Goliath' ? chainsAccess.get(f.name) : undefined;
}

export function modernCard(f: ReferenceFighter) {
  if ('primary' in f) return f;
  // Only link the verified equivalents. A 2023 Bully is a Ganger, for example.
  if (classicPrimary(f)) return goliathFighters.find((card) => shortName(card.name) === f.name);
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
