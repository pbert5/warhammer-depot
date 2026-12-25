import { describe, expect, it } from 'vitest';
import type { depot } from '@depot/core';
import { getDefaultWargearSelection } from '@depot/core/utils/wargear';
import { createMockDatasheet } from '@/test/mock-data';
import { collectionFit, groupKits, unitModels } from './collection-fit';

const boyz = (size = 1, id = 'boyz') =>
  createMockDatasheet({
    id,
    slug: id,
    name: 'Boyz',
    factionId: 'orks',
    factionSlug: 'orks',
    loadout: 'Every Boy is equipped with: 1 Shoota; 1 Choppa.',
    abilities: [
      { id: 'kit', name: 'Kit', legend: '', factionId: 'orks', description: '', type: 'Wargear' }
    ],
    options: [
      {
        datasheetId: id,
        line: '1',
        button: '',
        description: 'This model can be equipped with up to 2 Kit.'
      }
    ],
    wargear: ['Shoota', 'Choppa'].map((name) => ({
      id: id + '-' + name,
      datasheetId: id,
      line: name,
      name,
      type: 'Mixed',
      profiles: []
    })),
    unitComposition: [{ datasheetId: id, line: '1', description: size + ' Boy models' }],
    modelCosts: [{ datasheetId: id, line: String(size), description: size + ' models', cost: '10' }]
  });

function unit(id: string, datasheet = boyz()): depot.RosterUnit {
  const modelCost = datasheet.modelCosts[0];
  return {
    id,
    datasheet,
    modelCost,
    selectedWargear: getDefaultWargearSelection(datasheet, modelCost)
  };
}
function collection(
  inventory: depot.InventoryLot[],
  items: depot.CollectionUnit[] = []
): depot.Collection {
  return {
    id: 'cabinet',
    name: 'Cabinet',
    factionId: 'orks',
    factionSlug: 'orks',
    items,
    inventory,
    points: { current: 0 }
  };
}
function lot(quantity: number, datasheet = boyz()): depot.InventoryLot {
  return {
    id: datasheet.id,
    datasheet,
    quantity,
    state: 'built',
    role: 'Boy',
    loadout: 'Standard',
    equipment: datasheet.wargear
  };
}

describe('collection fit', () => {
  it('counts complete bearer kits, releases them on removal and groups shortages by unit', () => {
    const units = [unit('one', boyz(3)), unit('two', boyz(3))];
    const source = collection([lot(4)]);
    const snapshot = structuredClone({ source, units });
    expect(unitModels(units[0])).toMatchObject([{ role: 'Boy', quantity: 3 }]);
    const fit = collectionFit(source, units);
    expect(fit.valid).toBe(false);
    expect(fit.issues).toEqual([
      { unitId: 'two', message: expect.stringContaining('Missing 2 × Boy') }
    ]);
    expect(collectionFit(source, units.slice(1))).toMatchObject({
      valid: true,
      remaining: [{ quantity: 1 }]
    });
    expect({ source, units }).toEqual(snapshot);
  });

  it('requires the exact multiplicity of wargear abilities on the same bearer', () => {
    const squad = unit('one');
    squad.selectedWargearAbilities = [
      { ...squad.datasheet.abilities[0], bearers: ['Boy 1', 'Boy 1'] }
    ];
    const kit = { id: 'ability:kit', name: 'Kit' };
    const stock = lot(2);
    stock.equipment = [...stock.equipment, kit];
    expect(collectionFit(collection([stock]), [squad]).valid).toBe(false);
    stock.equipment.push(kit);
    expect(collectionFit(collection([stock]), [squad]).valid).toBe(true);
  });

  it('excludes unsorted, description-only, partial and other-faction models', () => {
    const stock = lot(1);
    for (const change of [
      { role: '' },
      { loadout: null },
      { equipment: [] },
      { equipment: stock.equipment.slice(1) },
      { datasheet: { ...stock.datasheet, factionSlug: 'drukhari' } }
    ]) {
      expect(collectionFit(collection([{ ...stock, ...change }]), [unit('one')]).valid).toBe(false);
    }
  });

  it('accepts only a single exact copy of a manual configured unit', () => {
    const manual = { ...unit('one'), selectedWargear: boyz().wargear.slice(0, 1) };
    const source = collection([], [{ ...manual, id: 'item', state: 'built' }]);
    expect(collectionFit(source, [manual])).toMatchObject({ valid: true, availableItems: [] });
    expect(collectionFit(source, [manual, { ...manual, id: 'two' }]).valid).toBe(false);
    expect(collectionFit(source, [unit('other')]).valid).toBe(false);
    expect(collectionFit(source, [{ ...manual, modelCost: boyz(2).modelCosts[0] }]).valid).toBe(
      false
    );
  });

  it('splits configured stock but cannot reserve the whole unit a second time', () => {
    const item: depot.CollectionUnit = { ...unit('item', boyz(2)), state: 'parade-ready' };
    const source = collection([], [item]);
    expect(collectionFit(source, [unit('one')])).toMatchObject({
      valid: true,
      remaining: [{ quantity: 1, state: 'parade-ready' }],
      availableItems: []
    });
    expect(
      collectionFit(source, [unit('one')], { reservedItems: new Map([['item', 'copy']]) }).valid
    ).toBe(false);
  });

  it('pools hobby states and returns only the edited unit’s own reservation', () => {
    const source = collection([lot(3), { ...lot(4), id: 'painted', state: 'battle-ready' }]);
    const fit = collectionFit(source, [unit('one', boyz(2)), unit('two', boyz(4))], {
      editingId: 'two'
    });
    expect([...groupKits(fit.remaining).groups.values()]).toMatchObject([{ quantity: 5 }]);
  });

  it('can reassign a compatible lot to the unit that has no other option', () => {
    const other = boyz(1, 'other');
    // The anonymous equipment ids match by name only across sheets. They
    // cannot satisfy a request by id on their own sheet.
    const substitute = lot(1, other);
    substitute.equipment = substitute.equipment.map((item) => ({ ...item, id: 'old-' + item.id }));
    const source = collection([lot(1), substitute]);
    const first = unit('first');
    const second = unit('second', other);
    expect(collectionFit(source, [first, second]).valid).toBe(true);
    expect(collectionFit(source, [second, first]).valid).toBe(true);
    expect(collectionFit(source, [second, first, unit('third')]).valid).toBe(false);
  });
});
