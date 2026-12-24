import type { Fighter, Gang, Item } from './gang-model';

export * from './gang-model';
export { createId as newId } from '@/utils/id';

export const itemCost = (items: Item[]) => items.reduce((sum, item) => sum + item.cost, 0);
export const fighterCost = (fighter: Fighter) => fighter.cost + itemCost(fighter.equipment);

// An editable planning total. The campaign treasury is tracked independently of roster changes.
export const rosterCost = (gang: Gang) =>
  gang.fighters.reduce(
    (sum, f) => sum + (f.status === 'Dead' || f.status === 'Retired' ? 0 : fighterCost(f)),
    0
  ) +
  itemCost(gang.vehicles) +
  itemCost(gang.stash);
