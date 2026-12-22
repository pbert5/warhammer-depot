import { describe, expect, it } from 'vitest';

import { getWeaponRule } from './weapon-rules';

describe('getWeaponRule', () => {
  it('preserves the 11th edition Lethal Hits choice and the target restriction', () => {
    const rule = getWeaponRule('LETHAL HITS: non-MONSTER/VEHICLE');

    expect(rule?.description).toContain('may take an automatic wound');
    expect(rule?.restriction).toBe('Applies only if the target is neither MONSTER nor VEHICLE.');
    expect(getWeaponRule('Lethal Hits')?.restriction).toBeUndefined();
  });

  it('keeps Rapid Fire values, including randomized attack counts', () => {
    expect(getWeaponRule('Rapid Fire 1')?.description).toContain('1 extra attack die');
    expect(getWeaponRule(' [rapid fire d6 + 3] ')?.description).toContain('D6+3 extra attack dice');
    expect(getWeaponRule('Rapid Fire 1')?.usesHalfRange).toBe(true);
    expect(getWeaponRule('Melta 2')?.usesHalfRange).toBe(true);
  });

  it('handles numbered and target-specific core abilities together', () => {
    expect(getWeaponRule('Sustained Hits 2: MONSTER/VEHICLE')).toEqual({
      description: 'Each critical hit scores 2 additional hits.',
      restriction: 'Applies only if the target is MONSTER or VEHICLE.'
    });
    expect(getWeaponRule('Anti-Epic Hero 2+')?.description).toContain('target is EPIC HERO');
    expect(getWeaponRule('Anti-non-Monster/Vehicle 3+')?.description).toContain(
      'target is neither MONSTER nor VEHICLE'
    );
  });

  it('recognizes renamed and newly introduced 11th edition abilities', () => {
    expect(getWeaponRule('Pistol')).toEqual(getWeaponRule('Close-Quarters'));
    expect(getWeaponRule('Cleave 2')?.description).toContain('all its attacks at one target');
    expect(getWeaponRule('Blast')).toEqual(getWeaponRule('Blast 1'));
  });

  it.each(['Psychic Assassin', 'Conversion', 'Rapid Fire', 'Rapid Fire 1 or 2', 'Lethal Hits:'])(
    'leaves unsupported labels as plain text (%s)',
    (keyword) => expect(getWeaponRule(keyword)).toBeUndefined()
  );
});
