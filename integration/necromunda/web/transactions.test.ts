import { describe, expect, it } from 'vitest';
import { buyItem, moveEquipmentToStash, moveStashItem, sellStashItem } from './transactions';
import type { Gang } from './model';

const gang = (overrides: Partial<Gang> = {}): Gang => ({
  gameSystem: 'necromunda', version: 1, id: 'g', revision: 0, name: 'Test', house: 'House Cawdor',
  budget: 1000, credits: 100, reputation: 0, campaign: '', variant: '', notes: '', stash: [], vehicles: [],
  fighters: [{ id: 'f', name: 'Fighter', cost: 50, type: 'Ganger', role: '', xp: 0, status: 'Active', stats: Array(12).fill(4), equipment: [], skills: [], notes: '' }], ...overrides
});

describe('Trading Post transactions', () => {
  it('buys a quantity into stash and deducts credits', () => {
    const result = buyItem(gang(), { name: 'Autogun', cost: 15 }, 2);
    expect(result.credits).toBe(70);
    expect(result.stash.map((item) => item.name)).toEqual(['Autogun', 'Autogun']);
  });
  it('does not buy when the draft cannot afford it', () => {
    const original = gang({ credits: 10 });
    expect(buyItem(original, { name: 'Heavy Stubber', cost: 20 }, 1)).toBe(original);
  });
  it('moves gear both ways and sells at a custom price', () => {
    const stocked = gang({ stash: [{ name: 'Knife', cost: 5 }], fighters: [{ ...gang().fighters[0], equipment: [{ name: 'Lasgun', cost: 10 }] }] });
    const equipped = moveStashItem(stocked, 0, 'f');
    expect(equipped.stash).toHaveLength(0);
    const back = moveEquipmentToStash(equipped, 'f', 1);
    expect(back.stash[0].name).toBe('Knife');
    expect(sellStashItem(back, 0, 9).credits).toBe(109);
  });
});
