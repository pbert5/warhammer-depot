import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { depot } from '@depot/core';
import { guideContext, guideStorageKey, referenceSquad } from './context';
import { currentStep } from './walkthrough';
import { shooting } from './weapons';
import type { Turn } from './steps';
import { reminders } from './abilities';

function readSheet(path: string): depot.Datasheet {
  return JSON.parse(readFileSync('public/data/factions/' + path, 'utf8'));
}

describe('catalogue walkthroughs', () => {
  it('offers every starting miniature a valid route, even with no costs or ambiguous profiles', () => {
    const folders = readdirSync('public/data/factions');
    let sheets = 0;
    let models = 0;
    let profileChoices = 0;
    for (const folder of folders) {
      const path = folder + '/datasheets/';
      for (const file of readdirSync('public/data/factions/' + path)) {
        const sheet = readSheet(path + file);
        const squad = referenceSquad(sheet);
        if (!squad.models.length) throw new Error('No models on ' + sheet.name);
        sheets++;
        for (const { key } of squad.models) {
          models++;
          const context = guideContext(squad, key);
          const first = currentStep(context, []);
          if (context.withProfile) {
            profileChoices++;
            for (const option of first.options ?? []) {
              const chosen = context.withProfile(option);
              if (chosen.model?.name !== option || !currentStep(context, [option]).options?.includes('Play my turn')) {
                throw new Error('Unresolved profile on ' + sheet.name + ' · ' + key + ' · ' + option);
              }
            }
          } else if (!first.options?.includes('Play my turn')) throw new Error('No entry on ' + sheet.name);
          const assigned = squad.weapons.filter(w => w.bearers?.length && !w.bearers.includes(key) &&
            w.bearers.every(b => squad.models.some(m => m.key === b)));
          if (context.rows.some(row => assigned.some(item => item.id === row.weaponId))) {
            throw new Error('Borrowed another model’s kit on ' + sheet.name + ' · ' + key);
          }
          if (sheet.wargear.length && !squad.weapons.length && (!context.rows.length || !context.unassigned?.length)) {
            throw new Error('No equipment confirmation on ' + sheet.name);
          }
          if (key === squad.models[0].key) {
            for (const phase of ['Setup', 'Command', 'Movement', 'Shooting', 'Charge', 'Fight', 'Defense', 'Destroyed', 'End of turn'] as const) {
              for (const step of reminders(context, phase)) {
                if (!step.title) throw new Error('Missing reminder title on ' + sheet.name);
              }
            }
          }
        }
      }
    }
    expect(sheets).toBeGreaterThan(1000);
    expect(models).toBeGreaterThan(sheets);
    expect(profileChoices).toBeGreaterThan(0);
  }, 60_000);

  it('separates the Nob’s wounds, casualty and progress from each Boy', () => {
    const squad = referenceSquad(readSheet('orks/datasheets/000000016.json'));
    const nob = squad.models.find(m => m.key.startsWith('Nob'))!.key;
    const boy = squad.models.find(m => m.key.startsWith('Boy'))!.key;
    const identity = (key: string) => guideStorageKey('test', squad.unit.id, key, guideContext(squad, key));
    const full = identity(nob);
    expect(guideContext(squad, nob).wounds).toBe(3);
    expect(guideContext(squad, boy).wounds).toBe(1);
    expect(identity(boy)).not.toBe(full);
    squad.wounds = { [nob]: 1 };
    expect(identity(nob)).not.toBe(full);
    squad.dead.add(nob);
    expect(guideContext(squad, nob).rows).toEqual([]);
    expect(currentStep(guideContext(squad, nob), []).title).toBe('Remove the model');
    expect(guideContext(squad, boy).destroyed).toBe(false);
    squad.dead.clear();
    squad.wounds = {};
    expect(identity(nob)).toBe(full);
  });

  it('only asks about an unknown bearer after choosing to fire, and accepts none', () => {
    const squad = referenceSquad(readSheet('orks/datasheets/000000016.json'));
    const gun = squad.weapons.find(w => w.profiles.some(p => p.type === 'Ranged'))!;
    squad.weapons = [{ ...gun, bearers: undefined }];
    const ctx = guideContext(squad, squad.models[0].key);
    const turn: Turn = { move: 'normal', engaged: false, riled: false, shocked: false, action: false, noCharge: false };
    const branch = shooting(ctx, turn);
    expect(branch.next().value).toMatchObject({ title: `Will ${ctx.name} fire?` });
    expect(branch.next('Yes').value).toMatchObject({ title: `Does ${ctx.name} carry ${gun.name}?` });
    expect(branch.next('No').done).toBe(true);
    const skip = shooting(ctx, turn);
    skip.next();
    expect(skip.next('No').done).toBe(true);
  });
});
