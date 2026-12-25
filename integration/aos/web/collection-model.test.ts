import { getAosCollectionConflictIds, parseBackup } from '@/utils/backup-import';
import { fromProfile, validateCollection, type AosCollection } from './army-model';
import { collectionTotal, copyCollection, mergeItems, stockBalance } from './collection-model';
import { factions } from './catalogue';

const faction = factions.find((f) => f.name === 'Stormcast Eternals')!;
const unit = fromProfile(
  faction.units.find((u) => u.name === 'Liberators')!,
  1,
  false
);
const collection: AosCollection = {
  gameSystem: 'age-of-sigmar',
  kind: 'collection',
  version: 1,
  id: 'stock',
  revision: 3,
  name: 'Test',
  faction: faction.name,
  notes: '',
  items: [{ id: 'a', name: unit.name, quantity: 10, state: 'built', loadout: '', notes: '' }]
};
const [item] = collection.items;

describe('Age of Sigmar collections', () => {
  it('keeps splits distinct until all build and kit details match again', () => {
    const split = [
      { ...item, quantity: 6 },
      { ...item, id: 'b', quantity: 1, state: 'battle-ready' as const },
      { ...item, id: 'c', quantity: 1, loadout: 'Grandhammer' },
      { ...item, id: 'd', quantity: 1, notes: 'Conversion' },
      { ...item, id: 'e', quantity: 1 }
    ];
    const items = mergeItems(split);
    expect(items).toHaveLength(4);
    expect(items[0].quantity).toBe(7);
    expect(split[0].quantity).toBe(6);
    expect(collectionTotal({ ...collection, items })).toBe(10);
    expect(mergeItems(items.map(({ quantity, id }) => ({ ...item, quantity, id })))).toEqual([
      item
    ]);
  });

  it('checks repeated units and reinforcements without spending inventory', () => {
    const reinforced = { ...unit, id: 'reinforced', reinforced: true };
    expect(stockBalance(collection, [unit, reinforced]).get(unit.name)).toEqual({
      owned: 10,
      used: 15
    });
    expect(stockBalance(collection, [reinforced]).get(unit.name)).toEqual({ owned: 10, used: 10 });
    expect(stockBalance(collection, [{ ...unit, name: 'Custom' }]).get('Custom')).toEqual({
      owned: 0,
      used: 5
    });
    expect(collectionTotal(collection)).toBe(10);
  });

  it('preserves custom entries and gives single-file imports fresh identities', () => {
    const saved = validateCollection({
      ...collection,
      items: [{ ...item, name: '  My custom unit  ' }]
    });
    const copy = copyCollection(saved);
    expect(copy.items[0].name).toBe('My custom unit');
    expect(copy.id).not.toBe(saved.id);
    expect(copy.items[0].id).not.toBe(item.id);
    expect(copy.revision).toBe(0);
    expect(saved.revision).toBe(3);
  });

  it('checks collection conflicts separately from armies and 40K collections', () => {
    const read = (extra: object) =>
      parseBackup(
        JSON.stringify({
          format: 'depot-user-data',
          formatVersion: 1,
          rosters: [],
          collections: [],
          ...extra
        }),
        'json'
      );
    expect(read({}).aosCollections).toBeUndefined();
    const backup = read({ aosCollections: [collection] });
    expect(backup.aosCollections).toEqual([collection]);
    expect(getAosCollectionConflictIds(backup, new Set(['stock']))).toEqual(new Set(['stock']));
    expect(() => read({ aosCollections: [collection, collection] })).toThrow(/duplicate/i);
    expect(() => read({ aosCollections: [{ ...collection, items: [null] }] })).toThrow(/item 1/i);
  });

  it.each([
    { kind: 'army' },
    { version: 2 },
    { gameSystem: '40k' },
    { id: '../a' },
    { faction: ' ' },
    { revision: -1 },
    { items: [item, item] },
    { items: [null] },
    ...[{ quantity: 0 }, { quantity: 1.5 }, { state: 'lost' }, { name: '  ' }, { loadout: 2 }].map(
      (fields) => ({ items: [{ ...item, ...fields }] })
    )
  ])('rejects invalid collections %#', (fields) => {
    expect(() => validateCollection({ ...collection, ...fields })).toThrow();
  });
});
