import { describe, expect, it } from 'vitest';
import { gorkGear, gorkGearByCategory } from './gork-gear';

describe('Gorkamorkamunda equipment catalogue', () => {
  it('keeps the two mob lists separate and complete', () => {
    const orks = gorkGear('Ork Mobs');
    const grots = gorkGear('Gretchin Revolutionary Committee');
    expect(orks.length).toBeGreaterThan(45);
    expect(grots.length).toBeGreaterThan(30);
    expect(orks.find((item) => item.name === 'Shokk Attackgun')?.restriction).toBe('Bigmek only');
    expect(grots.find((item) => item.name === 'Mini Klaw')?.restriction).toContain('Head Honcho');
    expect(gorkGear('Unknown mob')).toEqual([]);
  });

  it('filters by fighter type and keeps category lookup separate', () => {
    const first = gorkGearByCategory('Ork Mobs', 'grenade');
    expect(first.map((item) => item.name)).toEqual([
      'Krak Stikkbomb',
      'Smoke Bombs',
      'Stikkbomb',
      'Tankbusta Bomb',
      'Squig Net'
    ]);
    first[0].name = 'changed';
    expect(gorkGearByCategory('Ork Mobs', 'grenade')[0].name).toBe('Krak Stikkbomb');
  });

  it('enforces the printed fighter restrictions and fixed equipment', () => {
    expect(gorkGear('Ork Mobs', 'Bigmek').some((item) => item.name === 'Shokk Attackgun')).toBe(
      true
    );
    expect(gorkGear('Ork Mobs', 'Boy').some((item) => item.name === 'Shokk Attackgun')).toBe(false);
    expect(gorkGear('Ork Mobs', 'Slave Grot').map((item) => item.name)).toEqual([
      'Grot Shiv',
      'Grot Blasta',
      'Smoke Bombs',
      'Squig Net',
      'Stikkbomb'
    ]);
    expect(
      gorkGear('Gretchin Revolutionary Committee', 'Stabby Git').some(
        (item) => item.name === 'Paired Mutant Squig Fangs'
      )
    ).toBe(true);
    expect(
      gorkGear('Gretchin Revolutionary Committee', 'Aktivist').some(
        (item) => item.name === 'Mini Klaw'
      )
    ).toBe(false);
    expect(
      gorkGear('Gretchin Revolutionary Committee', 'Killa Kan').map((item) => item.cost)
    ).toEqual([20, 25]);
    expect(
      gorkGear('Gretchin Revolutionary Committee', 'Head Honcho').some(
        (item) => item.category === 'pet'
      )
    ).toBe(false);
  });
});
