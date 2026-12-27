import { describe, expect, it } from 'vitest';
import { createMockDatasheet } from '@/test/mock-data';
import { transportCapacity, transportIssue } from './transport-rules';
import type { Entry } from './passengers';

function entry(
  id: string,
  name: string,
  transport = '',
  keywords: string[] = [],
  models = ['Model']
): Entry {
  const sheet = createMockDatasheet({
    name,
    transport,
    keywords: keywords.map((keyword) => ({
      keyword,
      datasheetId: id,
      model: '',
      isFactionKeyword: 'false'
    }))
  });
  return {
    id,
    label: name,
    sheet,
    equipment: [],
    bodyguard: undefined,
    carrier: Boolean(transport),
    models: models.map((key) => ({ key, equipment: [] }))
  };
}

describe('transport restrictions', () => {
  it('reports a simple model-space capacity for organizer summaries', () => {
    const carrier = entry('c', 'Truck', 'This model has a transport capacity of 12 models.');
    const squad = entry('s', 'Squad', '', [], ['A', 'B']);
    expect(transportCapacity(carrier, [{ passenger: squad, selected: ['A', 'B'] }])).toBe('2/12 used · 10 left');
    const weighted = entry('w', 'Truck', 'This model has a transport capacity of 2 models. Each Ogryn model takes up the space of 3 models.');
    const ogryn = entry('o', 'Ogryn', '', [], ['O']);
    expect(transportCapacity(weighted, [{ passenger: ogryn, selected: ['O'] }])).toBe('3/2 used · 0 left');
  });
  it('enforces faction and role restrictions', () => {
    const carrier = entry(
      'c',
      'Carrier',
      'This model has a transport capacity of 6 Astra Militarum Infantry models.'
    );
    const good = entry('g', 'Squad', '', ['ASTRA MILITARUM', 'INFANTRY']);
    const bad = entry('b', 'Squad', '', ['ADEPTA SORORITAS', 'INFANTRY']);
    expect(transportIssue(carrier, [{ passenger: good, selected: ['Model'] }])).toBeUndefined();
    expect(transportIssue(carrier, [{ passenger: bad, selected: ['Model'] }])).toMatch(
      /requirements/
    );
  });

  it('enforces exact unit lists, exclusions, model weights and capacity', () => {
    const carrier = entry(
      'c',
      'Carrier',
      'This model has a transport capacity of 3 Astra Militarum Infantry models. Each Ogryn model takes up the space of 3 models. It cannot transport Artillery models.'
    );
    const ogryn = entry('o', 'Ogryn Squad', '', ['ASTRA MILITARUM', 'INFANTRY'], ['Ogryn']);
    expect(transportIssue(carrier, [{ passenger: ogryn, selected: ['Ogryn'] }])).toBeUndefined();
    expect(transportIssue(carrier, [{ passenger: ogryn, selected: ['Ogryn', 'Ogryn'] }])).toMatch(
      /room/
    );
    const artillery = entry(
      'a',
      'Battery',
      '',
      ['ASTRA MILITARUM', 'INFANTRY', 'ARTILLERY'],
      ['Model']
    );
    expect(transportIssue(carrier, [{ passenger: artillery, selected: ['Model'] }])).toMatch(
      /cannot transport/
    );
  });

  it('checks exact named lists and never guesses missing rules', () => {
    const carrier = entry(
      'c',
      'Storm',
      'This model has a transport capacity of 6 models. It can only transport Scout Squad, Scout Sniper Squad and Sergeant Telion models.'
    );
    const squad = entry('s', 'Scout Squad');
    const manifest = [{ passenger: squad, selected: ['Model'] }];
    expect(transportIssue(carrier, manifest)).toBeUndefined();
    carrier.sheet.transport =
      'This model has a transport capacity of 6 models from the following units: Scout Squad, The Visarch, Yvraine.';
    expect(transportIssue(carrier, manifest)).toBeUndefined();
    expect(
      transportIssue(carrier, [{ passenger: entry('v', 'The Visarch'), selected: ['The Visarch'] }])
    ).toBeUndefined();
    squad.sheet.name = 'Scout Squad Veterans';
    expect(transportIssue(carrier, manifest)).toMatch(/requirements/);
    expect(transportIssue(entry('x', 'Unknown'), manifest)).toMatch(/unavailable/);
  });

  it('distinguishes model roles, slash exclusions and weighted slots', () => {
    const carrier = entry(
      'c',
      'Trukk',
      'This model has a transport capacity of 2 Orks Infantry models. It cannot transport Ghazghkull Thraka/Jump Pack models. Each Mega Armour model takes up the space of 2 models.'
    );
    const passenger = entry('s', 'Mob', '', ['Orks', 'Infantry']);
    for (const [model, keyword] of [
      ['Boss', 'Mega Armour'],
      ['Stormboy', 'Jump Pack']
    ]) {
      passenger.sheet.keywords.push({
        model,
        keyword,
        datasheetId: 's',
        isFactionKeyword: 'false'
      });
    }
    const issue = (...selected: string[]) => transportIssue(carrier, [{ passenger, selected }]);
    expect(issue('Boy 1', 'Boy 2')).toBeUndefined();
    expect(issue('Boss 1', 'Boy 1')).toMatch(/room/);
    expect(issue('Stormboy 1')).toMatch(/jump pack/);
  });

  it('reduces the infantry limit when the shared dreadnought bay is occupied', () => {
    const carrier = entry(
      'c',
      'Carrier',
      'This model has a transport capacity of 12 Adeptus Custodes Infantry models. This model can also transport 1 Venerable Contemptor Dreadnought, 1 Contemptor-Achillus Dreadnought or 1 Contemptor Galatus-Dreadnought; while doing so, its transport capacity is reduced to 6 ADEPTUS CUSTODES INFANTRY models.'
    );
    const dread = entry('d', 'Contemptor-Achillus Dreadnought');
    const passenger = entry('i', 'Squad', '', ['Adeptus Custodes', 'Infantry']);
    const check = (n: number) =>
      transportIssue(carrier, [
        { passenger: dread, selected: ['Dread'] },
        { passenger, selected: Array.from({ length: n }, (_, i) => 'Guard ' + i) }
      ]);
    expect(check(6)).toBeUndefined();
    expect(transportCapacity(carrier, [{ passenger: dread, selected: ['Dread'] }])).toContain('0/6 used · 6 left');
    expect(check(7)).toMatch(/room for 6/);
  });

  it('supports alternative roles and separate dreadnought capacity', () => {
    const carrier = entry(
      'c',
      'Carrier',
      'This model has a transport capacity of 1 Orks Infantry or Orks Mounted model and 1 Dreadnought model.'
    );
    const passenger = entry('s', 'Rider', '', ['Orks', 'Mounted']);
    const dread = entry('d', 'Walker', '', ['Dreadnought']);
    expect(
      transportIssue(carrier, [
        { passenger, selected: ['Rider'] },
        { passenger: dread, selected: ['Walker'] }
      ])
    ).toBeUndefined();
  });
});
