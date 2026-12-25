import {
  armyCost,
  copyArmy,
  fromProfile,
  modelCount,
  unitCost,
  validateArmy,
  type Army
} from './army-model';
import { factions } from './catalogue';
import { options } from './options.json';
import { groups, rosterText, suggestions } from './roster';
import { parseBackup, getAosArmyConflictIds } from '@/utils/backup-import';

const stormcast = factions.find((f) => f.name === 'Stormcast Eternals')!;
const unit = fromProfile(
  stormcast.units.find((u) => u.name === 'Liberators')!,
  1,
  false
);
const hero = fromProfile(
  stormcast.units.find((u) => u.name === 'Knight-Arcanum')!,
  1,
  true
);
const army: Army = {
  id: 'a-1',
  gameSystem: 'age-of-sigmar',
  version: 1,
  revision: 3,
  faction: stormcast.name,
  name: 'Test roster',
  limit: 2000,
  formation: '',
  spellLore: '',
  prayerLore: '',
  manifestationLore: 'Forbidden Power',
  terrain: '',
  notes: '',
  costs: { manifestationLore: 20 },
  units: [unit, hero]
};

describe('Age of Sigmar army planning', () => {
  it('counts enhancements once and calculates points from saved values', () => {
    const reinforced = {
      ...unit,
      points: 100,
      reinforced: true,
      trait: 'Custom',
      costs: { trait: 10 }
    };
    expect(modelCount(reinforced)).toBe(10);
    expect(unitCost(reinforced)).toBe(210);
    const edited = validateArmy({ ...army, units: [reinforced, hero] });
    expect(armyCost(edited)).toBe(340);
    expect(groups(edited)[0].members[0]).toEqual(hero);
    expect(rosterText(edited)).toContain('10 × Liberators · 210 pts · Reinforced');
    expect(rosterText(edited)).toContain('340/2000 pts');
    expect(suggestions(edited)).toHaveLength(0);
  });
  it('retains optional collection links without changing legacy armies', () => {
    expect(validateArmy(army)).not.toHaveProperty('collectionId');
    expect(validateArmy({ ...army, collectionId: 'stock' }).collectionId).toBe('stock');
    expect(() => validateArmy({ ...army, collectionId: '../stock' })).toThrow();
  });
  it('gives a single-army import its own identity and revisions', () => {
    const copy = copyArmy(validateArmy(army));
    expect(copy.revision).toBe(0);
    expect(copy.id).not.toBe(army.id);
    expect(copy.units.every((u) => army.units.every((v) => v.id !== u.id))).toBe(true);
    expect(armyCost(copy)).toBe(armyCost(army));
    expect(army.revision).toBe(3);
  });
  it.each([
    { version: 2 },
    { gameSystem: 'necromunda' },
    { name: '  ' },
    { id: '../../other' },
    { limit: 0 },
    { revision: -1 },
    { units: [unit, unit] },
    { units: [{ ...unit, points: -10 }] },
    { units: [{ ...unit, hero: 1 }] },
    { units: [{ ...unit, size: 1.5 }] },
    { units: [{ ...unit, leader: true }] },
    { units: [{ ...unit, regiment: 6 }] },
    { units: [{ ...hero, regiment: 0 }] },
    { units: [hero, { ...hero, id: 'h2' }] },
    { units: [{ ...hero, reinforced: true }] },
    { costs: { formation: 20 } },
    { costs: { manifestationLore: -1 } },
    { notes: 'a'.repeat(4001) }
  ])('rejects malformed input %#', (fields) => {
    expect(() => validateArmy({ ...army, ...fields })).toThrow();
  });
  it('keeps incomplete armies editable and identifies suspect groups and duplicates', () => {
    const units = Array.from({ length: 5 }, (_, i) => ({ ...unit, id: String(i), unique: true }));
    const draft = validateArmy({ ...army, units });
    expect(suggestions(draft).join(' ')).toMatch(/general.*limit of 4.*Unique/);
  });
  it('keeps army IDs independent from 40K and guards legacy backup parsing', () => {
    const bundle = {
      format: 'depot-user-data',
      formatVersion: 1,
      rosters: [{ id: army.id, name: 'Other', factionId: 'test' }],
      collections: []
    };
    const read = (extra: object) => parseBackup(JSON.stringify({ ...bundle, ...extra }), 'json');
    expect(read({}).aosArmies).toBeUndefined();
    expect(getAosArmyConflictIds(read({ aosArmies: [army] }), new Set([army.id]))).toEqual(
      new Set([army.id])
    );
    expect(() => read({ aosArmies: [army, army] })).toThrow(/duplicate/i);
    expect(() => read({ aosArmies: [{ ...army, units: [null] }] })).toThrow(/item 1/i);
  });
  it('pins all alliances, reviewed points, wrapped names, flags and universal lores', () => {
    const profiles = factions.flatMap((f) => f.units);
    expect(factions.filter((f) => f.units.some((u) => !u.legends))).toHaveLength(25);
    expect(profiles).toHaveLength(959);
    expect(profiles.filter((u) => u.legends)).toHaveLength(170);
    expect(profiles.some((u) => u.reinforceable && u.size === 1)).toBe(false);
    expect(unit).toMatchObject({ points: 90, size: 5, hero: false });
    expect(profiles.find((u) => u.name === 'Eidolon of Mathlann, Aspect of the Sea')).toMatchObject(
      { hero: true, size: 1 }
    );
    expect(factions.find((f) => f.name === 'Helsmiths of Hashut')?.alliance).toBe('Chaos');
    expect(options).toHaveLength(409);
    expect(options).toContainEqual({
      faction: '*',
      field: 'manifestationLore',
      name: 'Forbidden Power',
      points: 20
    });
  });
});
