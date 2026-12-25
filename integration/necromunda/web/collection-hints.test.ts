import { describe, expect, it } from 'vitest';
import { ownedFighterAvailability, type OwnedFighterCollectionItem } from './collection-hints';
import type { Fighter } from './model';

const item = (name: string, quantity: number, house = 'House Goliath'): OwnedFighterCollectionItem => ({
  kind: 'Fighter', house, name, quantity
});
const fighter = (type: string, status: Fighter['status'] = 'Active'): Fighter => ({
  id: type + status,
  name: type,
  type,
  role: '',
  cost: 0,
  xp: 0,
  status,
  stats: Array(12).fill(null),
  equipment: [],
  skills: [],
  notes: ''
});

describe('ownedFighterAvailability', () => {
  it('matches exact fighter names and house, then subtracts active roster use', () => {
    expect(
      ownedFighterAvailability(
        [item('Forge Boss', 2), item('Forge Boss', 1), item('Stimmer', 1), item('Forge Boss', 4, 'House Escher')],
        [fighter('Forge Boss'), fighter('Forge Boss', 'Retired')],
        'House Goliath'
      )
    ).toEqual([
      { name: 'Forge Boss', owned: 3, used: 1, available: 2 },
      { name: 'Stimmer', owned: 1, used: 0, available: 1 }
    ]);
  });

  it('does not suggest exhausted, non-fighter, or invalid collection records', () => {
    expect(
      ownedFighterAvailability(
        [item('Forge Boss', 1), { ...item('Weapon', 3), kind: 'Equipment' }, item('Bad', 0)],
        [fighter('Forge Boss')],
        'House Goliath'
      )
    ).toEqual([]);
  });
});
