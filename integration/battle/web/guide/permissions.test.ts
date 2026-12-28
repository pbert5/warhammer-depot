import { describe, expect, it } from 'vitest';
import type { depot } from '@depot/core';
import { permits } from './permissions';
import type { GuideContext, Turn } from './steps';

const rule = (description: string) => ({ name: 'Tactics', description }) as depot.Ability;
const ctx = (description: string, extra: Partial<GuideContext> = {}) =>
  ({ abilities: [rule(description)], ...extra }) as GuideContext;
const retreat = { move: 'fall-back' } as Turn;
const advance = { move: 'advance' } as Turn;

describe('conditional movement permissions', () => {
  it('requires confirmation for each activity and accepts either explicit move', () => {
    const unit = ctx('This unit is eligible to shoot and declare a charge in a turn in which it Advanced or Fell Back.');
    const shoot = permits(unit, retreat, 'shoot');
    expect(shoot.next().value).toMatchObject({ options: ['Yes', 'No'] });
    expect(shoot.next('No')).toEqual({ done: true, value: false });
    const charge = permits(unit, advance, 'charge');
    expect(charge.next().done).toBe(false);
    expect(charge.next('Yes').value).toBe(true);
  });

  it('does not confuse movement or action types, negative phrases, or bonuses with permission', () => {
    for (const description of [
      'This unit is not eligible to shoot in a turn in which it Fell Back.',
      'This model cannot shoot after it Fell Back.',
      'This unit is eligible to shoot in a turn in which it Advanced.',
      'This unit is eligible to declare a charge in a turn in which it Fell Back.',
      'After this unit Fell Back, you can re-roll charge rolls.',
      'No models can shoot in a turn in which they Fell Back.'
    ]) expect(permits(ctx(description), retreat, 'shoot').next()).toEqual({ done: true, value: false });
  });

  it('checks an attached leader, enhancement and detachment one source at a time', () => {
    const description = 'The bearer’s unit is eligible to shoot in a turn in which it Fell Back.';
    const unit = ctx('', {
      leaderAbilities: [rule(description)],
      enhancement: { name: 'Gear', description } as depot.Enhancement,
      detachments: [{ name: 'Raiders', abilities: [rule('When selected to make an advance/fall-back move, that move does not prevent that unit from being <b>eligible to declare a charge</b>.')] }] as unknown as depot.Detachment[]
    });
    const shoot = permits(unit, retreat, 'shoot');
    expect(shoot.next().value).toMatchObject({ body: expect.stringContaining('Leader') });
    expect(shoot.next('No').value).toMatchObject({ body: expect.stringContaining('Enhancement') });
    expect(shoot.next('No').value).toBe(false);
    expect(permits(unit, advance, 'charge').next().value).toMatchObject({ body: expect.stringContaining('Raiders') });
    expect(permits(unit, retreat, 'charge').next().done).toBe(false);
  });
});
