import { expect, it } from 'vitest';
import { fighterTypeMatches } from './equipment-search';
import catalogue from './catalogue.json';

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

it('resolves the real 2023 fighter and offer names for every seeded house', () => {
  const houses = ['House Cawdor', 'House Delaque', 'House Escher', 'House Goliath', 'House Orlock'];
  for (const house of houses) {
    const fighter = catalogue.fighters.find((entry) => entry.house === house);
    expect(fighter, house).toBeDefined();
    const offer = catalogue.equipment.find(
      (entry) =>
        entry.edition === '2023' &&
        entry.houses.includes(house) &&
        entry.fighterTypes.includes(fighter!.name)
    );
    expect(offer, house + ' explicit offer').toBeDefined();
    expect(fighterTypeMatches(offer!, `${house} ${fighter!.name}`, house)).toBe(true);
    expect(fighterTypeMatches(offer!, `${house} ${fighter!.name}`, 'House Unknown')).toBe(false);
  }
});

it('accepts a punctuation-only house fighter alias only for its explicit offer', () => {
  const fighter = catalogue.fighters.find(
    (entry) => entry.house === 'House Cawdor' && entry.name === 'Word Keeper'
  );
  const offer = catalogue.equipment.find(
    (entry) =>
      entry.edition === '2023' &&
      entry.houses.includes('House Cawdor') &&
      entry.fighterTypes.includes(fighter!.name)
  );
  expect(fighter).toBeDefined();
  expect(offer).toBeDefined();
  expect(fighterTypeMatches(offer!, 'House Cawdor Word-Keeper', 'House Cawdor')).toBe(true);
  expect(
    fighterTypeMatches(
      { ...offer!, fighterTypes: offer!.fighterTypes.filter((name) => name !== 'Word Keeper') },
      'House Cawdor Word-Keeper',
      'House Cawdor'
    )
  ).toBe(false);
});
