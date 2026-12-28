import { describe, expect, it } from 'vitest';
import type { depot } from '@depot/core';
import { ruleContentLabel } from '../roster-rules-text';
import { movement } from './movement';
import { validAnswer, type GuideContext, type Step, type Turn } from './steps';

function context(extra: Partial<GuideContext> = {}): GuideContext {
  return {
    sheet: {} as depot.Datasheet,
    model: { name: 'Stompa', m: '10″', ld: '6+' } as depot.Model,
    name: 'Stompa', rows: [], abilities: [], passengers: [],
    alive: 1, starting: 1, wounds: 30, damaged: false, stompa: true, waaagh: true,
    has: name => ['Vehicle', 'Frame', 'Transport'].includes(name),
    ability: name => name === 'Super-heavy Walker',
    ...extra
  };
}

const infantry = context({
  name: 'Boy', model: { name: 'Boy', m: '6"' } as depot.Model,
  alive: 8, starting: 10, wounds: 1, stompa: false,
  has: name => name === 'Infantry', ability: () => false
});

// Require an explicit answer for each decision and an acknowledgement for
// every other step. Unexpected screens should fail, even on a passing path.
function walk(ctx: GuideContext, answers: string[], shocked = false) {
  const turn: Turn = { move: 'normal', engaged: false, shocked, riled: false, noCharge: false, action: false };
  const flow = movement(ctx, turn);
  const steps: Step[] = [];
  let next = flow.next();
  for (const answer of answers) {
    if (next.done) throw new Error(`Unexpected answer ${answer}`);
    expect(validAnswer(next.value, answer), next.value.title).toBe(true);
    steps.push(next.value);
    next = flow.next(answer);
  }
  expect(next.done, next.done ? 'Finished' : next.value.title).toBe(true);
  return { turn, steps, titles: steps.map(step => step.title) };
}

describe('guided Movement', () => {
  it('keeps passengers, hazards, movement rolls and terrain out of a stationary Stompa turn', () => {
    const { turn, titles } = walk(context(), ['Unengaged', 'No passengers', 'Remain Stationary', '']);
    expect(titles).toHaveLength(4);
    expect(turn).toMatchObject({ move: 'stationary', riled: true, engaged: false });
  });

  it('uses the second Advance die and only tests Mobile after opting in and moving', () => {
    const { turn, titles } = walk(context({ wounds: 12 }), ['Unengaged', 'No passengers', 'Advance', '2', 'Yes', '4', 'Yes', '', '1', '3', '']);
    expect(titles.slice(-4)).toEqual(['Move Stompa up to 14″', 'Check Mobile after moving', 'Resolve Mobile damage', 'Record the wounds']);
    expect(turn).toMatchObject({ move: 'advance', riled: true, movementDamage: 3, shocked: false });
    const kept = walk(context(), ['Unengaged', 'No passengers', 'Advance', '5', 'No', 'No', '']);
    expect(kept.titles.at(-1)).toBe('Move Stompa up to 15″');
  });

  it('offers staying engaged even when shocked, and no Ordered Retreat', () => {
    const stay = walk(context(), ['Engaged', 'No passengers', 'Remain Stationary', ''], true);
    expect(stay.turn.engaged).toBe(true);
    const fatal = walk(context({ wounds: 3 }), ['Engaged', 'No passengers', 'Fall Back', '', '2', '3'], true);
    expect(fatal.turn.move).toBe('destroyed');
    expect(fatal.titles).not.toContain('Choose a Fall Back mode');
  });

  it('tests an unshocked unit after a Desperate Escape, unlike Ordered Retreat', () => {
    const escape = walk(context(), ['Engaged', 'No passengers', 'Fall Back', 'Desperate Escape', '4', 'No', '', 'No']);
    expect(escape.turn).toMatchObject({ move: 'fall-back', engaged: false, noCharge: true, shocked: true });
    const ordered = walk(context(), ['Engaged', 'No passengers', 'Fall Back', 'Ordered Retreat', 'No', '']);
    expect(ordered.turn.shocked).toBe(false);
  });

  it('offers early tactical and late rapid passenger exits, with Idol on selection even without roster assignments', () => {
    const early = walk(context(), ['Unengaged', 'Disembark now', '', 'Yes', '', 'No', 'No', 'Normal Move', 'No', '']);
    expect(early.titles.slice(2, 5)).toEqual(['Idol of Belligerence', 'Can the whole unit fit within 3″?', 'Tactical Disembark']);
    const late = walk(context({ passengers: ['Boyz'] }), ['Unengaged', 'Stay aboard for now', 'Normal Move', 'No', '', 'Disembark now', '', 'Yes', '', 'No']);
    expect(late.titles).toContain('Rapid Disembark');
    expect(late.titles).not.toContain('Tactical Disembark');
    expect(ruleContentLabel(late.steps[1].body!)).toContain('Boyz');
  });

  it('applies disembark restrictions to the actual passenger', () => {
    const ctx = { ...infantry, transport: 'Stompa' };
    const tactical = walk(ctx, ['Embarked', 'Before moving or stationary', '', 'Yes', '', 'Normal Move', '']);
    expect(tactical.turn).toMatchObject({ move: 'normal', riled: true, noCharge: false });
    expect(tactical.steps[5].options).toEqual(['Normal Move', 'Advance']);
    const combat = walk(ctx, ['Embarked', 'Before moving or stationary', '', 'No', '0', 'Yes', '', 'Yes']);
    expect(combat.turn).toMatchObject({ noCharge: true, shocked: true, engaged: true });
    const rapid = walk(ctx, ['Embarked', 'After a Normal Move', '', 'Yes', '']);
    expect(rapid.turn).toMatchObject({ riled: true, noCharge: true, shocked: false });
    expect(walk(ctx, ['Embarked', 'Stay aboard']).turn.move).toBe('embarked');
  });

  it('keeps reserve, oversized arrival and Deep Strike separate', () => {
    expect(walk(context(), ['Strategic Reserves', 'No', '']).turn.move).toBe('absent');
    const large = walk(context(), ['Strategic Reserves', 'Yes', 'Yes', 'Yes', '', 'Stay aboard']);
    expect(large.turn).toMatchObject({ move: 'arrival', noShoot: true, noCharge: true });
    const deep = walk({ ...infantry, ability: name => name === 'Deep Strike' }, ['Strategic Reserves', 'Yes', 'Yes', 'Yes', '']);
    expect(deep.turn).toMatchObject({ move: 'arrival', noShoot: false, noCharge: false });
  });

  it('declares flight before the Advance die and has no Ork decisions for another faction', () => {
    const flying = { ...infantry, waaagh: false, has: (name: string) => name === 'Fly' };
    const { titles } = walk(flying, ['Unengaged', 'Advance', 'Yes', '4', '']);
    expect(titles.slice(-3)).toEqual(['Take to the skies?', 'Roll to Advance', 'Move Boy up to 8″']);
  });

  it('allows no further moves with a printed dash for Move', () => {
    const immobile = { ...infantry, model: { ...infantry.model!, m: '-' } };
    const { turn, titles } = walk(immobile, ['Unengaged', '']);
    expect(turn).toMatchObject({ move: 'stationary', noCharge: true });
    expect(titles).not.toContain('Choose the move');
  });

  it('never offers a late exit after the transport advances and lets Mobile destroy it', () => {
    const { turn, titles } = walk(context({ wounds: 1 }),
      ['Unengaged', 'Stay aboard for now', 'Advance', '5', 'No', 'Yes', '', '1', '1']);
    expect(turn).toMatchObject({ move: 'destroyed', movementDamage: 1 });
    expect(titles).not.toContain('Disembark after moving?');
  });
});
