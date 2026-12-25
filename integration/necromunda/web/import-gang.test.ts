import { describe, expect, it } from 'vitest';
import { rosterCost, validateGang } from './model';
import { importGang } from './import-gang';

describe('importGang', () => {
  it.each([
    ['n26', '2026', 5],
    ['n23', '2023', undefined]
  ])('preserves fighter edition from a %s gang export', (slug, edition, save) => {
    const { gang, warnings } = importGang({
      name: 'Import edition',
      gang_type: 'House Orlock',
      edition_slug: slug,
      fighters: [{ fighter_name: 'Rivet', save: 5 }]
    });
    expect(gang.fighters[0].edition).toBe(edition);
    expect(gang.fighters[0].save).toBe(save);
    expect(warnings).toEqual([]);
    expect(validateGang(gang).fighters[0].edition).toBe(edition);
  });

  it('maps a Munda Manager gang row and preserves the available stats', () => {
    const result = importGang({
      id: 'munda-gang',
      name: 'The Rust Saints',
      gang_type: 'House Orlock',
      credits: 735,
      reputation: 4,
      gang_variants: [{ id: 'variant', variant: 'Outlaw' }],
      note: 'Keep the old heavy bolter.',
      fighters: [
        {
          id: 'munda-fighter',
          fighter_name: 'Rivet',
          fighter_type: 'Road Captain',
          fighter_subtypes: ['Champion'],
          xp: 8,
          credits: 100,
          movement: 5,
          weapon_skill: 3,
          ballistic_skill: 3,
          strength: 3,
          toughness: 4,
          wounds: 2,
          initiative: 4,
          attacks: 2,
          leadership: 5,
          cool: 6,
          willpower: 6,
          intelligence: 6,
          weapons: [{ weapon_name: 'Stub Gun', cost: 5 }],
          wargear: [{ wargear_name: 'Mesh Armour', cost: 15 }],
          skills: { 'Nerves of Steel': { name: 'Nerves of Steel', credits_increase: 0 } }
        }
      ]
    });

    expect(result.gang.name).toBe('The Rust Saints');
    expect(result.gang.house).toBe('House Orlock');
    expect(result.gang.revision).toBe(0);
    expect(result.gang.credits).toBe(735);
    expect(result.gang.variant).toBe('Outlaw');
    expect(result.gang.fighters).toHaveLength(1);
    expect(result.gang.fighters[0].stats).toEqual([5, 3, 3, 3, 4, 2, 4, 2, 5, 6, 6, 6]);
    expect(result.gang.fighters[0].equipment).toEqual([
      { name: 'Mesh Armour', cost: 15 },
      { name: 'Stub Gun', cost: 5 }
    ]);
    expect(result.gang.fighters[0].cost).toBe(80);
    expect(result.warnings).toEqual([]);
  });

  it('accepts the single-row RPC array shape and reports omitted fighters', () => {
    const result = importGang([{ name: 'Dust Runners', gang_type: 'House Cawdor', credits: 1000 }]);
    expect(result.gang.name).toBe('Dust Runners');
    expect(result.gang.fighters).toEqual([]);
    expect(result.warnings).toContain(
      'The source export did not include fighters. Add them manually.'
    );
  });

  it('clones a Depot gang with fresh identity and revision', () => {
    const source = {
      gameSystem: 'necromunda',
      version: 1,
      id: 'old',
      name: 'Hive Rats',
      house: 'House Escher',
      revision: 7,
      budget: 1000,
      credits: 500,
      reputation: 2,
      campaign: '',
      variant: '',
      notes: '',
      fighters: [
        {
          id: 'old-fighter',
          name: 'Ash',
          type: 'Sister',
          role: 'Ganger',
          cost: 50,
          xp: 0,
          status: 'Active',
          stats: Array(12).fill(null),
          equipment: [],
          skills: [],
          notes: ''
        }
      ],
      vehicles: [],
      stash: []
    };
    const result = importGang(source);
    expect(result.gang.id).not.toBe('old');
    expect(result.gang.fighters[0].id).not.toBe('old-fighter');
    expect(result.gang.revision).toBe(0);
    expect(result.warnings).toEqual([]);
  });

  it('rejects rows without a house', () => {
    expect(() => importGang({ name: 'No House' })).toThrow('no gang or house type');
  });

  it('rejects future Depot formats, multi-row exports, and malformed arrays', () => {
    expect(() => importGang({ gameSystem: 'necromunda', version: 2 })).toThrow('format version');
    expect(() => importGang({ gameSystem: 'age-of-sigmar', version: 1 })).toThrow('game system');
    expect(() =>
      importGang([
        { name: 'One', gang_type: 'House Orlock' },
        { name: 'Two', gang_type: 'House Cawdor' }
      ])
    ).toThrow('exactly one');
    expect(() => importGang({ name: 'Bad', gang_type: 'House Orlock', fighters: {} })).toThrow(
      'malformed fighters'
    );
  });

  it('warns when campaign material cannot be represented', () => {
    const result = importGang({
      name: 'Warning Test',
      gang_type: 'House Delaque',
      fighters: [],
      stash: [],
      campaigns: [{ name: 'Dominion' }, { name: 'Uprising' }],
      effects: [{ name: 'Lasting Injury' }],
      vehicles: [{ vehicle_name: 'Truck', movement: 6, cost: 100 }]
    });
    expect(result.warnings).toEqual(
      expect.arrayContaining([
        'Dropped 1 additional campaigns.',
        'Dropped gang effects.',
        'Imported vehicle Truck without vehicle stats.'
      ])
    );
  });

  it('keeps a starved fighter and their equipment in the roster total, excluding retired fighters', () => {
    const { gang } = importGang({
      data: [
        {
          name: 'RPC test',
          gang_type: 'House Orlock',
          credits: 7,
          fighters: [
            {
              fighter_name: 'A',
              fighter_type: 'Gunner',
              credits: 60,
              starved: true,
              equipment: [{ equipment_name: 'Stub Gun', cost: 5 }]
            },
            { fighter_name: 'B', fighter_type: 'Gunner', retired: true, credits: 55 }
          ],
          stash: [{ equipment_name: 'Autogun', cost: 15 }],
          vehicles: [{ vehicle_type: 'Quad', cost: 80 }]
        }
      ]
    });
    expect(gang.fighters[0].status).toBe('Starved');
    expect(rosterCost(gang)).toBe(155);
    expect(gang.credits).toBe(7);
    expect(() => validateGang({ ...gang, fighters: [gang.fighters[0], gang.fighters[0]] })).toThrow(
      'Duplicate'
    );
    expect(() => validateGang({ ...gang, credits: -1 })).toThrow('Invalid credits');
    expect(() => validateGang({ ...gang, fighters: [{ ...gang.fighters[0], stats: [] }] })).toThrow(
      'characteristics'
    );
  });
});
