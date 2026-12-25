import { describe, expect, it } from 'vitest';
import { classicPrimary, classicSource, primarySkills } from './starter-skills';

describe('N23 starter skill access', () => {
  it('contains every skill set used by the starter houses', () => {
    expect(Object.keys(primarySkills)).toEqual([
      'Agility', 'Brawn', 'Combat', 'Cunning', 'Ferocity', 'Leadership', 'Savant', 'Shooting',
      'Bravado', 'Finesse', 'Muscle', 'Obfuscation', 'Piety'
    ]);
    expect(primarySkills.Brawn).toHaveLength(6);
    expect(primarySkills.Piety).toEqual([
      'Lord of Rats', "Scavenger's Eye", 'Blazing Faith', 'Unshakable Conviction',
      'Devotional Frenzy', 'Restless Faith'
    ]);
  });

  it('covers leader, champion, and specialist starter profiles', () => {
    expect(classicPrimary({ name: 'Word Keeper', house: 'House Cawdor' })).toEqual([
      'Brawn', 'Combat', 'Leadership'
    ]);
    expect(classicPrimary({ name: 'Phantom', house: 'House Delaque' })).toEqual([
      'Cunning', 'Savant', 'Obfuscation'
    ]);
    expect(classicPrimary({ name: 'Gang Queen', house: 'House Escher' })).toEqual([
      'Agility', 'Combat', 'Leadership'
    ]);
    expect(classicPrimary({ name: 'Forge Tyrant', house: 'House Goliath' })).toEqual([
      'Brawn', 'Ferocity', 'Leadership'
    ]);
    expect(classicPrimary({ name: 'Bully (Specialist)', house: 'House Goliath' })).toEqual([
      'Brawn', 'Ferocity'
    ]);
    expect(classicPrimary({ name: 'Road Captain', house: 'House Orlock' })).toEqual([
      'Ferocity', 'Leadership', 'Savant'
    ]);
    expect(classicPrimary({ name: 'Wrecker', house: 'House Orlock' })).toEqual(['Shooting']);
  });

  it('fails closed for fighters without a verified starter access row', () => {
    expect(classicPrimary({ name: 'Road Boss', house: 'House Orlock' })).toBeUndefined();
    expect(classicPrimary({ name: 'Master of Shadows', house: 'House Delaque' })).toBeUndefined();
    expect(classicPrimary({ name: 'Sheenbird', house: 'House Cawdor' })).toBeUndefined();
    expect(classicPrimary({ name: 'Unknown', house: 'House Goliath' })).toBeUndefined();
  });

  it('returns a stable, book-level citation', () => {
    expect(classicSource({ name: 'Forge Boss', house: 'House Goliath' })).toContain(
      'https://studylib.net/doc/28156700/house-of-chains'
    );
    expect(classicSource({ name: 'Forge Boss', house: 'House Goliath' })).toContain(
      'https://studylib.net/doc/28156700/house-of-chains'
    );
  });
});
