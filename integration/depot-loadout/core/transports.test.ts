import { describe, expect, it } from 'vitest';
import type { Roster, RosterUnit } from '../types/depot.js';
import { normalizeTransportAssignments } from './transports.js';
import { toStoredRoster } from './saved.js';
import { createRosterDuplicate, generateRosterShareText } from './roster.js';

const unit = (id: string, name = id): RosterUnit => ({
  id,
  datasheet: { name } as RosterUnit['datasheet'],
  modelCost: { description: '1 model', cost: '0' } as RosterUnit['modelCost'],
  selectedWargear: []
});
const roster = (transports: unknown): Roster => ({
  id: 'r',
  name: 'R',
  factionId: 'f',
  detachments: [],
  points: { current: 0, max: 2000 },
  units: [unit('ride'), unit('squad'), unit('other')],
  enhancements: [],
  transports: transports as Roster['transports']
});

describe('transport annotation persistence helpers', () => {
  it('drops malformed, missing, self, and duplicate passenger references', () => {
    expect(
      normalizeTransportAssignments(
        [
          { transportId: 'ride', unitId: 'squad', models: [' Nob 1 ', 'Nob 1'] },
          { transportId: 'ride', unitId: 'squad' },
          { transportId: 'missing', unitId: 'other' },
          { transportId: 'ride', unitId: 'ride' },
          { transportId: 'ride', unitId: 'other', models: [] },
          null
        ],
        [unit('ride'), unit('squad'), unit('other')]
      )
    ).toEqual([{ transportId: 'ride', unitId: 'squad', models: ['Nob 1'] }]);
  });

  it('preserves disjoint model splits across multiple rides', () => {
    expect(
      normalizeTransportAssignments(
        [
          { transportId: 'ride', unitId: 'squad', models: ['Model 1'] },
          { transportId: 'other', unitId: 'squad', models: ['Model 2'] }
        ],
        [unit('ride'), unit('squad'), unit('other')]
      )
    ).toEqual([
      { transportId: 'ride', unitId: 'squad', models: ['Model 1'] },
      { transportId: 'other', unitId: 'squad', models: ['Model 2'] }
    ]);
  });

  it('ignores malformed model lists and prevents a second ride for a whole unit', () => {
    expect(
      normalizeTransportAssignments(
        [
          { transportId: 'ride', unitId: 'squad', models: 'Model 1' },
          { transportId: 'other', unitId: 'squad' },
          { transportId: 'ride', unitId: 'squad', models: ['Model 1'] }
        ],
        roster([]).units
      )
    ).toEqual([{ transportId: 'other', unitId: 'squad' }]);
  });

  it('rejects cycles and groups separate models in the same vehicle', () => {
    expect(
      normalizeTransportAssignments(
        [
          { transportId: 'ride', unitId: 'squad', models: ['Model 1'] },
          { transportId: 'ride', unitId: 'squad', models: ['Model 2'] },
          { transportId: 'other', unitId: 'ride' },
          { transportId: 'squad', unitId: 'other' }
        ],
        roster([]).units
      )
    ).toEqual([
      { transportId: 'ride', unitId: 'squad', models: ['Model 1', 'Model 2'] },
      { transportId: 'other', unitId: 'ride' }
    ]);
  });

  it('stores, duplicates, and shares transport references', () => {
    const source = roster([{ transportId: 'ride', unitId: 'squad' }]);
    const stored = toStoredRoster(source);
    expect(stored.transports).toEqual([{ transportId: 'ride', unitId: 'squad' }]);
    const copy = createRosterDuplicate(source);
    expect(copy.transports).toEqual([{ transportId: copy.units[0].id, unitId: copy.units[1].id }]);
    const text = generateRosterShareText({
      ...source,
      units: [unit('ride', 'Rhino'), unit('ride-2', 'Rhino'), unit('squad')],
      transports: [{ transportId: 'ride', unitId: 'squad' }]
    });
    expect(text).toContain('[Transport] Rhino #1');
  });
});
