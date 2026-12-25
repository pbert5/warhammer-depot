import {
  modelCount,
  newId,
  type AosCollection,
  type CollectionItem,
  type Unit
} from './army-model';

export const stateLabel: Record<CollectionItem['state'], string> = {
  sprue: 'On sprue',
  built: 'Built',
  'battle-ready': 'Battle ready',
  'parade-ready': 'Parade ready'
};

export const copyCollection = (collection: AosCollection): AosCollection => ({
  ...collection,
  id: newId(),
  revision: 0,
  items: collection.items.map((item) => ({ ...item, id: newId() }))
});

export const collectionTotal = (collection: AosCollection) =>
  collection.items.reduce((sum, item) => sum + item.quantity, 0);

export function mergeItems(items: CollectionItem[]) {
  const groups = new Map<string, CollectionItem>();
  for (const item of items) {
    const key = JSON.stringify([
      item.name.trim(),
      item.state,
      item.loadout.trim(),
      item.notes.trim()
    ]);
    const group = groups.get(key);
    if (group) group.quantity += item.quantity;
    else groups.set(key, { ...item });
  }
  return [...groups.values()];
}

// Match the exact profile name. Punctuation can distinguish different warscrolls.
// Build state and kit notes describe the miniatures, not unit eligibility.
export function stockBalance(collection: AosCollection, units: Unit[]) {
  const balance = new Map<string, { owned: number; used: number }>();
  function row(name: string) {
    const key = name.trim();
    const entry = balance.get(key) ?? { owned: 0, used: 0 };
    balance.set(key, entry);
    return entry;
  }
  for (const item of collection.items) row(item.name).owned += item.quantity;
  for (const unit of units) row(unit.name).used += modelCount(unit);
  return balance;
}
