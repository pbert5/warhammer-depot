import { describe, expect, it } from 'vitest';
import { equipmentFor, usersFor, vehicleFor } from './subject-reference';

describe('Necromunda subject reference lookup', () => {
  it('resolves equipment profiles and eligible fighter types from the catalogue', () => {
    const item = equipmentFor('Lasgun');
    expect(item).toBeDefined();
    expect(item?.profiles.length).toBeGreaterThan(0);
    expect(usersFor(item!)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Sister', house: 'House Escher' })
      ])
    );
  });

  it('keeps vehicle facts distinct from equipment profiles', () => {
    const vehicle = vehicleFor('Cargo-8 Ridgehauler');
    expect(vehicle).toMatchObject({ movement: 7, hull: 6, armour: [9, 8, 8] });
    expect(equipmentFor('Cargo-8 Ridgehauler')).toBeUndefined();
  });
});
