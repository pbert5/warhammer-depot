import { expect, it } from 'vitest';
import orkNames from './ork-names.json';
import { orkAliases } from './ork-aliases';
import { orkText } from './ork-text';

it('gives Ork UI copy priority and turns fresh prose into a WAAAGH', () => {
  expect(orkText('  Save changes ')).toBe('  Save da changes, ya git ');
  expect(orkText('Hello friend, welcome to the library!')).toContain(
    'OI matey, WAAAGH ta da stash!'
  );
  expect(orkText('Every Boy is equipped with a weapon.')).toContain(
    'Every Boy iz kitted wiv a dakka.'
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

it('preserves every Ork datasheet, model and weapon name in isolation and in prose', () => {
  expect(orkNames).toEqual(expect.arrayContaining(['Boyz', 'Nob', 'Power Klaw', 'Kill Rig']));
  for (const name of orkNames) {
    expect(orkText(name)).toBe(name);
    expect(orkText('Your units: ' + name + '.')).toBe('Yer Mobs: ' + name + '.');
  }
});

it('keeps Ork spelling and casing while translating surrounding prose and other factions', () => {
  expect(orkText('Boyz, Kommandos and Squighog Boyz')).toBe('Boyz, Kommandos an Squighog Boyz');
  expect(orkText('1-2 Nob models and 9-18 Boy models')).toBe('1-2 Nob models an 9-18 Boy models');
  expect(orkText('The Boss Nob is equipped with')).toBe('Da Boss Nob iz kitted wiv');
  expect(orkText('Orks: BOYZ, Lootas and boys')).toBe('Orks: BOYZ, Lootas an boys');
  expect(orkText('Big Mek with Shokk Attack Gun and POWER KLAW')).toBe(
    'Big Mek with Shokk Attack Gun an POWER KLAW'
  );
  expect(orkText('Space Marines and Chaos Space Marines')).toBe('Beakie Boyz an Spiky Humie Ladz');
});

it('keeps numeric game details in every faction alias and in rule prose', () => {
  for (const key of Object.keys(orkAliases)) {
    expect(orkText(key).match(/\d+/g)).toEqual(key.match(/\d+/g));
  }
  const rule = orkText('This unit cannot shoot within 6″. D6+1 attacks, AP -2, 3+.');
  expect(rule).toContain('CAN’T');
  expect(rule).toContain('within 6″. D6+1 attacks, AP -2, 3+.');
});
