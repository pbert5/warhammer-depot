import { expect, it } from 'vitest';
import { equipmentFor, offersFor, unqualifiedName } from './equipment-profile';

it('compares the matching weapon across different markets and editions', () => {
  const entry = equipmentFor('Lasgun', '2023')!;
  const offers = offersFor(entry);
  expect(offers).toContain(entry);
  expect(offers.some((e) => e.edition === '2026')).toBe(true);
  expect(offers.some((e) => e.houses.includes('House Escher'))).toBe(true);
  expect(offers.every((e) => unqualifiedName(e).toLowerCase() === 'lasgun')).toBe(true);
  expect(entry.fighterTypes).toContain('Sister');
});
