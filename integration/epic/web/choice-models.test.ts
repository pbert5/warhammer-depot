import { describe, expect, it } from 'vitest';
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

  it('does not claim a model count for upgrades or custom entries', () => {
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
