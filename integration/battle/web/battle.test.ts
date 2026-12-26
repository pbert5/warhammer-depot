import { expect, it } from 'vitest';
import { createMockDatasheet, createMockRosterUnit } from '@/test/mock-data';
import { battleLoadout } from './attacks';
import { setModelWounds, toggleModelCasualty } from './battle';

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
