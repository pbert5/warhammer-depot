import { describe, expect, it } from 'vitest';
import type { depot } from '@depot/core';
import { createMockDatasheet, createMockRosterUnit, mockDatasheet } from '@/test/mock-data';
import { attackRows, battleLoadout } from './attacks';

function weapon(name: string, a: string, bearers?: string[]): depot.Wargear {
  const base = mockDatasheet.wargear[0];
  return {
    ...base,
    id: name,
    name,
    bearers,
    profiles: [{ ...base.profiles[0], name, a, bsWs: '3' }]
  };
}

function squad(weapons: depot.Wargear[], casualties: string[] = [], description = '3 models') {
  const datasheet = createMockDatasheet({
    loadout: 'Every model is equipped with: 1 Rifle.',
    unitComposition: ['1 Sergeant', '2 Warrior models'].map((text, i) => ({
      datasheetId: 'd',
      line: String(i),
      description: text
    })),
    wargear: [weapon('Rifle', '2'), weapon('Gun', '3')],
    options: []
  });
  const unit = createMockRosterUnit({
    datasheet,
    modelCost: { ...datasheet.modelCosts[0], description },
    selectedWargear: weapons
  });
  return { ...battleLoadout(unit), dead: new Set(casualties) };
}

describe('surviving attacks', () => {
  it('keeps the editor’s role ordinals and removes only the dead specialist’s copies', () => {
    const gear = [
      weapon('Rifle', '2', ['Warrior 1', 'Warrior 2']),
      weapon('Gun', '3', ['Warrior 2', 'Warrior 2'])
    ];
    const full = squad(gear);
    expect(full.models.map((m) => m.key)).toEqual(['Sergeant 1', 'Warrior 1', 'Warrior 2']);
    expect(full.models[2].equipment).toEqual(['Rifle', 'Gun ×2']);
    expect(attackRows(full).map((row) => row.attacks)).toEqual(['4', '6']);
    expect(attackRows(squad(gear, ['Warrior 2']))).toMatchObject([
      { name: 'Rifle', attacks: '2', skill: '3+' }
    ]);
    expect(
      attackRows(
        squad(
          gear,
          full.models.map((m) => m.key)
        )
      )
    ).toEqual([]);
  });

  it('keeps alternate profiles separate and labels automatic hits', () => {
    const gun = weapon('Gun', 'D6+1', ['Warrior 1', 'Warrior 2']);
    gun.profiles[0].description = 'TORRENT';
    gun.profiles.push({ ...gun.profiles[0], name: 'Gun - focused', a: '2', description: '' });
    expect(attackRows(squad([gun]))).toMatchObject([
      { attacks: '2 × (D6+1)', skill: 'Auto', note: 'Profile choice' },
      { attacks: '4', skill: '3+', name: 'Gun - focused', note: 'Profile choice' }
    ]);
  });

  it('uses legacy defaults only for an exact match', () => {
    expect(attackRows(squad([weapon('Rifle', '2')], ['Warrior 1']))[0].attacks).toBe('4');
    expect(attackRows(squad([weapon('Gun', '3')]))[0].note).toContain('Per weapon');
    expect(attackRows(squad([]))).toEqual([]);
  });

  it('keeps manual quantities at full strength and avoids guessing who died', () => {
    const gear = [weapon('Gun', '3', ['Unit', 'Unit'])];
    expect(attackRows(squad(gear))[0].attacks).toBe('6');
    expect(attackRows(squad(gear, ['Warrior 1']))[0]).toMatchObject({
      attacks: '3',
      note: 'Per weapon · bearer unknown'
    });
  });

  it('counts named brackets without mistaking cost modifiers for miniatures', () => {
    expect(squad([], [], '3 Wolf Guard Headtakers, 3 Hunting Wolves').models).toHaveLength(6);
    expect(squad([], [], 'per Battle cannon').models).toEqual([]);
  });
});
