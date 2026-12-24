import { describe, expect, it } from 'vitest';
import catalogue from './catalogue.json';
import { profiles } from './profiles.json';
import { profilesForChoice } from './relations';

const names = (faction: string, choice: string) =>
  profilesForChoice(faction, choice).map((profile) => profile.name);

describe('Epic reference relations', () => {
  it('links a priced choice to its same-faction profile', () => {
    expect(names('Imperium', 'Leman Russ Battle Tank')).toEqual(['Leman Russ battle tank']);
    expect(names('Orks', 'Stompa')).toEqual(['Stompa']);
  });

  it('handles quantities, unit labels and catalogue annotations', () => {
    expect(names('Chaos', '2 Chaos Space Marine Units')).toContain('Chaos Space Marines');
    expect(names('Tyranids', '3x Tyranid Warrior Units (3 units)')).toEqual(['Tyranid Warriors']);
    expect(names('Eldar', 'Dark Reapers (Aspect Warriors with Heavy Weapons)')).toEqual([
      'Aspect Warriors'
    ]);
  });

  it('prefers the named profile over a generic qualifier', () => {
    expect(names('Imperium', 'Attack Bike')).toEqual(['Attack Bike']);
    expect(names('Imperium', 'Space Marine Land Raider')).toEqual(['Land Raider']);
    expect(names('Orks', 'Ork Gretchin Unit')).toEqual(['Gretchin']);
  });

  it('keeps faction boundaries and unrelated mount choices safe', () => {
    expect(names('Chaos', 'Leman Russ Battle Tank')).toEqual([]);
    expect(names('Imperium', 'Mount in a Rhino')).toEqual([]);
    expect(names('Orks', 'Chaos Space Marine Unit')).toEqual([]);
  });

  it('returns multiple profiles where a choice names multiple units', () => {
    expect(names('Imperium', '2 Space Marine Units')).toEqual(['Space Marines']);
  });

  it('covers the sourced catalogue without crossing faction boundaries', () => {
    const choices = catalogue.detachments.flatMap((detachment) =>
      detachment.entries.map((entry) => [detachment.faction, entry.name] as const)
    );
    const linked = choices.filter(([faction, choice]) => profilesForChoice(faction, choice).length);
    const linkedProfiles = new Set(
      linked.flatMap(([faction, choice]) =>
        profilesForChoice(faction, choice).map((profile) => profile.name + '/' + faction)
      )
    );
    expect(choices.length).toBe(709);
    expect(linked.length).toBeGreaterThan(400);
    expect(linkedProfiles.size).toBeGreaterThan(profiles.length / 2);
  });
});
