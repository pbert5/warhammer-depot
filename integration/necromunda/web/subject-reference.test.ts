import { describe, expect, it } from 'vitest';
import catalogue from './catalogue.json';
import { offersFor } from './subject-reference';

describe('Necromunda subject reference offers', () => {
  it('keeps all catalogue offers for the same equipment name', () => {
    const offer = catalogue.equipment.find((entry) => entry.name === 'Lasgun');
    expect(offer).toBeDefined();
    expect(offersFor('Lasgun', offer)).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: 'Lasgun' })])
    );
  });

  it('does not turn vehicle names into equipment offers', () => {
    const vehicle = catalogue.vehicles[0];
    expect(offersFor(vehicle.name).some((offer) => offer.name === vehicle.name)).toBe(false);
  });
});
