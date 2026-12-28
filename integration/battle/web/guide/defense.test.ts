import { describe, expect, it } from 'vitest';
import type { depot } from '@depot/core';
import { createMockDatasheet } from '@/test/mock-data';
import { ruleContentLabel } from '../roster-rules-text';
import { defend, destroyed } from './defense';
import { validAnswer, type Flow, type GuideContext, type Step, type Turn } from './steps';

const ability = (name: string, parameter: string): depot.Ability => ({
  id: name, name, type: 'Core', description: '', legend: '', factionId: '', parameter
});
const sheet = createMockDatasheet({ name: 'Stompa', slug: 'stompa', factionId: 'ORK' });
const model = { ...sheet.models[0], name: sheet.name, w: '30', sv: '2+', invSv: '5', invSvDescr: '' };
const stompa: GuideContext = {
  sheet, model, name: sheet.name, rows: [], passengers: [], alive: 1, starting: 1, wounds: 30,
  abilities: [ability('Deadly Demise', '2D6'), ability('Damaged', '10')],
  damaged: false, stompa: true, waaagh: true, has: name => name === 'Transport', ability: () => false
};

function turn(): Turn {
  return { move: 'normal', engaged: false, shocked: false, riled: false, noCharge: false, action: false };
}

// Check every prompt against real accepted answers. Checklist steps just advance.
function play(flow: Flow, ...answers: string[]) {
  const steps: Step[] = [];
  let next = flow.next();
  while (!next.done) {
    const step = next.value;
    const answer = step.options || step.number ? answers.shift() : '';
    if (answer === undefined || !validAnswer(step, answer)) throw new Error(step.title);
    steps.push(step);
    next = flow.next(answer);
  }
  expect(answers).toEqual([]);
  return steps;
}

describe('receiving damage', () => {
  it.each([['0', '2+'], ['2', '4+'], ['4', '5+']])(
    'applies AP −%s once, stops at %s and skips damage when saved', (ap, save) => {
      const steps = play(defend(stompa, turn()), 'Normal wound', ap, 'No');
      expect(steps.map(step => step.title)).toEqual([
        'Identify the damage', 'Enter the incoming AP', `Roll saving throws · ${save} saves`, 'Did any saves fail?'
      ]);
      expect(ruleContentLabel(steps[1].body!)).toMatch(/Cover.*Ballistic Skill/);
    }
  );

  it('keeps the half-strength and Damaged thresholds separate and carries forward wounds', () => {
    const state = turn();
    const result = play(defend(stompa, state), 'Normal wound', '1', 'Yes', '15').at(-1)!;
    expect(result.checks?.map(ruleContentLabel).join(' ')).toMatch(/half strength/);
    expect(result.checks?.map(ruleContentLabel).join(' ')).not.toMatch(/Damaged/);
    const next = play(defend(stompa, state), 'Mortal wound(s)', '5');
    expect(next.map(step => step.title)).toEqual([
      'Identify the damage', 'Skip the saving throw', 'How many wounds get through?', 'Stompa · 10 wounds left'
    ]);
    expect(next[2].number).toEqual({ min: 0, max: 15 });
    expect(next.at(-1)?.checks?.map(ruleContentLabel).join(' ')).toMatch(/Damaged 10.*Subtract 1/);
    expect(state.wounds).toBe(10);
    expect(stompa.wounds).toBe(30);
  });

  it('evacuates passengers before rolling for each affected unit and removing the transport', () => {
    const state = turn();
    const steps = play(defend({ ...stompa, passengers: ['Boyz'] }, state), 'Mortal wound(s)', '30', 'Yes', '6');
    expect(state.move).toBe('destroyed');
    const destruction = steps.filter(step => step.phase === 'Destroyed');
    expect(destruction.map(step => step.title)).toEqual([
      'Are any units embarked?', 'Emergency disembark · hazards', 'Place the survivors',
      'Mark the passengers', 'Roll Deadly Demise', 'Resolve the explosion', 'Remove the model'
    ]);
    expect(state.wounds).toBe(0);
    expect(destruction[0].body).toContain('Boyz');
    expect(ruleContentLabel(destruction[2].body!)).toMatch(/wholly within 6″.*within 3″/);
    expect(ruleContentLabel(destruction[5].body!)).toMatch(/2D6 separately/);
  });

  it('skips evacuation when empty and skips the explosion on a 5', () => {
    expect(play(destroyed(stompa), 'No', '5').map(step => step.title)).toEqual([
      'Are any units embarked?', 'Roll Deadly Demise', 'Remove the model'
    ]);
  });

  it('uses the current model only after ordering groups and checks a conditional invulnerable save', () => {
    const unit = {
      ...stompa, stompa: false, waaagh: false, has: () => false, abilities: [], alive: 3, starting: 3,
      model: { ...model, sv: '4+', invSv: '5 *', invSvDescr: 'Against ranged attacks only' }
    };
    const steps = play(defend(unit, turn()), 'Normal wound', 'None', '1', 'No');
    expect(steps[1].title).toBe('Set the allocation order');
    expect(steps[2].body).toBe('Against ranged attacks only');
    expect(steps.at(-1)?.title).toBe('Resolve the current model first');
    expect(play(destroyed(unit)).map(step => step.title)).toEqual(['Remove the model']);
  });

  it('uses printed Feel No Pain and Deadly Demise values outside the Stompa', () => {
    const unit = {
      ...stompa, stompa: false, has: () => false,
      abilities: [ability('Feel No Pain', '6+'), ability('Deadly Demise', 'D3')]
    };
    const steps = play(defend(unit, turn()), 'Mortal wound(s)', '0');
    expect(steps[2].body).toContain('6+');
    expect(ruleContentLabel(play(destroyed(unit), '6')[1].body!)).toContain('D3 separately');
  });
});
