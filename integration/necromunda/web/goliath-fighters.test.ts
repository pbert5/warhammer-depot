import { describe, expect, it } from 'vitest';
import { goliathFighters, goliathFor } from './goliath-fighters';

describe('N26 House Goliath fighter cards', () => {
  it('exports the twelve core cards with the printed specialist skills', () => {
    expect(goliathFor().map((f) => f.name)).toEqual([
      'Goliath Forge Tyrant',
      'Goliath Forge Boss',
      'Goliath Stimmer',
      'Goliath Bruiser',
      'Goliath Forge Breaker',
      'Goliath Forge Gunner',
      'Goliath Forge Hauler',
      'Goliath Forge Patcher',
      'Goliath Forge-Born',
      'Goliath Bully',
      "Goliath 'Zerker",
      'Sumpkroc'
    ]);
    expect(goliathFighters.find((f) => f.name === 'Goliath Forge Breaker')?.skills).toEqual([
      'Heavy Blows',
      'Unstoppable Force'
    ]);
    expect(goliathFighters.find((f) => f.name === 'Goliath Forge Gunner')?.skills).toEqual([
      'Hip-shooting',
      'Mighty Leap'
    ]);
    expect(goliathFighters.find((f) => f.name === 'Goliath Forge Hauler')?.skills).toEqual([
      'Bulging Biceps',
      'Immovable Object'
    ]);
    expect(goliathFighters.find((f) => f.name === 'Goliath Forge Patcher')?.skills).toEqual([
      'Medicate'
    ]);
  });

  it('keeps variant membership exact and includes all card metadata', () => {
    expect(goliathFor('Furnace Brutes').map((f) => f.name)).toEqual([
      'Goliath Forge Despot',
      'Goliath Forge Boss',
      'Goliath Forge Master',
      'Goliath Stimmer',
      'Goliath Forge Breaker',
      'Goliath Forge Hauler',
      'Goliath Forge Patcher',
      'Goliath Bruiser',
      'Goliath Forge-Born',
      'Goliath Bully',
      "Goliath 'Zerker",
      'Sumpkroc'
    ]);
    expect(goliathFor('Unborn').map((f) => f.name)).toEqual([
      'Goliath Unborn Doc',
      'Goliath Twice Born',
      'Goliath Forge Boss',
      'Goliath Stimmer',
      'Goliath Forge Gunner',
      'Goliath Forge Patcher',
      'Goliath Bruiser',
      'Goliath Forge-Born',
      'Goliath Bully',
      "Goliath 'Zerker",
      'Goliath Malformed',
      'Sumpkroc'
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

it('uses the printed save separately and distinguishes rules from skills and starting gear', () => {
  const card = (type: string) => goliathFighters.find((f) => f.name === 'Goliath ' + type);
  expect(card('Forge Patcher')).toMatchObject({
    cost: 60,
    xp: 19,
    save: 6,
    stats: [4, 4, 4, 3, 4, 1, 3, 1, 6, 6, 6, 7],
    skills: ['Medicate'],
    rules: ['Back to the Forge!'],
    equipment: []
  });
  expect(card('Forge Master')).toMatchObject({
    cost: 105,
    xp: 49,
    save: 5,
    skills: ['Headbutt'],
    rules: ['Paragon of the Vats']
  });
  expect(card('Forge Despot')).toMatchObject({
    cost: 140,
    xp: 73,
    save: 5,
    skills: ['Fists of Steel']
  });
  expect(card('Unborn Doc')).toMatchObject({ cost: 145, xp: 73, save: 5, skills: ['Medicate'] });
  expect(card('Twice Born')).toMatchObject({ cost: 100, xp: 49, skills: ['Unleash the Beast'] });
  expect(card('Malformed')).toMatchObject({
    cost: 80,
    xp: 37,
    skills: ['Fists of Steel', 'Ground Pound']
  });
  expect(card("'Zerker")?.equipment).toEqual(['Open fists']);
  expect(goliathFighters.find((f) => f.name === 'Sumpkroc')?.equipment).toEqual(['Ferocious jaws']);
  expect(new Set(goliathFighters.map((f) => f.url)).size).toBe(17);
});
