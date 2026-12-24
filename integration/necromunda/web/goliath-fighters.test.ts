import { describe, expect, it } from 'vitest';
import { goliathFighters, goliathFor } from './goliath-fighters';

describe('N26 House Goliath fighter cards', () => {
  it('exports the twelve core cards with the printed specialist skills', () => {
    expect(goliathFor().map((f) => f.name)).toEqual([
      'Goliath Forge Tyrant', 'Goliath Forge Boss', 'Goliath Stimmer', 'Goliath Bruiser',
      'Goliath Forge Breaker', 'Goliath Forge Gunner', 'Goliath Forge Hauler', 'Goliath Forge Patcher',
      'Goliath Forge-Born', 'Goliath Bully', "Goliath 'Zerker", 'Sumpkroc'
    ]);
    expect(goliathFighters.find((f) => f.name === 'Goliath Forge Breaker')?.skills).toEqual(['Heavy Blows', 'Unstoppable Force']);
    expect(goliathFighters.find((f) => f.name === 'Goliath Forge Gunner')?.skills).toEqual(['Hip-shooting', 'Mighty Leap']);
    expect(goliathFighters.find((f) => f.name === 'Goliath Forge Hauler')?.skills).toEqual(['Bulging Biceps', 'Immovable Object']);
    expect(goliathFighters.find((f) => f.name === 'Goliath Forge Patcher')?.skills).toEqual(['Medicate', 'Back to the Forge!']);
  });

  it('keeps variant membership exact and includes all card metadata', () => {
    expect(goliathFor('Furnace Brutes').map((f) => f.name)).toEqual([
      'Goliath Forge Despot', 'Goliath Forge Boss', 'Goliath Forge Master', 'Goliath Stimmer',
      'Goliath Forge Breaker', 'Goliath Forge Hauler', 'Goliath Forge Patcher', 'Goliath Bruiser',
      'Goliath Forge-Born', 'Goliath Bully', "Goliath 'Zerker", 'Sumpkroc'
    ]);
    expect(goliathFor('Unborn').map((f) => f.name)).toEqual([
      'Goliath Unborn Doc', 'Goliath Twice Born', 'Goliath Forge Boss', 'Goliath Stimmer',
      'Goliath Forge Gunner', 'Goliath Forge Patcher', 'Goliath Bruiser', 'Goliath Forge-Born',
      'Goliath Bully', "Goliath 'Zerker", 'Goliath Malformed', 'Sumpkroc'
    ]);
    for (const fighter of goliathFighters) {
      expect(fighter.house).toBe('House Goliath');
      expect(fighter.stats).toHaveLength(12);
      expect(fighter.guidance).toMatch(/[.!?]$/);
      expect(fighter.hired).toBe(false);
      expect(fighter.page).toBeDefined();
    }
    expect(goliathFor('other')).toEqual(goliathFor());
  });
});
