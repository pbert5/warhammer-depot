import { expect, it } from 'vitest';
import { createMockDatasheet, createMockRosterUnit } from '@/test/mock-data';
import { battleLoadout } from './attacks';
import { allocateWounds, setModelWounds, toggleModelCasualty, unitHealth } from './battle';

const squad = {
  ...battleLoadout(createMockRosterUnit({ datasheet: createMockDatasheet() })),
  dead: new Set<string>(),
  wounds: { 'Captain 2': 2 }
};

it('retains other damage and revives a casualty at full strength', () => {
  const damaged = setModelWounds(squad, 'Captain 1', 2);
  expect(damaged.dead.size).toBe(0);
  const marked = toggleModelCasualty({ ...squad, ...damaged }, 'Captain 1');
  expect(marked.dead.has('Captain 1')).toBe(true);
  const restored = toggleModelCasualty({ ...squad, ...marked }, 'Captain 1');
  expect(restored.dead.size).toBe(0);
  expect(restored.wounds).toEqual(squad.wounds);
});

it('kills at zero hearts and revives on the first restored wound', () => {
  const dead = setModelWounds(squad, 'Captain 1', 0);
  expect(dead.dead.has('Captain 1')).toBe(true);
  const revived = setModelWounds({ ...squad, ...dead }, 'Captain 1', 1);
  expect(revived.dead.size).toBe(0);
  expect(revived.wounds['Captain 1']).toBe(1);
  expect(setModelWounds({ ...squad, ...revived }, 'Captain 1', 4).wounds).toEqual(squad.wounds);
});

it('finishes the wounded model first, then carries damage across living models', () => {
  const unit = {
    ...squad,
    models: ['Captain 1', 'Captain 2', 'Captain 3', 'Captain 4'].map(key => ({ key, equipment: [] })),
    dead: new Set(['Captain 3'])
  };
  expect(unitHealth(unit)).toEqual({ remaining: 10, maximum: 16 });
  const hit = allocateWounds(unit, 7)!;
  expect(unitHealth({ ...unit, ...hit })).toEqual({ remaining: 3, maximum: 16 });
  expect(hit.changed).toEqual(['Captain 2', 'Captain 1', 'Captain 4']);
  expect(hit.dead).toEqual(new Set(['Captain 1', 'Captain 2', 'Captain 3']));
  expect(hit.wounds['Captain 4']).toBe(3);
  const healed = allocateWounds({ ...unit, ...hit }, 20, true)!;
  expect(healed.applied).toBe(1);
  expect(healed.dead).toEqual(hit.dead);
  expect(healed.wounds['Captain 4']).toBeUndefined();
  expect(allocateWounds(unit, 100)?.applied).toBe(10);
  expect(unit.dead.size).toBe(1);
});

it('does not invent HP for missing profiles or empty model lists', () => {
  expect(unitHealth({ ...squad, models: [] })).toBeNull();
  const unit = createMockRosterUnit({ datasheet: createMockDatasheet({ models: [] }) });
  expect(unitHealth({ ...squad, unit, models: [{ key: 'Unknown 1', equipment: [] }] })).toBeNull();
});
