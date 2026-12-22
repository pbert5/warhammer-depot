import { describe, it, expect } from 'vitest';
import type { depot } from '@depot/core';

import {
  collectionProgress,
  getCollectionInventoryCount,
  getCollectionModelCount,
  type CollectionProgress
} from './collection-summary';

const unit = (state: depot.CollectionUnitState, description: string) =>
  ({ state, modelCost: { description } }) as depot.CollectionUnit;

const collection = (inventory: CollectionProgress[] = []): depot.Collection =>
  ({
    items: [unit('built', '10 models'), unit('battle-ready', '20 models')],
    inventory
  }) as unknown as depot.Collection;

describe('collection model summaries', () => {
  it('counts configured units by their model-size descriptions', () => {
    expect(getCollectionModelCount(collection())).toBe(30);
    expect(getCollectionInventoryCount(collection())).toBe(0);
    expect(collectionProgress(collection())).toEqual([
      { state: 'built', quantity: 10 },
      { state: 'battle-ready', quantity: 20 }
    ]);
  });

  it('adds loose inventory to physical totals without changing unit points', () => {
    const mixed = collection([
      { quantity: 23, state: 'built' },
      { quantity: 2, state: 'parade-ready' }
    ]);
    expect(getCollectionModelCount(mixed)).toBe(55);
    expect(getCollectionInventoryCount(mixed)).toBe(25);
    expect(collectionProgress(mixed)).toEqual([
      { state: 'built', quantity: 33 },
      { state: 'battle-ready', quantity: 20 },
      { state: 'parade-ready', quantity: 2 }
    ]);
  });
});
