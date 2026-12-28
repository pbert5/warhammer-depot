import { expect, it } from 'vitest';
import { presets2026 } from './presets-2026';
import { skillReference } from './skill-reference';
import { skillSets } from './skills-2026';
import { primarySkills } from './starter-skills';

it('provides a local effect and a matching source for every skill in each edition', () => {
  for (const edition of ['2023', '2026'] as const) {
    for (const set of Object.keys(edition === '2023' ? primarySkills : skillSets)) {
      const entry = skillReference(set, edition);
      expect(entry?.choices?.length, set).toBeGreaterThan(0);
      for (const name of entry!.choices!) {
        const skill = skillReference(name, edition, set);
        expect(skill?.family, name).toBe(set);
        expect(skill?.text, name).toBeTruthy();
        expect(skill?.source, name).toContain(edition === '2026' ? '/n26/' : '/n17-n23/');
        expect(skill?.source, name).toContain('#');
      }
    }
  }
});

it('explains all N26 guide access labels, including ranked and Wyrd sets', () => {
  for (const fighter of presets2026) {
    for (const name of [...fighter.skills, ...fighter.primary, ...fighter.secondary])
      expect(skillReference(name, '2026'), name).toBeDefined();
  }
  expect(skillReference('Assail', '2026', 'Chaos Helot Wyrd Powers')?.source).toContain('#6-assail');
  expect(skillReference('Assail', '2026', 'Genestealer Cult Wyrd Powers')?.source).toContain('#5-assail');
});

it('matches imported names without borrowing a skill from a different edition', () => {
  expect(skillReference(' [ NERVES  of Steel ] ', '2023')?.text).toContain('Pinned');
  expect(skillReference(' [ NERVES  of Steel ] ', '2026')?.text).toContain('Suppressed');
  expect(skillReference('Let’s Dance', '2026')?.text).toContain('Consolidate');
  expect(skillReference('Hip Shooting', '2026')?.text).toContain('Assault');
  expect(skillReference('Hip-shooting', '2023')?.text).toContain('Run and Gun');
  expect(skillReference('Faceless', '2026')).toBeUndefined();
  expect(skillReference('Muscle', '2023')).toBeUndefined();
  expect(skillReference('constructor', '2026')).toBeUndefined();
  expect(skillReference('House special', '2023')).toBeUndefined();
});
