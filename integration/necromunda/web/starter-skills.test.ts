import { describe, expect, it } from 'vitest';
import { classicPrimary, classicSource, primarySkills } from './starter-skills';

describe('N23 starter skill access', () => {
  it('has six options in each referenced set', () => {
    for (const options of Object.values(primarySkills)) expect(new Set(options).size).toBe(6);
  });

  it('covers leader, champion, and specialist starter profiles', () => {
    expect(classicPrimary({ name: 'Word Keeper', house: 'House Cawdor' })).toEqual([
      'Brawn',
      'Combat',
      'Leadership'
    ]);
    expect(classicPrimary({ name: 'Phantom', house: 'House Delaque' })).toEqual([
      'Cunning',
      'Savant',
      'Obfuscation'
    ]);
    expect(classicPrimary({ name: 'Gang Queen', house: 'House Escher' })).toEqual([
      'Agility',
      'Combat',
      'Leadership'
    ]);
    expect(classicPrimary({ name: 'Forge Tyrant', house: 'House Goliath' })).toEqual([
      'Brawn',
      'Ferocity',
      'Leadership'
    ]);
    expect(classicPrimary({ name: 'Bully (Specialist)', house: 'House Goliath' })).toEqual([
      'Brawn',
      'Ferocity'
    ]);
    expect(classicPrimary({ name: 'Sister (Specialist)', house: 'House Escher' })).toEqual([
      'Agility',
      'Combat'
    ]);
    expect(classicPrimary({ name: 'Wrecker', house: 'House Orlock' })).toEqual(['Shooting']);
  });

  it('fails closed for fighters without a verified starter access row', () => {
    expect(classicPrimary({ name: 'Road Boss', house: 'House Orlock' })).toBeUndefined();
    expect(classicPrimary({ name: 'Road Captain', house: 'House Orlock' })).toBeUndefined();
    expect(classicPrimary({ name: 'Sheenbird', house: 'House Cawdor' })).toBeUndefined();
    expect(classicPrimary({ name: 'Unknown', house: 'House Goliath' })).toBeUndefined();
  });

  it('returns a stable, book-level citation', () => {
    expect(classicSource({ name: 'Forge Boss', house: 'House Goliath' })).toBe('House of Chains');
    expect(classicSource({ name: 'Phantom', house: 'House Delaque' })).toBe('House of Shadow');
  });
});
