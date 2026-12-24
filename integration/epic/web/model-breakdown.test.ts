import { describe, expect, it } from 'vitest';
import { profiles } from './profiles.json';
import { profileModels } from './model-breakdown';

const profile = (name: string, group?: string) =>
  profiles.find((item) => item.name === name && (!group || item.group === group))!;

describe('Epic profile model breakdowns', () => {
  it('covers every catalogue profile with a usable explanation', () => {
    expect(profiles).toHaveLength(138);
    for (const item of profiles) {
      const result = profileModels(item);
      expect(result.kind, `${item.faction}/${item.group}/${item.name}`).toBeTruthy();
      expect(result.note, `${item.faction}/${item.group}/${item.name}`).toBeTruthy();
      if (result.min !== null && result.max !== null) expect(result.min).toBeLessThanOrEqual(result.max);
    }
  });

  it('uses infantry stands, mounted stands, artillery stands and single vehicles', () => {
    expect(profileModels(profile('Space Marines'))).toMatchObject({ kind: 'Infantry stand', min: 3, max: 7 });
    expect(profileModels(profile('Bike', 'Space Marine vehicle'))).toMatchObject({ kind: 'Mounted stand', min: 2, max: 4 });
    expect(profileModels(profile('Heavy Artillery'))).toMatchObject({ kind: 'Artillery stand', min: 1, max: 2 });
    expect(profileModels(profile('Leman Russ battle tank'))).toMatchObject({ kind: 'Vehicle model', min: 1, max: 1 });
    expect(profileModels(profile('Thunderbolt fighter'))).toMatchObject({ kind: 'Aircraft model', min: 1, max: 1 });
  });

  it('does not invent a fixed count for distinctive creatures', () => {
    const result = profileModels(profile('Daemon Prince', 'Chaos Daemon infantry'));
    expect(result).toMatchObject({ kind: 'Creature model', min: null, max: null });
    expect(result.note).toMatch(/does not prescribe/i);
  });
});
