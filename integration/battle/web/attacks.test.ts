import { describe, expect, it } from 'vitest';
import type { depot } from '@depot/core';
import { getDefaultWargearSelection } from '@depot/core/utils/wargear';
import { createMockDatasheet, createMockRosterUnit, mockDatasheet } from '@/test/mock-data';
import { attackRows, battleLoadout, modelRole } from './attacks';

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

function profileWeapon(
  name: string,
  details: Partial<depot.Wargear['profiles'][number]>,
  bearers?: string[]
): depot.Wargear {
  return {
    ...weapon(name, details.a ?? '1', bearers),
    profiles: [{ ...mockDatasheet.wargear[0].profiles[0], name, bsWs: '3', ...details }]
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
      { attacks: '2 × (D6+1)', skill: 'Auto', alternate: true },
      { attacks: '4', skill: '3+', name: 'Gun - focused', alternate: true }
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

describe('Burna Boyz starting wargear', () => {
  const datasheet = createMockDatasheet({
    wargear: [
      profileWeapon('Big shoota', { a: '3', type: 'Ranged' }),
      profileWeapon('Burna', { a: 'D6', type: 'Ranged', description: 'Torrent' }),
      profileWeapon('Close combat weapon', { a: '3', type: 'Melee' }),
      profileWeapon('Cuttin’ flames', { a: '2', type: 'Melee' }),
      profileWeapon('Rokkit launcha', { a: 'D3', type: 'Ranged' })
    ],
    unitComposition: ['1-2 Spanners', '4-8 Burna Boyz'].map((description, i) => ({
      datasheetId: 'd', line: String(i + 1), description
    })),
    loadout: '<b>Every Spanner is equipped with:</b> close combat weapon; big shoota. <br><br><b>Every Burna Boy is equipped with:</b> burna; cuttin’ flames.',
    options: [{
      datasheetId: 'd', line: '1', button: '',
      description: 'Any number of Spanners can each have their big shoota replaced with 1 rokkit launcha.'
    }]
  });
  const unit = (size: number, selectedWargear?: depot.Wargear[]) => {
    const modelCost = { ...datasheet.modelCosts[0], description: `${size} models` };
    return createMockRosterUnit({
      datasheet, modelCost, selectedWargear: selectedWargear ?? getDefaultWargearSelection(datasheet, modelCost)
    });
  };

  it.each([[5, 4], [10, 8]])('assigns each Burna Boy both weapons in a %i-model unit', (size, boys) => {
    const squad = battleLoadout(unit(size));
    expect(squad.weapons.map(({ name, bearers }) => [name, bearers?.length])).toEqual([
      ['Big shoota', size - boys], ['Burna', boys],
      ['Close combat weapon', size - boys], ['Cuttin’ flames', boys]
    ]);
    expect(squad.models.at(-1)?.equipment).toEqual(['Burna', 'Cuttin’ flames']);
    expect(squad.missingRequiredWeapons).toEqual([]);
    expect(squad.restoredStartingWargear).toBe(false);
  });

  it('flags and restores incomplete legacy defaults, then counts only surviving Burnas', () => {
    const legacy = getDefaultWargearSelection(datasheet);
    expect(legacy.map(({ name }) => name)).toEqual(['Big shoota', 'Close combat weapon']);
    const squad = battleLoadout(unit(5, legacy));
    expect(squad.restoredStartingWargear).toBe(true);
    expect(attackRows({ ...squad, dead: new Set(['Burna Boyz 1']) }).find((r) => r.name === 'Burna'))
      .toMatchObject({ attacks: '3 × D6', skill: 'Auto' });
    expect(legacy).toHaveLength(2);
  });

  it('flags omitted or short manual defaults and allows the Spanner’s replacement', () => {
    const selected = unit(5).selectedWargear;
    const replacement = { ...datasheet.wargear[4], bearers: ['Spanners 1'] };
    const custom = [...selected.filter(({ name }) => name !== 'Big shoota'), replacement];
    expect(battleLoadout(unit(5, custom)).missingRequiredWeapons).toEqual([]);
    const incomplete = custom.filter(({ name }) => name !== 'Cuttin’ flames').map((item) =>
      item.name === 'Burna' ? { ...item, bearers: ['Unit', 'Unit', 'Unit'] } : item
    );
    expect(battleLoadout(unit(5, incomplete))).toMatchObject({
      weapons: incomplete,
      restoredStartingWargear: false,
      missingRequiredWeapons: ['Burna ×1', 'Cuttin’ flames ×4']
    });
  });
});

it('counts regular melee once per wielder and keeps Extra Attacks separate', () => {
  const sword = weapon('Sword', '3', ['Warrior 1', 'Warrior 1']);
  const claws = weapon('Claws', '2', ['Warrior 1']);
  const axe = weapon('Axe', '4', ['Warrior 1']);
  for (const item of [sword, claws, axe]) item.profiles[0].type = 'Melee';
  claws.profiles[0].description = 'Extra Attacks';
  expect(attackRows(squad([sword, claws, axe]))).toMatchObject([
    { name: 'Sword', attacks: '3', extra: false },
    { name: 'Claws', attacks: '2', extra: true },
    { name: 'Axe', attacks: '4', extra: false }
  ]);
});

describe('weapon conditions and sources', () => {
  it('normalizes profile condition fields and parses weapon keywords', () => {
    const gun = profileWeapon(
      'Big Gun',
      {
        range: '36"',
        ap: '-2',
        d: 'D6',
        description: 'BLAST RAPID FIRE D6 + 3 TORRENT'
      },
      ['Warrior 1']
    );
    const [row] = attackRows(squad([gun]));
    expect(row).toMatchObject({
      range: '36"',
      ap: '-2',
      damage: 'D6',
      blast: true,
      torrent: true,
      rapidFire: 'D6+3'
    });
  });

  it('groups surviving assigned bearers by role while retaining duplicate copies', () => {
    const gun = profileWeapon('Gun', { d: '2' }, ['Warrior 1', 'Warrior 2', 'Warrior 2']);
    const [full] = attackRows(squad([gun]));
    expect(full.sources).toEqual([{ role: 'Warrior', modelKeys: ['Warrior 1', 'Warrior 2'], copies: 3 }]);
    const [reduced] = attackRows(squad([gun], ['Warrior 2']));
    expect(reduced.sources).toEqual([{ role: 'Warrior', modelKeys: ['Warrior 1'], copies: 1 }]);
    expect(attackRows(squad([profileWeapon('Gun', { d: '2' }, ['Unknown'])]))[0].sources).toEqual(
      []
    );
  });

  it('marks overlapping melee and pistol choices, while leaving unrelated ranged weapons alone', () => {
    const sword = profileWeapon('Sword', { type: 'Melee' }, ['Warrior 1']);
    const axe = profileWeapon('Axe', { type: 'Melee' }, ['Warrior 1']);
    const pistol = profileWeapon('Pistol', { description: 'PISTOL' }, ['Warrior 1']);
    const rifle = profileWeapon('Rifle', {}, ['Warrior 1']);
    const rows = attackRows(squad([sword, axe, pistol, rifle]));
    expect(rows.find((row) => row.name === 'Sword')?.choice).toBe(true);
    expect(rows.find((row) => row.name === 'Axe')?.choice).toBe(true);
    expect(rows.find((row) => row.name === 'Pistol')?.choice).toBe(true);
    expect(rows.find((row) => row.name === 'Rifle')?.choice).toBe(true);
  });

  it('exposes stable role labels and conservatively marks unknown melee choices', () => {
    expect(modelRole('Beast Snagga Boy 4')).toBe('Beast Snagga Boy');
    expect(modelRole('Model')).toBe('Model');
    const rows = attackRows(
      squad([profileWeapon('Sword', { type: 'Melee' }), profileWeapon('Axe', { type: 'Melee' })])
    );
    expect(rows.every((row) => row.choice)).toBe(true);
  });
});

it('keeps choices local to a surviving model and distinguishes alternate profiles', () => {
  const blade = profileWeapon('Blade', { type: 'Melee' }, ['Sergeant 1']);
  blade.profiles.push({ ...blade.profiles[0], name: 'Sweep' });
  const axe = profileWeapon('Axe', { type: 'Melee' }, ['Warrior 1']);
  const gun = profileWeapon('Gun', { description: '<b>Rapid Fire</b> d3' }, [
    'Warrior 1',
    'Sergeant 1'
  ]);
  const pistol = profileWeapon('Pistol', { description: 'Close-quarters' }, ['Sergeant 1']);
  const weapons = [blade, axe, gun, pistol];
  const rows = attackRows(squad(weapons));
  expect(rows.map((row) => row.choice)).toEqual([false, false, false, true, true]);
  expect(rows[0]).toMatchObject({ alternate: true, weaponId: rows[1].weaponId });
  expect(rows[3]).toMatchObject({
    rapidFire: 'D3',
    sources: [
      { role: 'Warrior', modelKeys: ['Warrior 1'], copies: 1 },
      { role: 'Sergeant', modelKeys: ['Sergeant 1'], copies: 1 }
    ]
  });
  expect(attackRows(squad(weapons, ['Sergeant 1'])).every((row) => !row.choice)).toBe(true);
});
