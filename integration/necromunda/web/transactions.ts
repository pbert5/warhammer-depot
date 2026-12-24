import type { Gang, Item } from './model';

/** Apply a Trading Post purchase to a draft gang. Returns the unchanged draft when funds are insufficient. */
export function buyItem(
  gang: Gang,
  item: Item,
  quantity: number,
  destination: 'stash' | string = 'stash'
): Gang {
  const count = Math.max(1, Math.floor(quantity));
  const cost = item.cost * count;
  if (cost > gang.credits) return gang;
  const copies = Array.from({ length: count }, () => ({ ...item }));
  if (destination === 'stash') return { ...gang, credits: gang.credits - cost, stash: [...gang.stash, ...copies] };
  return {
    ...gang,
    credits: gang.credits - cost,
    fighters: gang.fighters.map((fighter) =>
      fighter.id === destination
        ? { ...fighter, equipment: [...fighter.equipment, ...copies] }
        : fighter
    )
  };
}

export function moveStashItem(gang: Gang, index: number, fighterId: string): Gang {
  const item = gang.stash[index];
  if (!item || !gang.fighters.some((fighter) => fighter.id === fighterId)) return gang;
  return {
    ...gang,
    stash: gang.stash.filter((_, position) => position !== index),
    fighters: gang.fighters.map((fighter) =>
      fighter.id === fighterId ? { ...fighter, equipment: [...fighter.equipment, item] } : fighter
    )
  };
}

export function moveEquipmentToStash(gang: Gang, fighterId: string, index: number): Gang {
  const fighter = gang.fighters.find((entry) => entry.id === fighterId);
  const item = fighter?.equipment[index];
  if (!fighter || !item) return gang;
  return {
    ...gang,
    stash: [...gang.stash, item],
    fighters: gang.fighters.map((entry) =>
      entry.id === fighterId
        ? { ...entry, equipment: entry.equipment.filter((_, position) => position !== index) }
        : entry
    )
  };
}

export function sellStashItem(gang: Gang, index: number, salePrice: number): Gang {
  const item = gang.stash[index];
  const price = Number.isFinite(salePrice) ? Math.max(0, Math.floor(salePrice)) : 0;
  if (!item) return gang;
  return { ...gang, credits: gang.credits + price, stash: gang.stash.filter((_, position) => position !== index) };
}
