import { describe, expect, it } from 'vitest';
import { gorkFighters } from './gork-fighters';

describe('Gorkamorkamunda 26 fighter cards', () => {
  it('contains both complete faction rosters with N26 profiles', () => {
    const ork = gorkFighters.filter((f) => f.house === 'Ork Mobs');
    const grc = gorkFighters.filter((f) => f.house === 'Gretchin Revolutionary Committee');
    expect(ork.map((f) => f.name)).toEqual([
      'Dakkaboss',
      'Ardboss',
      'Rukkboss',
      'Shooty Nob',
      'Hitty Nob',
      'Weirdboy',
      'Bigmek',
      'Boy',
      'Yoof',
      'Runtherd',
      'Slave Grot',
      'Pet Squig',
      'Loyal Attack Squig'
    ]);
    expect(grc.map((f) => f.name)).toEqual([
      'Scrapper',
      'Runtwhisperer',
      'Unsquishable',
      'Stabby Git',
      'Sneaky Git',
      'Banna Wava',
      'Noizy Git',
      'Aktivist',
      'Squigherder',
      'Recruit',
      'Killa Kan',
      'Snotling Swarm',
      'Pet Squig',
      'Loyal Attack Squig'
    ]);
    for (const card of gorkFighters) {
      expect(card.stats).toHaveLength(12);
      expect(card.url).toContain('gorkamorka.co.uk/uploads/gorkamunda-26.pdf');
      expect(card.guidance).toBeTruthy();
      expect(card.equipment).not.toContain('Ork Equipment List');
      expect(card.equipment).not.toContain('Rebel Grot Equipment List');
    }
    expect(ork.find((f) => f.name === 'Dakkaboss')?.freeSkill).toBe(true);
    expect(grc.find((f) => f.name === 'Stabby Git')?.freeSkill).toBe(true);
    expect(ork.find((f) => f.name === 'Pet Squig')?.secondary).toEqual(['Agility']);
    expect(ork.find((f) => f.name === 'Dakkaboss')).toMatchObject({ cost: 140, xp: 61, save: 5 });
    expect(grc.find((f) => f.name === 'Killa Kan')).toMatchObject({ cost: 230, xp: 25, save: 4 });
  });
});
