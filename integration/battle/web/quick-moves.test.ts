import { describe, expect, it } from 'vitest';
import type { depot } from '@depot/core';
import { createMockDatasheet, createMockRoster, createMockRosterUnit } from '@/test/mock-data';
import { battleLoadout } from './attacks';
import { transportPlan } from './passengers';
import { movePassengers } from './quick-moves';

function plan(transports: depot.TransportAssignment[] = []) {
  const units = ['carrier', 'carrier2', 'squad', 'other'].map((id) =>
    createMockRosterUnit({
      id,
      datasheet: createMockDatasheet({
        name: id.startsWith('carrier') ? 'Carrier' : id === 'squad' ? 'Squad' : 'Other',
        transport: id.startsWith('carrier') ? 'This model has a transport capacity of 12 models.' : '',
        models: []
      })
    })
  );
  const squads = units.map((unit) => ({
    ...battleLoadout(unit),
    models: unit.id === 'squad'
      ? ['A', 'B', 'C'].map((key) => ({ key, equipment: [] }))
      : [{ key: 'one', equipment: [] }],
    dead: new Set<string>()
  }));
  return transportPlan(createMockRoster({ units, transports }), squads);
}

describe('quick transport moves', () => {
  it('moves one model while retaining the rest of its original ride', () => {
    expect(movePassengers(plan([{ transportId: 'carrier', unitId: 'squad', models: ['A', 'B'] }]), 'squad', ['B'], 'carrier2'))
      .toEqual([
        { transportId: 'carrier', unitId: 'squad', models: ['A'] },
        { transportId: 'carrier2', unitId: 'squad', models: ['B'] }
      ]);
  });

  it('expands a whole-squad ride when only one model leaves it', () => {
    expect(movePassengers(plan([{ transportId: 'carrier', unitId: 'squad' }]), 'squad', ['B'], 'carrier2'))
      .toEqual([
        { transportId: 'carrier', unitId: 'squad', models: ['A', 'C'] },
        { transportId: 'carrier2', unitId: 'squad', models: ['B'] }
      ]);
  });

  it('moves the whole squad and disembarks the whole squad', () => {
    expect(movePassengers(plan([{ transportId: 'carrier', unitId: 'squad' }]), 'squad', undefined, 'carrier2'))
      .toEqual([{ transportId: 'carrier2', unitId: 'squad' }]);
    expect(movePassengers(plan([{ transportId: 'carrier', unitId: 'squad' }]), 'squad', undefined, null))
      .toEqual([]);
  });

  it('checks existing seats and roles without losing an old illegal ride', () => {
    const current = plan([{ transportId: 'carrier', unitId: 'squad', models: ['A'] }]);
    current.byId.get('carrier')!.sheet.transport = 'This model has a transport capacity of 1 model.';
    expect(movePassengers(current, 'squad', ['B'], 'carrier')).toBeNull();
    current.byId.get('carrier')!.sheet.transport = 'This model has a transport capacity of 12 Orks Infantry models.';
    expect(movePassengers(current, 'squad', undefined, 'carrier')).toBeNull();
    expect(movePassengers(current, 'squad', undefined, null)).toEqual([]);
  });

  it('rejects unknown models, non-carriers, and circular rides', () => {
    const current = plan([{ transportId: 'carrier', unitId: 'squad' }]);
    expect(movePassengers(current, 'squad', ['missing'], 'carrier2')).toBeNull();
    expect(movePassengers(current, 'squad', ['A'], 'other')).toBeNull();
    expect(movePassengers(plan([{ transportId: 'squad', unitId: 'carrier' }]), 'carrier', undefined, 'squad')).toBeNull();
  });
});
