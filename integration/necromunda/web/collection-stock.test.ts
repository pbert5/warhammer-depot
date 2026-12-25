import { expect, it } from 'vitest';
import { availableFighters } from './collection-stock';
import { presetsFor } from './presets';

it('suggests only matching spare models, without reserving or changing them', () => {
  const house = 'House Orlock';
  const item = { house, kind: 'Fighter' as const, name: 'Road Captain', quantity: 1 };
  const stock = [
    item, { ...item, quantity: 2 }, { ...item, house: 'House Escher' },
    { ...item, kind: 'Equipment' as const }, { ...item, name: 'Road Captain conversion' }
  ];
  const profiles = presetsFor(house, '2023');
  const fighter = { type: item.name, status: 'Active' as const };
  const roster = [fighter, { ...fighter, status: 'Recovery' as const }];
  const result = availableFighters(stock, [...roster, { ...fighter, status: 'Retired' }], house, profiles);
  expect(result).toMatchObject([{ preset: { name: item.name }, available: 1 }]);
  expect(availableFighters(stock, [...roster, fighter], house, profiles)).toEqual([]);
  expect(availableFighters(stock, [], house, presetsFor(house, '2026'))).toEqual([]);
  expect(availableFighters(stock, [], house, profiles)[0].available).toBe(3);
});
