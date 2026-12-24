import { describe, expect, it } from 'vitest';
import { importGang } from './import-gang';
import { eligibleOwners, promote, promotion, startingChoices } from './gork-recruit';
import { orks, rebels } from './gork';
import { presetsFor } from './presets';
import type { Fighter, Gang } from './gang-model';

const fighter = (type: string): Fighter => ({
  id: type,
  name: type,
  type,
  role: 'Prospect',
  cost: 30,
  xp: 13,
  status: 'Active',
  stats: Array(12).fill(4),
  edition: '2026',
  save: 6,
  notes: 'Injury',
  equipment: [{ name: 'Choppa', cost: 20 }],
  skills: ['Sprint']
});

describe('Gorkamunda recruitment', () => {
  it('uses the allegiance for Orks only and excludes fixed skills from the free choice', () => {
    for (const [god, skill] of [
      ['Gork', 'Berserker'],
      ['Mork', 'Backstab']
    ]) {
      const cards = presetsFor(orks, '2026', god + ' · Blue');
      expect(startingChoices(cards[0]).map((c) => c.value)).toContain(skill);
      expect(cards.find((c) => c.name === 'Slave Grot')?.primary).toEqual(['Cunning']);
      expect(cards.find((c) => c.name === 'Pet Squig')?.secondary).toEqual(['Agility']);
    }
    expect(
      startingChoices(presetsFor(rebels, '2026').find((c) => c.name === 'Sneaky Git')).map(
        (c) => c.value
      )
    ).not.toContain('Infiltrate');
  });
  it.each([
    [orks, 'Yoof', 'Boy'],
    [rebels, 'Recruit', 'Aktivist']
  ])('preserves the model card on %s promotion', (house, type, name) => {
    const f = fighter(type);
    expect(promotion(house, { ...f, xp: 12 })).toBeUndefined();
    expect(promotion(house, f)).toBe(name);
    const card = presetsFor(house, '2026').find((c) => c.name === name)!;
    expect(startingChoices(card)).toHaveLength(7);
    const result = promote(f, card, 'Medicate');
    expect(result).toEqual({
      ...f,
      type: name,
      role: card.role,
      cost: 45,
      skills: ['Sprint', 'Medicate']
    });
    expect(promotion(house, result)).toBeUndefined();
  });
  it('remaps Squig ownership and preserves mob choices on import', () => {
    const boss = { ...fighter('Dakkaboss'), role: 'Leader · Bossnob' };
    const pet = { ...fighter('Squig'), role: 'Beast · Pet', ownerId: boss.id };
    const gang: Gang = {
      id: 'mob',
      name: 'test',
      gameSystem: 'necromunda',
      version: 1,
      revision: 1,
      house: orks,
      variant: 'Gork · Red',
      campaign: '',
      notes: '',
      budget: 1000,
      credits: 25,
      reputation: 0,
      fighters: [boss, pet],
      vehicles: [],
      stash: []
    };
    const copy = importGang(gang).gang;
    expect(copy.variant).toBe(gang.variant);
    expect(copy.fighters[1].ownerId).toBe(copy.fighters[0].id);
    expect(copy.fighters[0].id).not.toBe(boss.id);
    expect(eligibleOwners(orks, copy.fighters)).toEqual([copy.fighters[0]]);
  });
});
