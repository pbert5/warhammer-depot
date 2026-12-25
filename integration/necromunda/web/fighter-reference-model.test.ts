import { describe, expect, it } from 'vitest';
import catalogue from './catalogue.json';
import { classicPrimary, listOptions, modernCard, specialistFor } from './fighter-reference-model';
import { goliathFighters } from './goliath-fighters';

const starter = (name: string) => catalogue.fighters.find((fighter) => fighter.name === name)!;

describe('fighter reference', () => {
  it('keeps starter choices, illustrated gear and N26 access distinct', () => {
    const boss = starter('Forge Boss');
    expect(boss).toMatchObject({ cost: 95, skills: [], equipment: [], freeSkill: true });
    expect(classicPrimary(boss)).toEqual(['Brawn', 'Ferocity']);
    const modern = modernCard(boss)!;
    expect(modern.cost).toBe(100);
    expect(modern.primary).toEqual(['Brawn', 'Combat', 'Muscle']);
    expect(listOptions(modern).map((o) => [o.name, o.member, o.limit])).toEqual([
      ['House Goliath', true, ''],
      ['Furnace Brutes', true, ''],
      ['Unborn', true, '0–1']
    ]);
  });

  it('names the alternative leaders without treating them as the Tyrant', () => {
    const tyrant = starter('Forge Tyrant');
    expect(classicPrimary(tyrant)).toEqual(['Brawn', 'Ferocity', 'Leadership']);
    const lists = listOptions(modernCard(tyrant)!);
    expect(lists.map((o) => o.member)).toEqual([true, false, false]);
    expect(lists.flatMap((o) => o.alternatives.map((f) => f.name))).toEqual([
      'Goliath Forge Despot',
      'Goliath Unborn Doc'
    ]);
    for (const card of goliathFighters) {
      expect(listOptions(card).some((o) => o.member)).toBe(true);
    }
  });

  it('matches specialists within the same starter house and avoids unrelated N26 cards', () => {
    expect(specialistFor(starter('Sister'))?.name).toBe('Sister (Specialist)');
    expect(specialistFor(starter('Ghost (Specialist)'))?.name).toBe('Ghost');
    expect(specialistFor(starter('Forge Boss'))).toBeUndefined();
    expect(modernCard(starter('Bully'))).toBeUndefined();
    expect(classicPrimary(starter('Road Boss'))).toBeUndefined();
  });
});
