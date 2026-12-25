import { describe, expect, it } from 'vitest';
import { presetsFor, randomName } from './presets';
import { guides, guidePresets } from './gang-guide-data';
import { skillUrl } from './skills-2026';
import { importGang } from './import-gang';
import { validateGang } from './gang-model';

describe('fighter recruitment', () => {
  it('keeps editions distinct and links every 2026 skill and profile', () => {
    const modern = guides.flatMap((guide) => guidePresets(guide));
    expect(modern).toHaveLength(148);
    for (const p of modern) {
      expect(p.stats).toHaveLength(12);
      expect(p.stats.every((value) => value === null || Number.isInteger(value))).toBe(true);
      expect(p.url).toMatch(/\/n26\/gangs\/gang-lists\/.+\/#.+/);
      for (const name of [
        ...p.skills,
        ...p.primary.filter((n) => !/^(Rank|Choose)|Wyrd Powers$/.test(n))
      ])
        expect(skillUrl(name)).toBeTruthy();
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
  it('offers a different name on every roll', () => {
    const first = randomName('');
    expect(first).toBeTruthy();
    expect(randomName(first)).not.toBe(first);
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
