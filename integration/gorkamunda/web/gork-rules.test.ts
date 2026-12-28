import { describe, expect, it } from 'vitest';
import { gorkFighters } from './gork-fighters';
import { gorkExplanation } from './gork-rules';
import { skillReference } from '../necromunda/skill-reference';

describe('Gorkamunda fighter rule coverage', () => {
  it('has an in-app explanation for every listed rule and skill', () => {
    const skills = new Set(
      gorkFighters.flatMap((fighter) => [
        ...fighter.skills,
        ...(fighter.primary ?? []),
        ...(fighter.secondary ?? [])
      ])
    );
    const rules = new Set(gorkFighters.flatMap((fighter) => fighter.rules ?? []));

    for (const name of skills) {
      expect(
        skillReference(name, '2026'),
        `missing N26 skill explanation for ${name}`
      ).toBeTruthy();
    }
    for (const name of rules) {
      expect(gorkExplanation(name), `missing Gorkamunda rule explanation for ${name}`).toBeTruthy();
    }
  });
});
