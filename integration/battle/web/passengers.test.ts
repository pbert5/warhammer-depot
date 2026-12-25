import { describe, expect, it } from 'vitest';
import type { depot } from '@depot/core';
import { createMockDatasheet, createMockRoster, createMockRosterUnit } from '@/test/mock-data';
import { battleLoadout } from './attacks';
import { carrierChain, replacePassengers, transportPlan } from './passengers';

function plan(transports: depot.TransportAssignment[]) {
  const units = ['a', 'b', 'squad'].map((id) => createMockRosterUnit({
    id,
    datasheet: createMockDatasheet({
      name: id === 'squad' ? 'Squad' : 'Carrier',
      transport: id === 'a' ? 'Capacity from datasheet' : '',
      keywords: id === 'b' ? [{ keyword: 'TRANSPORT', datasheetId: id, model: '', isFactionKeyword: 'false' }] : []
    })
  }));
  return transportPlan(createMockRoster({ units, transports }), units.map((unit) => ({
    ...battleLoadout(unit),
    models: ['A', 'B', 'C'].map((key) => ({ key, equipment: [] })),
    dead: new Set(['C'])
  })));
}

describe('passenger annotations', () => {
  it('recognises transport text and keyword-only fallback, numbering duplicate vehicles', () => {
    expect(plan([]).entries.map(({ label, carrier }) => [label, carrier])).toEqual([
      ['Carrier #1', true], ['Carrier #2', true], ['Squad', false]
    ]);
  });

  it('splits a whole unit without losing its casualties or duplicating a model', () => {
    const before = plan([{ transportId: 'a', unitId: 'squad' }]);
    const moved = replacePassengers(before, 'b', new Map([['squad', ['B']]]));
    expect(moved).toEqual([
      { transportId: 'a', unitId: 'squad', models: ['A', 'C'] },
      { transportId: 'b', unitId: 'squad', models: ['B'] }
    ]);
    expect(plan(moved).rides).toHaveLength(2);
    expect(replacePassengers(plan(moved), 'a', new Map([['squad', ['A','B','C']]])))
      .toEqual([{ transportId: 'a', unitId: 'squad' }]);
    expect(replacePassengers(plan(moved), 'b', new Map())).toEqual([moved[0]]);
  });

  it('ignores stale keys after a resize and excludes carriers further up a transport chain', () => {
    const current = plan([
      { transportId: 'a', unitId: 'b' },
      { transportId: 'b', unitId: 'squad', models: ['A', 'missing'] }
    ]);
    expect(current.rides[1].selected).toEqual(['A']);
    expect(carrierChain(current, 'b')).toEqual(new Set(['b', 'a']));
  });
});
