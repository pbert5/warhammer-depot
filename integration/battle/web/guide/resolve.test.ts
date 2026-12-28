import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ruleContentLabel } from '../roster-rules-text';
import { guideContext, referenceSquad } from './context';
import { diceTotal, resolve, woundThreshold } from './resolve';
import { melee, shooting } from './weapons';
import { currentStep } from './walkthrough';
import { validAnswer, type Flow, type Step, type Turn } from './steps';

const squad = referenceSquad(JSON.parse(readFileSync('public/data/factions/orks/datasheets/000000046.json', 'utf8')));
const ctx = { ...guideContext(squad, squad.models[0].key), reference: false };
const turn: Turn = { move: 'advance', riled: true, shocked: false, engaged: false, noCharge: false, action: false };

function run(flow: Flow, ...choices: string[]) {
  const steps: Step[] = [];
  let next = flow.next();
  while (!next.done) {
    const step = next.value;
    steps.push(step);
    const answer = step.options || step.number ? choices.shift() : '';
    if (answer === undefined || !validAnswer(step, answer)) {
      throw new Error(`Unexpected ${step.title} ${JSON.stringify(step.options)} for ${answer}`);
    }
    next = flow.next(answer);
  }
  expect(choices).toEqual([]);
  return steps.map(step => [step.title, ruleContentLabel(step.body ?? ''), ...step.checks?.map(ruleContentLabel) ?? []].join(' ')).join('\n');
}

describe('11th edition Stompa', () => {
  it('reads the real loadout, preserves dice and uses the wound chart', () => {
    expect(ctx.stompa && ctx.waaagh && ctx.has('Towering')).toBe(true);
    expect(ctx.rows.map(r => r.attackCount)).toEqual([5, 1, 1, 1, 1, 1]);
    expect(diceTotal('3', 5, '2', 1)).toBe('15 + 10 = 25');
    expect(diceTotal('3D6+3', 1, '', 0)).toBe('3D6+3');
    expect([7, 8, 14, 15, 28].map(t => woundThreshold('14', t))).toEqual([2, 3, 4, 5, 6]);
    expect(woundThreshold('—', 8)).toBeUndefined();
  });

  it('counts five rapid-fire guns and skips conditional Lethal Hits against vehicles', () => {
    const log = run(resolve(ctx, turn, ctx.rows[0], { label: 'Target 1' }),
      'Yes', 'Yes', 'No', 'Yes', 'No', 'Yes', '12', 'No');
    expect(log).toContain('15 + 10 = 25');
    expect(log).toContain('Keep 4+');
    expect(log).not.toContain('Use Lethal Hits');
    expect(log).not.toContain('saves');
  });

  it('resolves the selected Gatler mode once, skipping every hit prompt for Torrent', () => {
    const skip = 'Skip unused weapons';
    const log = run(shooting(ctx, { ...turn }), 'Yes', skip, skip, skip,
      'Supa-gatler - Point Blank · ↑ 12″ · 3D6+3 attacks · Torrent', 'Target 1 · new enemy', '7', 'No');
    expect(log).toContain('3D6+3 automatic hits');
    expect(log).not.toMatch(/Roll .*hit dice|Lethal Hits|Sustained Hits/);
  });

  it('applies Blast, Damaged and Cleave, including the split exception', () => {
    const log = run(resolve({ ...ctx, damaged: true }, turn, ctx.rows[1], { label: 'Target 1' }), '12', 'No', 'No', 'No');
    expect(log).toMatch(/12 \+ 4 = 16 hit dice/);
    expect(log).toContain('Keep 6+');
    expect(run(melee(ctx, { ...turn, engaged: true }), 'No', 'Target 1 · new enemy', '10', 'No')).toContain('6 + 8 = 14');
    const split = run(melee(ctx, { ...turn, engaged: true }), 'Yes', 'Target 1 · new enemy', '2', 'Target 2 · new enemy', 'Yes', 'No', 'No');
    expect(split).toContain('Roll 2 hit dice');
    expect(split).toContain('Roll 4 hit dice');
  });

  it('separates half strength from damaged and replays earlier decisions cleanly', () => {
    expect(currentStep(ctx, ['Play my turn', '', '', 'No']).title).toBe('Finish the Command phase');
    expect(currentStep({ ...ctx, wounds: 15 }, ['Play my turn', '', '', 'No']).title).toMatch(/Insane Bravery/);
    expect(currentStep(ctx, ['Take damage']).title).toBe('Identify the damage');
    expect(() => currentStep(ctx, ['bogus'])).toThrow();
    expect(currentStep({ ...ctx, destroyed: true }, []).title).toBe('Are any units embarked?');
  });
});

describe('whole turn continuity', () => {
  function play(choices: string[]) {
    const answers: string[] = [];
    const screens: Step[] = [];
    for (let i = 0; i < 100; i++) {
      const step = currentStep(ctx, answers);
      screens.push(step);
      if (step.done) {
        expect(choices).toEqual([]);
        return screens;
      }
      const answer = step.options || step.number ? choices.shift() : '';
      if (answer === undefined || !validAnswer(step, answer)) throw new Error(step.title);
      answers.push(answer);
    }
    throw new Error('The guide did not finish');
  }

  it('completes a quiet turn with no attacks, passengers or redundant dice', () => {
    const screens = play(['Play my turn', 'No', 'Unengaged', 'No passengers', 'Remain Stationary',
      'No', 'No', 'No', 'No', 'No']);
    expect([...new Set(screens.map(step => step.phase))]).toEqual([
      'Start', 'Command', 'Movement', 'Shooting', 'Charge', 'Fight', 'End of turn', 'Stompa'
    ]);
    expect(screens.some(step => step.number)).toBe(false);
    expect(screens.some(step => /fire|charge/i.test(step.title))).toBe(true);
    expect(screens.some(step => /declare a target|roll to hit|disembark/i.test(step.title))).toBe(false);
  });

  it('lets Titanic shoot on an action, blocks charging and remembers completion', () => {
    const screens = play(['Play my turn', 'No', 'Unengaged', 'No passengers', 'Remain Stationary',
      'Yes', 'No', 'No', 'Yes']);
    expect(screens.map(step => step.title)).toEqual(expect.arrayContaining([
      'Mark the action', 'Will Stompa fire?', 'Skip the charge', 'Compare control', 'Check the action'
    ]));
  });

  it('checks destruction before attempting to fight on the opponent’s turn', () => {
    const screens = play(['Play the opponent’s turn', 'No', 'Yes', 'Mortal wound(s)', '30', 'No', '6']);
    expect(screens.map(step => step.title)).toContain('Resolve the explosion');
    expect(screens.some(step => /charge|fight/i.test(step.phase))).toBe(false);
  });
});
