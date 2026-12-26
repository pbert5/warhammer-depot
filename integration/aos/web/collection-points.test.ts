import type { AosCollection } from './army-model';
import { estimateAosCollectionPoints } from './collection-points';

const collection: AosCollection = {
  gameSystem: 'age-of-sigmar',
  kind: 'collection',
  version: 1,
  id: 'collection',
  revision: 1,
  name: 'Test collection',
  faction: 'Stormcast Eternals',
  notes: '',
  items: [
    { id: 'a', name: 'Liberators', quantity: 7, state: 'built', loadout: '', notes: '' },
    {
      id: 'b',
      name: ' Liberators ',
      quantity: 4,
      state: 'sprue',
      loadout: 'Grandhammer',
      notes: ''
    }
  ]
};

describe('Age of Sigmar collection points', () => {
  it('combines matching groups and counts only complete warscroll units', () => {
    expect(estimateAosCollectionPoints(collection, 'all', (name) => `/profiles/${name}`)).toEqual([
      {
        key: 'Liberators',
        name: 'Liberators',
        href: '/profiles/Liberators',
        owned: 11,
        groups: [{ quantity: 2, label: '5 models', pointsEach: 90 }],
        uncounted: 1,
        note: 'Each complete unit requires 5 models.'
      }
    ]);
  });

  it('uses a build-state subset without editing stock', () => {
    expect(estimateAosCollectionPoints(collection, 'built')).toMatchObject([
      { owned: 7, groups: [{ quantity: 1, pointsEach: 90 }], uncounted: 2 }
    ]);
    expect(estimateAosCollectionPoints(collection, 'sprue')).toMatchObject([
      { owned: 4, groups: [], uncounted: 4 }
    ]);
    expect(estimateAosCollectionPoints(collection, 'parade-ready')).toEqual([]);
    expect(collection.items.map(({ quantity }) => quantity)).toEqual([7, 4]);
  });

  it('prices only exact names in the saved faction', () => {
    expect(estimateAosCollectionPoints({ ...collection, faction: 'Cities of Sigmar' })).toEqual([
      {
        key: 'Liberators',
        name: 'Liberators',
        owned: 11,
        groups: [],
        uncounted: 11,
        note: 'No matching battle profile in this faction.'
      }
    ]);
    const custom = { ...collection.items[0], name: 'Liberators (custom conversion)' };
    expect(estimateAosCollectionPoints({ ...collection, items: [custom] })).toMatchObject([
      { name: custom.name, owned: 7, groups: [], uncounted: 7 }
    ]);
  });

  it('distinguishes a zero-point battle profile from a missing profile', () => {
    const companion = { ...collection.items[0], name: 'Toll’s Companions', quantity: 4 };
    expect(
      estimateAosCollectionPoints({
        ...collection,
        faction: 'Cities of Sigmar',
        items: [companion]
      })
    ).toMatchObject([
      {
        owned: 4,
        groups: [{ quantity: 1, label: '4 models', pointsEach: 0 }],
        uncounted: 0,
        note: expect.stringContaining('Listed at 0 pts')
      }
    ]);
  });
});
