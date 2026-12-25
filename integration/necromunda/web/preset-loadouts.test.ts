import { describe, expect, it } from 'vitest';
import { guides } from './gang-guide-data';
import { loadoutsFor } from './preset-loadouts';
import { presetsFor } from './presets';

describe('fighter loadout suggestions', () => {
  it('prices the same weapon by edition and keeps a sidearm with its melee weapon', () => {
    const captain = presetsFor('House Orlock', '2026').find(
      (p) => p.name === 'Orlock Road Captain'
    )!;
    const classic = presetsFor('House Orlock', '2023').find((p) => p.name === 'Road Captain')!;
    const options = loadoutsFor(captain, '2026');
    expect(options[0]).toEqual({ style: 'Ranged', items: [{ name: 'Autogun', cost: 20 }] });
    expect(options).toContainEqual({
      style: 'Close combat',
      items: [
        { name: 'Stub gun', cost: 5 },
        { name: 'Chainsword', cost: 20 }
      ]
    });
    expect(loadoutsFor(classic, '2023')[0]).toEqual({
      style: 'Ranged',
      items: [{ name: 'Autogun [Orlock]', cost: 15 }]
    });
    const withGun = loadoutsFor({ ...classic, equipment: ['Autogun'] }, '2023');
    expect(withGun.flatMap((choice) => choice.items.map((item) => item.name))).not.toContain(
      'Autogun [Orlock]'
    );
    const included = loadoutsFor({ ...captain, equipment: ['Stub gun'] }, '2026');
    expect(included.flatMap((choice) => choice.items.map((item) => item.name))).not.toContain(
      'Stub gun'
    );
  });

  it('uses complete Forge Boss builds and leaves fixed kit and hired guns alone', () => {
    const goliath = presetsFor('House Goliath', '2026', 'Unborn');
    const boss = goliath.find((p) => p.name === 'Goliath Forge Boss')!;
    expect(loadoutsFor(boss, '2026', 'Unborn').slice(0, 2)).toEqual([
      {
        style: 'Hammer & pistol',
        items: [
          { name: 'Stub gun', cost: 5 },
          { name: 'Forge hammer', cost: 45 }
        ]
      },
      { style: 'Heavy support', items: [{ name: 'Heavy flamer', cost: 95 }] }
    ]);
    expect(
      loadoutsFor(
        goliath.find((p) => p.name === 'Sumpkroc')!,
        '2026'
      )
    ).toEqual([]);
    expect(
      loadoutsFor(
        presetsFor('House Orlock', '2023').find((p) => p.hired)!,
        '2023'
      )
    ).toEqual([]);
  });

  it('respects fighter restrictions and paired weapon requirements', () => {
    const alpha = presetsFor('The Malstrain', '2026').find((p) => p.name === 'Malstrain Alpha')!;
    expect(loadoutsFor(alpha, '2026')).toEqual([]);
    const butcher = presetsFor('Corpse Grinder Cult', '2026').find((p) =>
      p.name.endsWith('Butcher')
    )!;
    const melee = loadoutsFor(butcher, '2026').flatMap((choice) =>
      choice.items.map((item) => item.name)
    );
    expect(melee).toContain("Butcher's chain cleaver");
    expect(melee).not.toContain('Stub gun');
    const orrus = presetsFor('Spyrer Hunting Party', '2026').find((p) =>
      p.name.startsWith('Orrus')
    )!;
    expect(
      loadoutsFor(orrus, '2026').map((choice) => choice.items.map((item) => item.name))
    ).toEqual([
      ['Paired bolt launchers', 'Orrus power talons'],
      ['Paired volkite dischargers', 'Orrus power fists']
    ]);
  });

  it('offers Common Trading Post gear to all Venators without assigning a Legacy', () => {
    const venators = presetsFor('Venators', '2026');
    expect(venators.some((preset) => preset.role.includes('Beastman'))).toBe(true);
    for (const preset of venators) {
      const choices = loadoutsFor(preset, '2026');
      expect(choices[0].items).toEqual([{ name: 'Autogun [N26]', cost: 20 }]);
      expect(choices.length).toBeGreaterThan(1);
      expect(choices.flatMap(({ items }) => items.map(({ name }) => name))).not.toContain(
        'Chainsword [N26]'
      );
    }
  });

  it('gives each style a unique label and never bills for included kit across the N26 lists', () => {
    for (const guide of guides) {
      for (const list of guide.lists) {
        for (const preset of presetsFor(guide.house, '2026', list.name)) {
          const choices = loadoutsFor(preset, '2026', list.name);
          expect(new Set(choices.map((option) => option.style)).size).toBe(choices.length);
          expect(new Set(choices.map(({ items }) => JSON.stringify(items))).size).toBe(choices.length);
          for (const { items } of choices) {
            expect(items.length).toBeGreaterThan(0);
            for (const item of items) {
              expect(preset.equipment).not.toContain(item.name);
              expect(item.cost).toBeGreaterThan(0);
            }
          }
        }
      }
    }
  });
});
