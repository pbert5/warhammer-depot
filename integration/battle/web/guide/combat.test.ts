import { describe, expect, it, vi } from 'vitest';
import type { depot } from '@depot/core';
import { ruleContentLabel } from '../roster-rules-text';
import { charge, fight, heroicIntervention } from './combat';
import { validAnswer, type Flow, type GuideContext, type Step, type Turn } from './steps';

// Isolate the handoff. Weapon mode, target selection and dice have their own tests.
vi.mock('./weapons', () => ({
  *melee(ctx: GuideContext, turn: Turn): Flow {
    yield { phase: 'Fight', title: 'Melee', body: [ctx.damaged ? 'Damaged' : 'Full', turn.charged ? 'Charged' : 'No charge'] };
  }
}));

const stompa: GuideContext = {
  sheet: { damagedW: '' } as depot.Datasheet,
  model: { t: '14' } as depot.Model,
  name: 'Stompa', rows: [], abilities: [{ name: 'Damaged', parameter: '10' } as depot.Ability],
  passengers: [], alive: 1, starting: 1, wounds: 30, damaged: false, stompa: true, waaagh: true,
  has: name => ['Vehicle', 'Frame', 'Walker'].includes(name),
  ability: name => name === 'Super-heavy Walker'
};

function status(overrides: Partial<Turn> = {}): Turn {
  return { move: 'normal', engaged: false, shocked: false, riled: true, noCharge: false, action: false, ...overrides };
}

function play<T>(flow: Flow<T>, ...choices: string[]) {
  const steps: Step[] = [];
  let next = flow.next();
  while (!next.done) {
    const step = next.value;
    const answer = step.options || step.number ? choices.shift() : '';
    if (answer === undefined || !validAnswer(step, answer)) throw new Error(`Unexpected step: ${step.title}`);
    steps.push(step);
    next = flow.next(answer);
  }
  expect(choices).toEqual([]);
  return { steps, titles: steps.map(({ title }) => title), result: next.value };
}

describe('guided Charge phase', () => {
  it('lets a riled Stompa charge after Advancing, even when shocked, without offering Stratagems', () => {
    const turn = status({ move: 'advance', shocked: true });
    const { steps, result } = play(charge(stompa, turn), 'Yes', '7', 'Yes');
    expect(result).toBe(true);
    expect(turn.engaged).toBe(true);
    expect(steps[1].number).toBeDefined();
    expect(ruleContentLabel(steps[2].body!)).toContain('within 7″');
    expect(steps[3].checks).toHaveLength(1);
    expect(steps.flatMap(step => [step.title, ruleContentLabel(step.body!)]).join(' ')).not.toMatch(/Impact|Re-roll/);
  });

  it('skips illegal charges and allows declining after the roll', () => {
    for (const turn of [
      status({ move: 'advance', riled: false }), status({ move: 'fall-back' }),
      status({ noCharge: true }), status({ action: true }), status({ engaged: true })
    ]) expect(play(charge(stompa, turn)).result).toBe(false);
    const short = play(charge(stompa, status()), 'Yes', '2', 'No');
    expect(short.titles.at(-1)).toBe('No target in reach');
    expect(short.steps.at(-1)?.options).not.toContain('Yes');
    expect(play(charge(stompa, status()), 'Yes', '8', 'No').result).toBe(false);
  });

  it('re-rolls both dice once and keeps a second Stratagem off that unit this phase', () => {
    const { steps, titles, result } = play(charge(stompa, status()), 'Yes', '2', 'Command Re-roll · 1 CP', '8', 'Yes');
    expect(titles).toContain('Re-roll both dice');
    expect(steps.at(-2)?.options).not.toContain('Command Re-roll · 1 CP');
    expect(titles.at(-1)).toBe('Move up to 8″');
    expect(result).toBe(true);
  });

  it('uses T14 for Crushing Impact, updates damaged melee and retains charge priority even after losing the target', () => {
    const turn = status({ wounds: 12 });
    const impact = play(charge(stompa, turn), 'Yes', '9', 'Yes', 'Yes', '2', 'No');
    expect(impact.titles).toContain('Roll 14D6');
    expect(turn).toMatchObject({ engaged: false, charged: true, wounds: 10 });
    const combat = play(fight(stompa, turn, impact.result, false), 'No', 'Yes', 'No');
    expect(combat.titles).toContain('Fight in the first group');
    expect(combat.titles).toContain('Overrun Fight');
    expect(combat.steps.find(step => step.title === 'Melee')?.body).toEqual(['Damaged', 'Charged']);
    expect(stompa.wounds).toBe(30);
  });

  it('hands off fatal impact damage before a fight can begin', () => {
    const turn = status({ wounds: 1 });
    play(charge(stompa, turn), 'Yes', '6', 'Yes', 'Yes', '1');
    expect(turn.move).toBe('destroyed');
    expect(play(fight(stompa, turn, true, false)).steps).toEqual([]);
  });

  it('only permits eligible Heroic Intervention and applies the chosen mode before moving', () => {
    const tank = { ...stompa, has: (name: string) => name === 'Vehicle' };
    expect(play(heroicIntervention(tank, status())).steps).toEqual([]);
    expect(play(heroicIntervention(stompa, status({ shocked: true }))).steps).toEqual([]);
    const leap = play(heroicIntervention(stompa, status()), 'Yes', 'Leap to Defend', '8', 'Yes');
    expect(ruleContentLabel(leap.steps[3].body!)).toContain('completed charge moves');
    const fray = play(heroicIntervention(stompa, status()), 'Yes', 'Into the Fray', '11', 'Yes');
    expect(fray.titles.at(-1)).toBe('Move up to 6″');
    expect(fray.result).toBe(true);
  });
});

describe('guided Fight phase', () => {
  it('piles in first, then selects once in order on the opponent’s turn', () => {
    const { steps, titles } = play(fight(stompa, status({ engaged: true }), false, true), 'Yes', 'Yes', 'No');
    expect(titles.indexOf('Move up to 3″')).toBeLessThan(titles.indexOf('Wait for your pick'));
    expect(titles).toContain('Check Counteroffensive');
    expect(titles).not.toContain('Overrun Fight');
    expect(titles.filter(title => title === 'Melee')).toHaveLength(1);
    expect(ruleContentLabel(steps.find(step => step.title === 'Wait for your pick')!.body!)).toContain('Your opponent picks first');
  });

  it('tracks loss of engagement at selection and new arrivals during consolidation', () => {
    const lost = play(fight(stompa, status({ engaged: true }), false, false), 'No', 'No', 'No', 'No');
    expect(lost.titles).toContain('Overrun Fight');
    expect(lost.titles).not.toContain('Melee');
    const late = play(fight(stompa, status(), false, false), 'During consolidation', 'No');
    expect(late.titles).toContain('Fight back now');
    expect(late.titles.at(-1)).toBe('Melee');
    expect(play(fight(stompa, status(), false, true), 'No').titles).toHaveLength(1);
  });

  it('skips this model’s weapon choices if only other models in its squad are engaged', () => {
    const unit = { ...stompa, alive: 4, starting: 5, stompa: false };
    const combat = play(fight(unit, status({ engaged: true }), false, false), 'No', 'Yes', 'No', 'No');
    expect(combat.titles).not.toContain('Melee');
    expect(combat.titles.at(-1)).toBe('Consolidate?');
  });

  it('offers only the first legal consolidation mode, then checks newly engaged enemies', () => {
    for (const [mode, answers] of [
      ['Ongoing Consolidation', ['Yes']],
      ['Engaging Consolidation', ['No', 'Yes']],
      ['Objective Consolidation', ['No', 'No', 'Yes']]
    ] as const) {
      const { titles } = play(fight(stompa, status({ engaged: true }), false, false), 'No', 'Yes', 'Yes', ...answers);
      expect(titles.filter(title => title.endsWith(' Consolidation'))).toEqual([mode]);
      expect(titles.includes('Check for a fight back')).toBe(mode !== 'Objective Consolidation');
    }
  });
});
