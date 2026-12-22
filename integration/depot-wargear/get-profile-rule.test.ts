import type { depot } from '@depot/core';
import { describe, expect, it } from 'vitest';

import { getProfileRule } from './get-profile-rule';

const conversion: depot.Ability = {
  id: '',
  name: 'Conversion',
  type: 'Wargear profile',
  factionId: '',
  legend: '',
  description: '<p>Applies beyond 12″.</p>'
};

describe('getProfileRule', () => {
  it('matches an exact profile rule and preserves its original description', () => {
    const sameNameUnitAbility = { ...conversion, type: 'Datasheet' };

    expect(getProfileRule('  [CONVERSION] ', [sameNameUnitAbility, conversion])).toBe(conversion);
    expect(getProfileRule('Conversion Beam', [conversion])).toBeUndefined();
    expect(getProfileRule('Conversion', [sameNameUnitAbility])).toBeUndefined();
  });

  it('matches the full ability label when it has a parameter', () => {
    const numbered = { ...conversion, parameter: '12"' };

    expect(getProfileRule('Conversion  12"', [numbered])).toBe(numbered);
    expect(getProfileRule('Conversion', [numbered])).toBeUndefined();
  });

  it('returns a shared description but leaves conflicting variants unresolved', () => {
    const sameText = { ...conversion, description: ` ${conversion.description} ` };
    const otherDistance = { ...conversion, description: '<p>Applies beyond 24″.</p>' };

    expect(getProfileRule('Conversion', [conversion, sameText])).toBe(conversion);
    expect(getProfileRule('Conversion', [conversion, otherDistance])).toBeUndefined();
  });

  it('leaves empty and unavailable rules unresolved', () => {
    expect(getProfileRule('Conversion', [])).toBeUndefined();
    expect(getProfileRule('', [conversion])).toBeUndefined();
    expect(getProfileRule('Conversion', [{ ...conversion, description: ' ' }])).toBeUndefined();
  });
});
