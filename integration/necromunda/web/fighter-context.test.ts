import { expect, it } from 'vitest';
import catalogue from './catalogue.json';
import { characteristic } from './fighter-context';
import { goliathFighters } from './goliath-fighters';
import { muscle } from './goliath-rules';
import { legacySkillNotes, modernSkillNotes } from './skill-notes';
import { skillSets } from './skills-2026';

it('matches the psychology and Initiative checks to the profile edition', () => {
  const bully = goliathFighters.find((f) => f.name === 'Goliath Bully')!;
  const modern = { ...bully, edition: '2026' as const };
  expect(characteristic('Cl', modern)).toMatchObject({
    title: 'Cool',
    value: '6',
    details: expect.stringContaining('6 or lower on 2D6')
  });
  expect(characteristic('I', modern).value).toBe('3');
  expect(characteristic('Sv', modern).value).toBe('6+');
  const legacy = catalogue.fighters.find((f) => f.name === 'Road Boss')!;
  expect(characteristic('Cl', legacy).details).toContain('or higher on 2D6');
  expect(characteristic('I', legacy).value).toMatch(/^\d+\+$/);
  expect(characteristic('BS', { ...legacy, stats: [] }).value).toBe('–');
});

it('supplies local context for every starting skill and every selectable N26 skill', () => {
  const legacy = new Set([...catalogue.skills, ...catalogue.fighters.flatMap((f) => f.skills)]);
  for (const skill of legacy) expect(legacySkillNotes[skill], skill).toBeTruthy();
  const modern = new Set([
    ...Object.values(skillSets).flatMap((set) => Object.keys(set)),
    ...goliathFighters.flatMap((f) => f.skills)
  ]);
  for (const skill of modern)
    expect(
      modernSkillNotes[skill] ?? muscle.find((m) => m.name === skill)?.text,
      skill
    ).toBeTruthy();
  expect(legacySkillNotes['Nerves of Steel']).toContain('Pinned');
  expect(modernSkillNotes['Nerves of Steel']).toContain('Suppressed');
});
