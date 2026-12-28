import type { depot } from '@depot/core';
import { describe, expect, it } from 'vitest';
import { reminders, timingChecks } from './abilities';
import type { GuideContext } from './steps';

function ability(name: string, description = '', type = 'Datasheet'): depot.Ability {
  return { id: name, name, description, type, legend: '', factionId: 'ORK' };
}

function context(abilities: depot.Ability[], extra: Partial<GuideContext> = {}): GuideContext {
  return {
    sheet: { name: 'Warboss', stratagemIds: ['1', '2', '3'] } as depot.Datasheet,
    stompa: false, abilities, passengers: [], alive: 1, starting: 1, rows: [],
    name: 'Warboss', model: undefined, damaged: false, waaagh: true, ability: () => false,
    has: name => ['orks', 'warboss', 'infantry'].includes(name.toLowerCase()), ...extra
  };
}

const list = (...args: Parameters<typeof reminders>) => [...reminders(...args)];
const titles = (...args: Parameters<typeof reminders>) => list(...args).map(step => step.title);

describe('phase-specific model reminders', () => {
  it('keeps the Stompa’s guided rules out of the manual checks', () => {
    const ctx = context(['Damaged', 'Deadly Demise', 'Waaagh!', 'Super-heavy Walker', 'Waaagh! Effigy', 'Idol of Belligerence']
      .map(name => ability(name, 'In your Movement phase, move a unit.')), { stompa: true });
    expect(list(ctx, 'Setup')).toEqual([]);
    expect(list(ctx, 'Movement')).toEqual([]);
  });

  it('prioritises the trigger over the effect and keeps enemy-only timing separate', () => {
    const ctx = context([
      ability('Ammo', 'In your Shooting phase, when selected to shoot, re-roll hit rolls.'),
      ability('Ambush', 'At the end of your opponent’s Fight phase, you can make a normal move.'),
      ability('Orders', 'In your Command phase, gain +1 to hit rolls until the end of your Shooting phase.', 'Faction'),
      ability('On guard', 'Attacks that target this unit have -1 AP.', 'Wargear')
    ]);
    expect(titles(ctx, 'Movement')).toEqual([]);
    expect(titles(ctx, 'Shooting')).toEqual(['Ammo']);
    expect(titles(ctx, 'Shooting', true)).toEqual([]);
    expect(titles(ctx, 'Fight')).toEqual([]);
    expect(titles(ctx, 'Fight', true)).toEqual(['Ambush']);
    expect(titles(ctx, 'Defense')).toEqual(['On guard']);
    expect(titles(ctx, 'Command')).toEqual(['Orders']);
  });

  it('keeps passive, selected upgrades, deployment and uncertain timing distinct', () => {
    const ctx = context([
      ability('Da Boss', 'At the start of the battle round, gain 1CP.', 'Faction'),
      ability('Bonus', 'If this unit made a charge move, its melee attacks have +1 S.'),
      ability('Scouts', 'Before the game, move.', 'Core'),
      ability('Mystery', 'Change a value &amp; put a marker here.'),
      ability('Leading', 'While this model is leading a unit, its melee attacks have +1 S.')
    ], { enhancement: { name: 'Revenge', detachment: 'Brutes', description: 'When the bearer is destroyed, roll a D6.' } as depot.Enhancement });
    expect(titles(ctx, 'Command')).toEqual(['Da Boss']);
    expect(titles(ctx, 'Fight')).toEqual(['Bonus']);
    expect(titles(ctx, 'Charge')).toEqual([]);
    expect(titles(ctx, 'Destroyed')).toEqual(['Revenge']);
    expect(titles(ctx, 'Setup')).toEqual(['Scouts', 'Mystery']);
    expect(timingChecks(ctx).map(entry => entry.label)).toEqual(['Mystery']);
    expect(list(ctx, 'Setup')[1].body).toContain('Datasheet · Warboss · Change a value & put a marker here.');
  });

  it('only offers relevant detachment subjects and keeps lengthy rules collapsed', () => {
    const description = 'In your Shooting phase or the Fight phase, when a friendly Orks Infantry unit attacks, ' +
      '<ul><li>Check the target.</li><li>Roll a die.</li></ul>'.repeat(10) + 'Keep the last result.';
    const detachment = {
      name: 'Horde', stratagems: [], abilities: [
        ability('Horde attack', description),
        ability('Wrong unit', 'Friendly Boyz units’ melee attacks have a bonus.'),
        ability('Excluded', 'When a friendly Orks unit (excluding Infantry units) is selected to fight, roll one die.')
      ]
    } as unknown as depot.Detachment;
    const ctx = context([], { detachments: [detachment] });
    expect(titles(ctx, 'Fight', true)).toEqual(['Horde attack']);
    expect(titles(ctx, 'Shooting', true)).toEqual([]);
    const [step] = list(ctx, 'Shooting');
    expect(step.body).toContain('Detachment · Horde');
    expect(step.body).not.toContain('Keep the last result.');
    expect(step.details?.[0].text).toContain('Keep the last result.');
    expect(step.details?.[0].text).not.toContain('<li>');
  });

  it('shows only linked, correctly timed tactics behind optional details', () => {
    const stratagems = [
      { id: '1', name: 'Aim', turn: 'Your turn', phase: 'Shooting or Fight phase', cpCost: '1', description: 'Before shooting.' },
      { id: '2', name: 'Duck', turn: 'Opponent’s turn', phase: 'Shooting phase', cpCost: '2', description: 'When targeted.' },
      { id: '3', name: 'Last blast', turn: 'Either player’s turn', phase: 'Any phase', description: 'WHEN: A unit is destroyed.' },
      { id: '4', name: 'Unlinked', turn: 'Your turn', phase: 'Shooting phase' }
    ];
    const ctx = context([], { detachments: [{ name: 'Horde', abilities: [], stratagems } as unknown as depot.Detachment] });
    expect(list(ctx, 'Shooting')[0].details).toEqual([{ label: 'Aim · 1 CP · Horde', text: 'Before shooting.' }]);
    expect(list(ctx, 'Shooting', true)[0].details?.[0].label).toBe('Duck · 2 CP · Horde');
    expect(list(ctx, 'Destroyed', true)[0].details?.[0].label).toContain('Last blast');
    expect(list(ctx, 'Movement')).toEqual([]);
  });
});
