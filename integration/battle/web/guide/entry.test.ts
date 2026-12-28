import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { guideContext, referenceSquad } from './context';
import { currentStep, type Entry } from './walkthrough';
import { chapters } from './progress';

const squad = referenceSquad(JSON.parse(readFileSync('public/data/factions/orks/datasheets/000000046.json', 'utf8')));
const sheet = guideContext(squad, squad.models[0].key);
const ctx = { ...sheet, reference: false };
const at = (entry: Entry, ...answers: string[]) => currentStep(ctx, answers, entry);

describe('direct walkthrough entries', () => {
  it('opens setup, movement, consolidation and the response to enemy fire independently', () => {
    expect(at('setup').title).toBe('Prepare the battlefield');
    expect(at('own-Movement').title).toBe('Is this unit Battle-shocked?');
    expect(at('consolidate').title).toMatch(/eligibility to consolidate/);
    expect(at('enemy-Shooting').title).toMatch(/Did the enemy wound/);
    expect(at('enemy-Shooting', 'No').done).toBe(true);
    expect(at('enemy-Movement').title).toBe('Watch for enemy moves');
    expect(at('enemy-Command', '', '', 'Yes').title).toBe('Finish the Command phase');
  });

  it('offers a single shortcut for both Supa-gatler profiles and checks eligibility first', () => {
    const groups = chapters(ctx).find(c => c.id === 'turn')!.children!.find(c => c.id === 'own-Shooting')!.children!;
    const guns = groups.filter(c => /supa-gatler/i.test(c.label));
    expect(guns).toHaveLength(1);
    const entry = guns[0].id;
    expect(at(entry).title).toBe('Is this unit engaged?');
    expect(at(entry, 'No', 'Remained Stationary').title).toMatch(/Resolve Supa-gatler/i);
    const fire = at(entry, 'No', 'Remained Stationary', '', 'Yes');
    expect(fire.title).toMatch(/Fire Supa-gatler/i);
    expect(fire.options?.join(' ')).toMatch(/Aimed.*Point Blank/i);
    expect(at(entry, 'No', 'Arrived from reserves', 'Yes').title).toBe('Skip shooting');
  });

  it('checks the actual wounds and skips Insane Bravery when already shocked', () => {
    expect(currentStep(sheet, [], 'battle-shock').number?.max).toBe(30);
    expect(currentStep(sheet, ['15', 'No'], 'battle-shock').title).toBe('Use Insane Bravery?');
    expect(at('battle-shock', 'Yes').title).toBe('Did the Battle-shock roll pass?');
    expect(at('battle-shock', 'No').title).toBe('No Battle-shock test');
  });

  it('limits a casualty to removal and emergency checks', () => {
    const dead = { ...ctx, destroyed: true };
    expect(chapters(dead).map(c => c.id)).toEqual(['destroyed']);
    expect(currentStep(dead, [], 'destroyed').title).toBe('Are any units embarked?');
  });
});
