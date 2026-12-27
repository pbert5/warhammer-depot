import { expect, it } from 'vitest';
import { createMockDatasheet, createMockRosterUnit } from '@/test/mock-data';
import { battleLoadout } from './attacks';
import { readHistory, recordDamage } from './damage-history';

const squad = {
  ...battleLoadout(createMockRosterUnit({ datasheet: createMockDatasheet() })),
  models: ['Captain 1', 'Captain 2'].map(key => ({ key, equipment: [] })),
  dead: new Set<string>(),
  wounds: { 'Captain 1': 2 }
};

it('records one entry for all changed models and ignores unchanged wounds', () => {
  expect(recordDamage(squad, squad.dead, squad.wounds)).toEqual([]);
  const dead = new Set(['Captain 1']);
  const wounds = { 'Captain 2': 3 };
  const history = recordDamage(squad, dead, wounds);
  expect(history).toHaveLength(1);
  expect(history[0]).toMatchObject({
    summary: '−3 W · 1 killed',
    details: 'Captain 1 2 → 0 (dead), Captain 2 4 → 3'
  });
  const restored = recordDamage({ ...squad, history, dead, wounds }, new Set(), {});
  expect(restored.map(entry => entry.summary)).toEqual(['+5 W · 1 revived', '−3 W · 1 killed']);
});

it('keeps only the latest 100 valid entries and handles legacy storage', () => {
  expect(readHistory(undefined)).toEqual([]);
  const entries = Array.from({ length: 101 }, (_, at) => ({ at, summary: '+1 W', details: 'Captain 1 3 → 4' }));
  expect(readHistory([null, { at: 1 }, ...entries])).toEqual(entries.slice(0, 100));
});
