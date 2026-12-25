import { describe, expect, it } from 'vitest';
import { orks, rebels } from './gork';
import { gorkFighters } from './gork-fighters';
import { presetsFor } from './presets';
import { relatedGorkProfiles } from './gork-comparison';

describe('Gorkamunda fighter comparison', () => {
  it('keeps the same Ork fighter while changing Gork and Mork skill access', () => {
    const gork = presetsFor(orks, '2026', 'Gork').find(
      (fighter) => fighter.name === 'Shooty Nob'
    )!;
    const mork = presetsFor(orks, '2026', 'Mork').find(
      (fighter) => fighter.name === 'Shooty Nob'
    )!;
    expect(gork.primary).toEqual(['Brawn', 'Combat']);
    expect(gork.secondary).toEqual(['Shooting']);
    expect(mork.primary).toEqual(['Brawn', 'Cunning']);
    expect(mork.secondary).toEqual(['Agility']);
    expect(mork.cost).toBe(gork.cost);
  });

  it('offers same-role alternatives within each mob', () => {
    const boss = gorkFighters.find((fighter) => fighter.name === 'Dakkaboss')!;
    expect(relatedGorkProfiles(boss, orks, 'Gork').map((fighter) => fighter.name)).toEqual([
      'Ardboss',
      'Rukkboss'
    ]);
    const pet = gorkFighters.find(
      (fighter) => fighter.house === rebels && fighter.name === 'Pet Squig'
    )!;
    expect(relatedGorkProfiles(pet, rebels, '').map((fighter) => fighter.name)).toEqual([
      'Loyal Attack Squig'
    ]);
  });
});
