import { describe, expect, it } from 'vitest';
import { profiles } from './profiles.json';
import { profileModels } from './model-breakdown';

const profile = (name: string, group?: string) =>
  profiles.find((item) => item.name === name && (!group || item.group === group))!;

describe('1997 Epic profile model breakdowns', () => {
  it('covers every catalogue profile with a usable explanation', () => {
    expect(profiles).toHaveLength(138);
    for (const item of profiles) {
      const result = profileModels(item);
      expect(result.kind, `${item.faction}/${item.group}/${item.name}`).toBeTruthy();
      expect(result.note, `${item.faction}/${item.group}/${item.name}`).toBeTruthy();
      expect(typeof result.typical).toBe('boolean');
      if (result.min !== null && result.max !== null)
        expect(result.min).toBeLessThanOrEqual(result.max);
    }
  });

  it('uses the 1997 conventions for infantry, cavalry, foot artillery and vehicles', () => {
    expect(profileModels(profile('Space Marines'))).toMatchObject({
      kind: 'Infantry stand',
      min: 5,
      max: 5,
      typical: true
    });
    expect(profileModels(profile('Bike', 'Space Marine vehicle'))).toMatchObject({
      kind: 'Cavalry/bike stand',
      min: 3,
      max: 3,
      typical: false
    });
    expect(profileModels(profile('Heavy Artillery'))).toMatchObject({
      kind: 'Field artillery model',
      min: 1,
      max: 1,
      typical: false
    });
    expect(profileModels(profile('Support Weapons'))).toMatchObject({
      kind: 'Field artillery model',
      min: 1,
      max: 1
    });
    expect(profileModels(profile('Griffon mortar'))).toMatchObject({
      kind: 'Vehicle model',
      min: 1,
      max: 1
    });
    expect(profileModels(profile('Dactylis'))).toMatchObject({
      kind: 'Vehicle model',
      min: 1,
      max: 1
    });
    expect(profileModels(profile('Stompa'))).toMatchObject({
      kind: 'Vehicle model',
      min: 1,
      max: 1
    });
    expect(profileModels(profile('Coven Limousine'))).toMatchObject({
      kind: 'Vehicle model',
      min: 1,
      max: 1
    });
    expect(profileModels(profile('Thunderbolt fighter'))).toMatchObject({
      kind: 'Aircraft model',
      min: 1,
      max: 1
    });
    expect(profileModels(profile('Lightning'))).toMatchObject({
      kind: 'Aircraft model',
      min: 1,
      max: 1
    });
  });

  it('keeps Gargoyles as an unfixed flying-infantry swarm', () => {
    expect(profileModels(profile('Gargoyles'))).toMatchObject({
      kind: 'Flying infantry swarm',
      min: null,
      max: null,
      typical: false
    });
  });
});
