import { describe, expect, it } from 'vitest';
import { detachments } from './catalogue.json';
import { choiceModels } from './choice-models';

describe('choiceModels', () => {
  it('scales a multi-unit catalogue choice and saved quantity', () => {
    expect(
      choiceModels('E40K_Imperium_SM_Detachment', {
        role: 'Main force',
        name: '2 Space Marine Units',
        quantity: 2
      })
    ).toMatch(/4 stands/);
  });

  it('reports one model for a vehicle choice', () => {
    expect(
      choiceModels('E40K_Imperium_IG_Artillery', {
        role: 'Support',
        name: 'Leman Russ Battle Tank',
        quantity: 3
      })
    ).toMatch(/3 vehicle/);
  });

  it('counts every listed unit and avoids doubling an annotated unit total', () => {
    for (const detachment of detachments) {
      for (const entry of detachment.entries) {
        const text = choiceModels(detachment.id, entry);
        if (entry.role !== 'Upgrade') expect(text, entry.name).toBeTruthy();
        if (entry.name === '2x Tyranid Warrior Units (2 units)') expect(text).toMatch(/^2 stands/);
        if (entry.name === 'Detachment HQ') expect(text).toContain('no extra model');
        if (entry.name === 'Inquisitor Lord in Land Speeder (Land Speeder w. Hero, Commander)')
          expect(text).toBe('1 vehicle model');
      }
    }
  });

  it('does not claim a model count for changes to a mount or for custom entries', () => {
    expect(
      choiceModels('E40K_ChaosBlackCrusade_CSM_Detachment', {
        role: 'Upgrade',
        name: 'Mount in a Rhino',
        quantity: 1
      })
    ).toBeUndefined();
    expect(
      choiceModels('E40K_ChaosBlackCrusade_CSM_Detachment', {
        role: 'Main force',
        name: 'My own unit',
        quantity: 1
      })
    ).toBeUndefined();
  });
});
