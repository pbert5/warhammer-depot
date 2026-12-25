import { describe, expect, it } from 'vitest';
import { applyProfile, presetsFor } from './presets';
import { presets2026 } from './presets-2026';
import { skillUrl } from './skills-2026';
import { importGang } from './import-gang';
import { fighterCost, validateGang } from './model';
import { guides, guidePresets } from './gang-guide-data';

describe('fighter recruitment', () => {
  it('uses the N26 guide profiles for supported houses', () => {
    const modern = guides.flatMap((guide) => guidePresets(guide));
    expect(modern.length).toBeGreaterThan(100);
    expect(presetsFor('House Orlock', '2026')).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: 'Orlock Road Captain' })])
    );
    expect(modern.every((preset) => preset.stats.length === 12)).toBe(true);
  });

  it('keeps editions distinct and links every 2026 skill and profile', () => {
    expect(presets2026).toHaveLength(160);
    for (const p of presets2026) {
      expect(p.stats).toHaveLength(12);
      expect(p.stats.every((n) => n === null || Number.isInteger(n))).toBe(true);
      expect(p.url).toMatch(/\/n26\/gangs\/gang-lists\/.+#.+/);
      for (const name of [...p.skills, ...p.primary.filter((name) => !/^(Rank|Choose)|Wyrd Powers$/.test(name))]) expect(skillUrl(name)).toBeTruthy();
    }
    expect(
      presetsFor('House Orlock', '2026').find((p) => p.name === 'Orlock Road Captain')
    ).toMatchObject({
      cost: 115,
      xp: 61,
      save: 5,
      primary: ['Savant', 'Shooting', 'Bravado'],
      freeSkill: true
    });
    expect(presetsFor('House Orlock', '2023').find((p) => p.name === 'Road Captain')?.cost).toBe(
      95
    );
  });
  it('offers every classic house and hired gun without leaking another house', () => {
    for (const house of [
      'House Cawdor',
      'House Delaque',
      'House Escher',
      'House Goliath',
      'House Orlock'
    ]) {
      const list = presetsFor(house, '2023');
      expect(list.length).toBeGreaterThan(0);
      expect(list.some((fighter) => fighter.hired)).toBe(true);
      expect(list.every((fighter) => fighter.house === house || fighter.hired)).toBe(true);
    }
    expect(
      presetsFor('House Cawdor', '2026').every((fighter) => fighter.house === 'House Cawdor')
    ).toBe(true);
  });
  it('keeps manual edits while replacing unchanged defaults across editions', () => {
    const first = presetsFor('House Orlock', '2026')[0];
    const second = presetsFor('House Orlock', '2023')[0];
    const { gang } = importGang({
      name: 'Example',
      gang_type: 'House Orlock',
      fighters: [{ fighter_name: 'Example', fighter_type: 'Gunner' }]
    });
    const fighter = applyProfile({ ...gang.fighters[0], equipment: [], skills: [] }, first, '2026');
    expect(applyProfile(fighter, second, '2023', first)).toMatchObject({
      name: fighter.name,
      type: second.name,
      xp: 0,
      save: undefined,
      equipment: second.equipment.map((name) => ({ name, cost: 0 })),
      skills: second.skills
    });
    const custom = { ...fighter, equipment: [{ name: 'Autogun', cost: 10 }], skills: ['Dodge'] };
    expect(applyProfile(custom, second, '2023', first)).toMatchObject({
      equipment: custom.equipment,
      skills: custom.skills,
      name: custom.name,
      stats: second.stats
    });
  });
  it('replaces untouched suggestions but keeps included gear, skills and manual changes', () => {
    const wrecker = presetsFor('House Orlock', '2026').find((p) => p.name === 'Orlock Wrecker')!;
    const { gang } = importGang({
      name: 'Example',
      gang_type: 'House Orlock',
      fighters: [{ fighter_name: 'Rivet', fighter_type: 'Gunner' }]
    });
    const bare = applyProfile({ ...gang.fighters[0], equipment: [], skills: [] }, wrecker, '2026');
    expect(bare.equipment).toEqual([{ name: 'Jump booster', cost: 0 }]);
    expect(bare.skills).toEqual(['Nerves of Steel']);
    expect(fighterCost(bare)).toBe(65);

    const ranged = { ...wrecker, loadout: { style: 'Ranged', items: [{ name: 'Autogun', cost: 20 }] } };
    const equipped = applyProfile(bare, ranged, '2026', wrecker);
    expect(equipped.equipment).toEqual([...bare.equipment, ...ranged.loadout.items]);
    expect(fighterCost(equipped)).toBe(85);
    expect(applyProfile(equipped, wrecker, '2026', ranged)).toEqual(bare);
    const classic = presetsFor('House Orlock', '2023')[0];
    expect(applyProfile(equipped, classic, '2023', ranged).equipment).toEqual(
      classic.equipment.map((name) => ({ name, cost: 0 }))
    );
    equipped.equipment[1].cost = 18;
    expect(ranged.loadout.items[0].cost).toBe(20);
    expect(applyProfile(equipped, classic, '2023', ranged).equipment).toEqual(equipped.equipment);
    expect(applyProfile({ ...equipped, equipment: [] }, ranged, '2026', ranged).equipment).toEqual([]);
  });
  it('round-trips optional fields and rejects external, oversized or executable portraits', () => {
    const { gang } = importGang({
      name: 'Example',
      gang_type: 'House Orlock',
      fighters: [{ fighter_name: 'Example', fighter_type: 'Gunner' }]
    });
    const fighter = gang.fighters[0];
    expect(fighter.photo).toBeUndefined();
    Object.assign(fighter, { edition: '2026', save: 5, photo: 'data:image/jpeg;base64,/9j/2Q==' });
    expect(importGang(gang).gang.fighters[0]).toMatchObject({
      photo: fighter.photo,
      edition: '2026',
      save: 5
    });
    for (const photo of [
      'https://example.org/a.jpg',
      'data:image/svg+xml;base64,WA==',
      'data:image/jpeg;base64,' + 'A'.repeat(50000)
    ]) {
      fighter.photo = photo;
      expect(() => validateGang(gang)).toThrow(/photo/);
    }
  });
});
