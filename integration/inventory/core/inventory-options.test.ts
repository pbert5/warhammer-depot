import { describe, expect, it } from 'vitest';
import type { Datasheet, InventoryLot, ModelCost } from '../types/depot.js';
import {
  assembleModels,
  inventoryComposition,
  inventoryOptions,
  inventoryUnitSizes
} from './inventory-options.js';

const cost = (description: string, points = '180'): ModelCost => ({
  datasheetId: 'boyz',
  line: description,
  description,
  cost: points
});
const boyz = (): Datasheet => ({
  id: 'boyz',
  slug: 'boyz',
  name: 'Boyz',
  factionId: 'orks',
  factionSlug: 'orks',
  sourceId: 's',
  legend: '',
  isSupport: false,
  loadout:
    'Every Nob is equipped with: 1 Kustom Choppa; 1 Kombi-skorcha. Every Boy is equipped with: 1 Choppa; 1 Shoota; 1 Slugga.',
  transport: '',
  virtual: false,
  leaderHead: '',
  leaderFooter: '',
  damagedW: '',
  damagedDescription: '',
  link: '',
  abilities: [],
  keywords: [],
  models: [],
  options: [
    {
      description:
        'Any number of Nob models can each have their Kustom Choppa and Kombi-skorcha replaced with 1 Big Choppa.'
    },
    {
      description:
        'Any number of Nob models can each have their Kustom Choppa replaced with 1 Power Klaw.'
    },
    {
      description:
        'Any number of Nob models can each have their Kombi-skorcha replaced with one of the following:<ul><li>1 Kombi-rokkit</li><li>1 Kustom Shoota</li></ul>'
    }
  ],
  wargear: [
    'Power Klaw',
    'Kustom Choppa',
    'Kombi-skorcha',
    'Choppa',
    'Shoota',
    'Slugga',
    'Big Choppa',
    'Kombi-rokkit',
    'Kustom Shoota'
  ].map((name) => ({
    id: name,
    datasheetId: 'boyz',
    line: name,
    name,
    type: 'Mixed',
    profiles: []
  })),
  unitComposition: [{ description: '1-2 Nob models' }, { description: '9-18 Boy models' }],
  modelCosts: [cost('10 models', '90'), cost('20 models', '180')],
  stratagemIds: [],
  leaders: [],
  isForgeWorld: false,
  isLegends: false
});
const lot = (
  sheet: Datasheet,
  role: string,
  loadout: string,
  equipment: InventoryLot['equipment'],
  quantity: number
): InventoryLot => ({
  id: `${role}-${loadout}-${quantity}`,
  datasheet: sheet,
  role,
  loadout,
  quantity,
  state: 'built',
  equipment
});

describe('inventory loadout catalogue', () => {
  it('keeps 10 and 20 model role composition exact', () => {
    const sheet = boyz();
    expect(inventoryComposition(sheet, sheet.modelCosts[0])).toEqual([
      { role: 'Nob', quantity: 1 },
      { role: 'Boy', quantity: 9 }
    ]);
    expect(inventoryComposition(sheet, sheet.modelCosts[1])).toEqual([
      { role: 'Nob', quantity: 2 },
      { role: 'Boy', quantity: 18 }
    ]);
  });
  it('includes a simultaneous Nob Power Klaw and Kombi-rokkit permutation', () => {
    const nob = inventoryOptions(boyz()).find((entry) => entry.role === 'Nob');
    expect(
      nob?.variants.some(
        (variant) =>
          variant.loadout.includes('Power Klaw') && variant.loadout.includes('Kombi-rokkit')
      )
    ).toBe(true);
  });
  it('rejects partial or invalid assemblies and builds a complete ten model unit', () => {
    const sheet = boyz();
    const standard = inventoryOptions(sheet).flatMap((entry) =>
      entry.variants
        .filter((variant) => variant.loadout === 'Standard')
        .map((variant) => ({ role: entry.role, variant }))
    );
    const lots = standard.map(({ role, variant }) =>
      lot(sheet, role, variant.loadout, variant.equipment, role === 'Nob' ? 1 : 9)
    );
    expect(assembleModels(sheet, sheet.modelCosts[0], lots)).not.toBeNull();
    expect(assembleModels(sheet, sheet.modelCosts[0], lots.slice(0, 1))).toBeNull();
    expect(
      assembleModels(sheet, { ...sheet.modelCosts[0], description: '11 models' }, lots)
    ).toBeNull();
  });
});

it('offers distinct sizes across price brackets without requiring parsed equipment', () => {
  const sheet = boyz();
  sheet.loadout = '';
  sheet.modelCosts.push(cost('10 models', '100'), cost('per weapon', '5'), cost('15 models'));
  const sizes = inventoryUnitSizes(sheet);
  expect(sizes.map((s) => s.size)).toEqual([10, 15, 20]);
  expect(sizes[0].rows).toEqual([
    { role: 'Nob', quantity: 1 },
    { role: 'Boy', quantity: 9 }
  ]);
  expect(sizes[1].rows).toEqual([]);
  expect(sizes[2].rows).toEqual([
    { role: 'Nob', quantity: 2 },
    { role: 'Boy', quantity: 18 }
  ]);
});
