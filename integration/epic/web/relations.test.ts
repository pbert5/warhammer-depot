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

  it('links mounts only within the same faction', () => {
    expect(names('Chaos', 'Leman Russ Battle Tank')).toEqual([]);
    expect(names('Imperium', 'Mount in a Rhino')).toEqual(['Rhino']);
    expect(names('Orks', 'Chaos Space Marine Unit')).toEqual([]);
  });

  it('does not confuse titan names with Eldar infantry scouts', () => {
    expect(names('Eldar', 'Revenant Scout Titan')).toEqual([]);
    expect(names('Eldar', 'Eldar Scout Unit')).toEqual(['Scouts']);
  });

  it('links short flyer catalogue names to their sourced profiles', () => {
    expect(names('Imperium', 'Marauder')).toEqual(['Marauder fighter-bomber']);
    expect(names('Imperium', 'Thunderbolt')).toEqual(['Thunderbolt fighter']);
  });

  it('resolves Squat infantry variants to the sourced Warriors base', () => {
    for (const choice of [
      '1 Squat Veterans Unit',
      '1 Thunderers Unit',
      '1 Thunderer Veterans Unit',
      '1 Berserkers Unit',
      '1 Berserker Veterans Unit',
      'Hearthguard (Squat w. Save)',
      'Squat Warlord (Squat w. Hero)'
    ]) {
      expect(names('Squats', choice)).toEqual(['Warriors']);
    }
  });

  it('maps a multi-unit choice to one base profile', () => {
    expect(names('Imperium', '2 Space Marine Units')).toEqual(['Space Marines']);
  });

  it('keeps scout titans separate and resolves faction-specific infantry aliases', () => {
    expect(names('Eldar', 'Revenant Scout Titan')).toEqual([]);
    expect(names('Eldar', 'Eldar Scout Unit')).toEqual(['Scouts']);
    expect(names('Squats', '1 Squat Veterans Unit')).toEqual(['Warriors']);
  });

  it('keeps the four Genestealer Cult ranges in centimetres', () => {
    expect(
      profiles
        .filter((profile) => profile.group === 'Genestealer Cult')
        .map((profile) => profile.range)
    ).toEqual(['30cm', '15cm', '30cm', '-', '30cm']);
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
    const counts = Object.fromEntries(
      catalogue.detachments.reduce((rows, detachment) => {
        const row = rows.get(detachment.faction) ?? { total: 0, unique: 0, ambiguous: 0, unlinked: 0 };
        for (const entry of detachment.entries) {
          row.total++;
          const count = profilesForChoice(detachment.faction, entry.name, detachment.id).length;
          if (count === 1) row.unique++;
          else if (count > 1) row.ambiguous++;
          else row.unlinked++;
        }
        rows.set(detachment.faction, row);
        return rows;
      }, new Map<string, { total: number; unique: number; ambiguous: number; unlinked: number }>() )
    );
    expect(counts).toEqual({
      Chaos: { total: 146, unique: 105, ambiguous: 0, unlinked: 41 },
      Imperium: { total: 215, unique: 181, ambiguous: 2, unlinked: 32 },
      Tyranids: { total: 73, unique: 56, ambiguous: 0, unlinked: 17 },
      Eldar: { total: 101, unique: 90, ambiguous: 0, unlinked: 11 },
      Orks: { total: 68, unique: 47, ambiguous: 0, unlinked: 21 },
      Squats: { total: 106, unique: 80, ambiguous: 0, unlinked: 26 }
    });
    const ambiguous = catalogue.detachments.flatMap((detachment) =>
      detachment.entries.flatMap((entry) => {
        const matches = profilesForChoice(detachment.faction, entry.name, detachment.id);
        return matches.length > 1 ? [`${detachment.faction}:${detachment.id}:${entry.role}:${entry.name}`] : [];
      })
    );
    expect(ambiguous).toEqual([
      'Imperium:E40K_Imperium_IG_Commander:Command:Inquisitor Lord on Bike (SM Bike w. Hero, Commander)',
      'Imperium:E40K_Imperium_IG_Commander:Command:Inquisitor Lord in Land Speeder (Land Speeder w. Hero, Commander)'
    ]);
  });
});
