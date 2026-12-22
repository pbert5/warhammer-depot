import { describe, expect, it } from 'vitest';
import type { Datasheet, ModelCost, Wargear } from '../types/depot.js';
import { getMinimumNumericPoints, modelCostsForOrdinal, unitPoints } from './model-costs.js';

const weapon = (name: string, bearers?: string[]): Wargear =>
  ({
    id: `ds-1:${name.toLowerCase().replaceAll(' ', '-')}`,
    datasheetId: 'ds-1',
    line: '1',
    name,
    type: 'Ranged',
    profiles: [],
    ...(bearers ? { bearers } : {})
  }) as Wargear;

const cost = (description: string, points: string, section?: string): ModelCost => ({
  datasheetId: 'ds-1',
  line: '1',
  description,
  cost: points,
  ...(section ? { section } : {})
});

const datasheet = (modelCosts: ModelCost[]): Datasheet => ({
  id: 'ds-1',
  slug: 'test-unit',
  name: 'Test Unit',
  factionId: 'f',
  factionSlug: 'f',
  sourceId: 's',
  legend: '',
  isSupport: false,
  loadout: '',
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
  options: [],
  wargear: [],
  unitComposition: [],
  modelCosts,
  stratagemIds: [],
  leaders: [],
  isForgeWorld: false,
  isLegends: false
});

describe('unitPoints', () => {
  it('adds selected WARGEAR OPTIONS by bearer count and ignores size rows', () => {
    const modelCosts = [
      cost('10 models', '85'),
      cost('per Big Shoota', '5', 'WARGEAR OPTIONS'),
      cost('per Big Shoota', '5', 'WARGEAR OPTIONS'),
      cost('per Killsaw', '10', 'OTHER')
    ];
    const unit = {
      datasheet: datasheet(modelCosts),
      modelCost: modelCosts[0],
      selectedWargear: [weapon('Big Shoota', ['Boy 1', 'Boy 2'])]
    };
    expect(unitPoints(unit)).toBe(95);
    expect(getMinimumNumericPoints(modelCosts)).toBe(85);
    expect(modelCostsForOrdinal(modelCosts)).toEqual([modelCosts[0]]);
  });

  it('keeps legacy selections at quantity one and does not mutate inputs', () => {
    const modelCosts = [cost('1 model', '100'), cost('per Plasma Gun', '10', 'WARGEAR OPTIONS')];
    const selectedWargear = [weapon('Plasma Gun')];
    const snapshot = structuredClone(selectedWargear);
    expect(
      unitPoints({ datasheet: datasheet(modelCosts), modelCost: modelCosts[0], selectedWargear })
    ).toBe(110);
    expect(selectedWargear).toEqual(snapshot);
  });
});
