import { expect, it } from 'vitest';
import { fighterTypeMatches } from './equipment-search';

const offer = (fighterTypes: string[], houses = ['House Goliath']) => ({
  fighterTypes,
  houses
});

it('matches a house-qualified roster name to an explicit short fighter offer', () => {
  expect(fighterTypeMatches(offer(['Forge Boss']), 'House Goliath Forge Boss', 'House Goliath')).toBe(
    true
  );
  expect(fighterTypeMatches(offer(['Forge Boss']), 'Goliath Forge Boss', 'House Goliath')).toBe(
    true
  );
});

it('matches an explicit full fighter offer to its short roster name', () => {
  expect(
    fighterTypeMatches(offer(['House Goliath Forge Boss']), 'Forge Boss', 'House Goliath')
  ).toBe(true);
});

it('does not infer eligibility from another house or from a house-only offer', () => {
  expect(
    fighterTypeMatches(offer(['Forge Boss'], ['House Orlock']), 'House Goliath Forge Boss', 'House Goliath')
  ).toBe(false);
  expect(fighterTypeMatches(offer([], ['House Goliath']), 'Forge Boss', 'House Goliath')).toBe(false);
});

