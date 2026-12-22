import type { depot } from '@depot/core';

const modelCountFromDescription = (description?: string): number => {
  const match = description?.match(/\b(\d+)\s+models?\b/i);
  return match ? Number(match[1]) : 1;
};

const inventoryOf = (collection: depot.Collection) => collection.inventory ?? [];

/** Physical models represented by both configured legacy units and loose inventory. */
export const getCollectionModelCount = (collection: depot.Collection): number =>
  collection.items.reduce(
    (total, item) => total + modelCountFromDescription(item.modelCost.description),
    0
  ) + inventoryOf(collection).reduce((total, lot) => total + lot.quantity, 0);

export type CollectionProgress = {
  state: depot.CollectionUnitState;
  quantity: number;
};

/** Physical-model state totals used by collection summaries and charts. */
export const collectionProgress = (collection: depot.Collection): CollectionProgress[] => {
  const progress = new Map<depot.CollectionUnitState, number>();
  collection.items.forEach((item) => {
    progress.set(
      item.state,
      (progress.get(item.state) ?? 0) + modelCountFromDescription(item.modelCost.description)
    );
  });
  inventoryOf(collection).forEach((lot) => {
    if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) return;
    progress.set(lot.state, (progress.get(lot.state) ?? 0) + lot.quantity);
  });
  return [...progress.entries()].map(([state, quantity]) => ({ state, quantity }));
};

export const getCollectionInventoryCount = (collection: depot.Collection): number =>
  inventoryOf(collection).reduce((total, lot) => total + lot.quantity, 0);
