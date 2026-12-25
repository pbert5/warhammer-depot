import type { Fighter } from './model';

export interface OwnedFighterCollectionItem {
  kind: string;
  house: string;
  name: string;
  quantity: number;
}

export interface OwnedFighterAvailability {
  name: string;
  owned: number;
  used: number;
  available: number;
}

export function ownedFighterAvailability(
  items: OwnedFighterCollectionItem[],
  roster: Pick<Fighter, "type" | "status">[],
  house: string
): OwnedFighterAvailability[] {
  const owned = new Map<string, OwnedFighterAvailability>();
  for (const item of items) {
    if (
      !item ||
      typeof item.kind !== 'string' ||
      typeof item.house !== 'string' ||
      typeof item.name !== 'string' ||
      item.kind !== 'Fighter' ||
      item.house !== house ||
      !item.name.trim() ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1
    )
      continue;
    const current = owned.get(item.name) ?? { name: item.name, owned: 0, used: 0, available: 0 };
    current.owned += item.quantity;
    owned.set(item.name, current);
  }

  for (const fighter of roster) {
    if (fighter.status === 'Retired' || fighter.status === 'Dead') continue;
    const current = owned.get(fighter.type);
    if (current) current.used++;
  }

  return [...owned.values()]
    .map((entry) => ({ ...entry, available: Math.max(0, entry.owned - entry.used) }))
    .filter((entry) => entry.available > 0)
    .sort((a, b) => a.name.localeCompare(b.name));
}
