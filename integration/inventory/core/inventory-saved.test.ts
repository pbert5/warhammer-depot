import { describe, expect, it } from 'vitest';
import { toStoredCollection } from './saved';
import type { Collection } from '../types/depot';

describe('collection inventory persistence', () => {
  it('keeps physical counts and strips catalog-only fields', () => {
    const collection = {
      id: 'collection',
      name: 'Cabinet',
      factionId: 'ORK',
      items: [],
      points: { current: 0 },
      inventory: [
        {
          id: 'lot',
          datasheet: { id: 'boyz', slug: 'boyz', name: 'Boyz', factionSlug: 'orks' },
          quantity: 23,
          state: 'built',
          role: 'Boy',
          loadout: 'Standard',
          equipment: [{ id: 'choppa', name: 'Choppa', profiles: [] }]
        }
      ]
    } as unknown as Collection;
    const stored = toStoredCollection(collection);
    expect(stored.inventory).toEqual([
      expect.objectContaining({ id: 'lot', quantity: 23, role: 'Boy' })
    ]);
    expect(stored.inventory?.[0].equipment).toEqual([{ id: 'choppa', name: 'Choppa' }]);
  });

  it('rejects malformed inventory before it can be persisted', () => {
    const collection = {
      id: 'collection',
      name: 'Cabinet',
      factionId: 'ORK',
      items: [],
      points: { current: 0 },
      inventory: null
    } as unknown as Collection;
    expect(() => toStoredCollection(collection)).toThrow();
  });
});
