import type { Gang, Item } from './model';
const MAX = 200;
const validInt = (value: number) => Number.isSafeInteger(value) && value >= 0 && value <= 9999999;
const validItem = (item: Item) =>
  typeof item.name === 'string' && item.name.trim() !== '' && validInt(item.cost);

/** Apply a Trading Post purchase to a draft gang. Returns the unchanged draft when funds are insufficient. */
export function buyItem(
  gang: Gang,
  item: Item,
  quantity: number,
  destination: 'stash' | string = 'stash'
): Gang {
  if (!validItem(item) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX)
    return gang;
  const fighter =
    destination === 'stash' ? undefined : gang.fighters.find((entry) => entry.id === destination);
  if (destination !== 'stash' && !fighter) return gang;
  const count = quantity;
  const cost = item.cost * count;
  if (!validInt(cost) || cost > gang.credits) return gang;
  const copies = Array.from({ length: count }, () => ({ ...item }));
  if (destination === 'stash') {
    if (gang.stash.length + count > MAX) return gang;
    return { ...gang, credits: gang.credits - cost, stash: [...gang.stash, ...copies] };
  }
  if (fighter!.equipment.length + count > MAX) return gang;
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
  const fighter = gang.fighters.find((entry) => entry.id === fighterId);
  if (!item || !fighter || fighter.equipment.length >= MAX) return gang;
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
  if (!fighter || !item || gang.stash.length >= MAX) return gang;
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
  const price = salePrice;
  if (!item || !validInt(price) || gang.credits + price > 9999999) return gang;
  return {
    ...gang,
    credits: gang.credits + price,
    stash: gang.stash.filter((_, position) => position !== index)
  };
}
