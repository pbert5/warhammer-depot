import type { depot } from '@depot/core';
import { describe, expect, it } from 'vitest';
import {
  collectionPointsDatasheetKey,
  estimateConfiguredUnits,
  estimateDepotInventory,
  groupInventoryForEstimate
} from './collection-points';

const reference: depot.DatasheetRef = {
  id: 'boyz',
  name: 'Boyz',
  slug: 'boyz',
  factionSlug: 'orks'
};

const cost = (description: string, points: string, section?: string): depot.ModelCost => ({
  datasheetId: reference.id,
  line: '1',
  cost: points,
  description,
  section
});

const sheet = (...modelCosts: depot.ModelCost[]) =>
  ({ ...reference, modelCosts }) as depot.Datasheet;

const lot = (
  id: string,
  quantity: number,
  state: depot.CollectionUnitState,
  datasheet = reference
): depot.InventoryLot => ({
  id,
  datasheet,
  quantity,
  state,
  role: '',
  loadout: null,
  equipment: []
});

describe('40K collection point estimates', () => {
  it('groups stock across build states by faction and datasheet ID', () => {
    const differentFaction = { ...reference, factionSlug: 'another-faction' };
    const source = [
      lot('unsorted', 12, 'sprue'),
      lot('sorted', 11, 'battle-ready'),
      lot('other', 20, 'built', differentFaction)
    ];
    expect(groupInventoryForEstimate(source)).toEqual([
      { reference, quantity: 23 },
      { reference: differentFaction, quantity: 20 }
    ]);
    expect(source[0].quantity).toBe(12);
  });

  it('uses complete published sizes, prefers fewer squads, and reports leftovers', () => {
    expect(
      estimateDepotInventory(
        { reference, quantity: 23 },
        sheet(cost('10 models', '90'), cost('20 models', '180'))
      )
    ).toEqual({
      key: collectionPointsDatasheetKey(reference),
      name: reference.name,
      owned: 23,
      groups: [{ quantity: 1, label: '20 models', pointsEach: 180 }],
      uncounted: 3
    });
  });

  it('fits a better mix than taking the largest unit first', () => {
    const profile = sheet(
      cost('2 models', '75'),
      cost('3 models', '110'),
      cost('5 models', '185'),
      cost('6 models', '225')
    );
    expect(estimateDepotInventory({ reference, quantity: 7 }, profile)).toMatchObject({
      uncounted: 0,
      groups: [
        { quantity: 1, label: '5 models', pointsEach: 185 },
        { quantity: 1, label: '2 models', pointsEach: 75 }
      ]
    });
  });

  it('uses listed copy brackets after configured units and groups copies with the same cost', () => {
    const profile = sheet(
      cost('1 model', '125', 'YOUR 1ST TO 2ND UNITS COST'),
      cost('1 model', '140', 'YOUR 3RD + UNIT COSTS')
    );
    expect(estimateDepotInventory({ reference, quantity: 4 }, profile, 1).groups).toEqual([
      { quantity: 1, label: '1 model', pointsEach: 125 },
      { quantity: 3, label: '1 model', pointsEach: 140 }
    ]);
  });

  it('reads named compositions and excludes add-on, wargear and unpriced rows', () => {
    const profile = sheet(
      cost('1 Sword Brother, 4 Neophytes, 5 Initiates', '150'),
      cost('1 Sword Brother, 8 Neophytes, 11 Initiates', '290'),
      cost('+ <!-- -->1 Invader ATV', '60'),
      cost('per Thunder Hammer', '5', 'WARGEAR OPTIONS'),
      cost('12 models', '')
    );
    expect(estimateDepotInventory({ reference, quantity: 12 }, profile)).toMatchObject({
      uncounted: 2,
      groups: [{ quantity: 1, label: '1 Sword Brother, 4 Neophytes, 5 Initiates', pointsEach: 150 }]
    });
    const gretchin = sheet(cost('10 Gretchin', '45'), cost('20 Gretchin', '80'));
    expect(estimateDepotInventory({ reference, quantity: 20 }, gretchin).groups).toEqual([
      { quantity: 1, label: '20 Gretchin', pointsEach: 80 }
    ]);
  });

  it('chooses the lower published points for equal-sized alternatives', () => {
    const profile = sheet(cost('3 Headtakers, 3 Wolves', '115'), cost('6 Headtakers', '170'));
    expect(estimateDepotInventory({ reference, quantity: 6 }, profile).groups).toEqual([
      { quantity: 1, label: '3 Headtakers, 3 Wolves', pointsEach: 115 }
    ]);
  });

  it('reports missing catalogue coverage separately from a shortage', () => {
    const stock = { reference, quantity: 2 };
    expect(estimateDepotInventory(stock, null)).toMatchObject({
      uncounted: 2,
      groups: [],
      note: 'Datasheet unavailable.'
    });
    expect(
      estimateDepotInventory(stock, sheet(cost('5 models', ''), cost('+ 2 companions', '10')))
    ).toMatchObject({
      uncounted: 2,
      groups: [],
      note: 'No unit size with catalogue points.'
    });
    expect(estimateDepotInventory(stock, sheet(cost('5 models', '75')))).toMatchObject({
      uncounted: 2,
      groups: [],
      note: 'Smallest listed size is 5 models.'
    });
  });

  it('estimates large inventory quantities with grouped copies', () => {
    const profile = sheet(cost('3 models', '80'), cost('6 models', '160'));
    expect(estimateDepotInventory({ reference, quantity: 6_000_004 }, profile)).toMatchObject({
      groups: [
        { quantity: 1_000_000, label: '6 models', pointsEach: 160 },
        { quantity: 1, label: '3 models', pointsEach: 80 }
      ],
      uncounted: 1
    });
  });

  it('prices configured units using their saved size, points, and selected wargear', () => {
    const datasheet = sheet(cost('per Paired Krumpas', '5', 'WARGEAR OPTIONS'));
    const selectedWargear = [{ name: 'Paired Krumpas', bearers: ['A', 'B'] }] as depot.Wargear[];
    const item: depot.CollectionUnit = {
      id: 'configured',
      datasheet,
      state: 'parade-ready',
      modelCost: cost('5 models', '125'),
      selectedWargear
    };
    expect(
      estimateConfiguredUnits([
        item,
        { ...item, id: 'copy' },
        { ...item, id: 'unpriced', modelCost: cost('3 models', '') }
      ])
    ).toEqual([
      {
        key: `configured:${collectionPointsDatasheetKey(reference)}`,
        name: reference.name,
        owned: 13,
        groups: [{ quantity: 2, label: '5 models', pointsEach: 135 }],
        uncounted: 3,
        note: 'Configured units. Saved points unavailable for some models.'
      }
    ]);
  });
});
