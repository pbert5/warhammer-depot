import { describe, expect, it } from 'vitest';
import { guides, findGuide, guidePresets, guideList, topics } from './gang-guide-data';
import { guideGear, listStock } from './guide-armoury';
import { guidePhotos } from './guide-photos';

describe('N26 gang guides', () => {
  it('covers the other sixteen gangs and resolves every published list and fighter', () => {
    expect(new Set(guides.map((g) => g.slug)).size).toBe(16);
    expect(guides.flatMap((g) => g.fighters)).toHaveLength(160);
    for (const g of guides) {
      expect(findGuide(g.slug)).toBe(g);
      expect(guidePhotos(g.house)?.length, g.house).toBeGreaterThan(0);
      expect(new Set(g.topics.map((t) => t.section)), g.house).toEqual(new Set(topics));
      const names = g.fighters.map((f) => f.name);
      expect(new Set(names).size).toBe(names.length);
      expect(new Set(g.lists.flatMap((l) => Object.keys(l.limits)))).toEqual(new Set(names));
      for (const list of g.lists) {
        expect(guidePresets(g, list.name)).toHaveLength(Object.keys(list.limits).length);
        for (const item of listStock(g, list.name)) {
          expect(item.cost).toBeGreaterThanOrEqual(0);
          expect(item.name).toBeTruthy();
        }
      }
      for (const fighter of g.fighters) {
        expect(fighter.url).toMatch(
          /^https:\/\/www\.necroraw\.com\.ru\/docs\/n26\/gangs\/gang-lists\/.+#.+/
        );
        expect(fighter.stats).toHaveLength(12);
        expect(fighter.guidance, fighter.name).toBeTruthy();
        expect(guidePhotos(fighter.name, g.house)?.length, fighter.name).toBeGreaterThan(0);
      }
    }
  });

  it('switches recruitment and founding limits with the selected journal list', () => {
    const escher = findGuide('escher')!;
    expect(guidePresets(escher)).toHaveLength(13);
    expect(guidePresets(escher, 'Wyld Hunts')).toHaveLength(10);
    expect(guideList(escher, 'Wyld Hunts').limits).toMatchObject({
      'Escher Wyld Runner': '3+',
      Phelynx: '2+'
    });
    expect(guidePresets(escher, 'Chymist Cults').some((f) => f.name === 'Escher Wyld Leader')).toBe(
      false
    );
    const orlock = findGuide('orlock')!;
    expect(guideList(orlock, 'Wrecking Crew').limits['Orlock Wrecker']).toBe('2+');
    expect(
      guidePresets(orlock, 'Outrider Gang').find((f) => f.name === 'Orlock Outrider Boss')
    ).toMatchObject({ cost: 210 });
  });

  it('keeps included gear distinct from purchases and filters role-only weapons', () => {
    const nomads = findGuide('ash-waste-nomads')!;
    const caller = 'Ash Waste Nomad Stormcaller';
    expect(guidePresets(nomads).find((f) => f.name === caller)?.equipment).toContain(
      'Dustback Helamite'
    );
    const gear = guideGear(nomads, '', caller);
    expect(gear.find((item) => item.name.includes('Stormcaller staff'))?.cost).toBe(40);
    expect(gear.some((item) => item.name === 'Dustback Helamite')).toBe(false);
    expect(
      guideGear(nomads, '', 'Ash Waste Nomad Hunter').some((item) =>
        item.name.includes('Stormcaller staff')
      )
    ).toBe(false);
    const grinders = findGuide('corpse-grinder-cults')!;
    expect(guidePresets(grinders)[0]).toMatchObject({
      name: 'Corpse Grinder Cult Butcher',
      cost: 135
    });
    expect(
      guideGear(grinders, '', 'Corpse Grinder Cult Butcher').some(
        (item) => item.name === 'Autopistol'
      )
    ).toBe(false);
    expect(guideGear(grinders, '', 'Corpse Grinder Cult Initiate')).toContainEqual({
      name: 'Autopistol',
      cost: 10
    });
  });
});
