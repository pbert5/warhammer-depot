import { expect, it } from 'vitest';
import { orkAliases } from './ork-aliases';
import { orkText } from './ork-text';

it('gives Ork UI copy priority and turns fresh prose into a WAAAGH', () => {
  expect(orkText('  Save changes ')).toBe('  Save da changes, ya git ');
  expect(orkText('Hello friend, welcome to the library!')).toContain(
    'OI matey, WAAAGH ta da stash!'
  );
  expect(orkText('Every Boy is equipped with a weapon.')).toContain(
    'Every Lad iz kitted wiv a dakka.'
  );
});

it.each([
  'Ld',
  'Sv',
  'M T Sv W Ld OC',
  'D6+1',
  'AP −1',
  'M 6″',
  'https://depot.test/hello',
  'ash@example.org'
])('preserves game values and links %s', (value) => {
  expect(orkText(value)).toBe(value);
});

it('keeps irreversible warnings precise', () => {
  expect(orkText('Permanently remove My New Mob? This action cannot be undone.')).toBe(
    'Permanently remove My New Mob? This action cannot be undone.'
  );
});

it('rewrites the long Ork words before their component words', () => {
  expect(orkText('Boyz, Kommandos and Squighog Boyz')).toBe(
    'Da Ladz, Sneaky Ladz an Squig-Hog Ladz'
  );
  expect(orkText('Space Marines and Chaos Space Marines')).toBe('Beakie Boyz an Spiky Humie Ladz');
  expect(orkText('Your units: Kill Rig, Lootas, Boyz')).toBe(
    'Yer Mobs: Kill Rig of Maximum Dakka, Shiny-Stealin Ladz, Da Ladz'
  );
});

it('keeps numeric game details in every faction alias and in rule prose', () => {
  for (const key of Object.keys(orkAliases)) {
    expect(orkText(key).match(/\d+/g)).toEqual(key.match(/\d+/g));
  }
  const rule = orkText('This unit cannot shoot within 6″. D6+1 attacks, AP -2, 3+.');
  expect(rule).toContain('CAN’T');
  expect(rule).toContain('within 6″. D6+1 attacks, AP -2, 3+.');
});
