import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { aeldariModelSymbol, aeldariWeaponSymbol } from './aeldari-defaults';
import { WeaponIcon } from './weapon-icon';

it.each([
  ['DIRE AVENGER EXARCH', 'Dire Avengers', 'exarch'],
  ['DIRE AVENGER', 'Dire Avengers', 'dire-avengers'],
  ['Guardian', 'Guardian Defenders', 'guardian-defenders'],
  ['Guardian', 'Storm Guardians', 'storm-guardians'],
  ['Heavy Weapon Platform', 'Guardian Defenders', 'support-platform'],
  ['Farseer Skyrunner', 'Farseer Skyrunner', 'farseer'],
  ['Wraithknight', 'Wraithknight with Ghostglaive', 'wraithknight'],
  ['Ynnari Archon', 'Ynnari Archon', undefined]
])('resolves %s in %s', (role, unit, id) => {
  expect(aeldariModelSymbol(role, unit)?.id).toBe(id);
});

it.each([
  ['Prism cannon – focused lances', 'prism-cannon'],
  ['Twin bright lance', 'bright-lance'],
  ['D-cannon', 'd-cannon'],
  ['Shadow weaver', 'shadow-weaver'],
  ['Vibro cannon', 'vibro-cannon'],
  ['Shuriken pistol', undefined]
])('looks up the marking for %s', (weapon, id) => {
  expect(aeldariWeaponSymbol(weapon)?.id).toBe(id);
});

it('uses the functional glyph first and scopes the secondary marking to Aeldari', () => {
  const name = 'Prism cannon – dispersed pulse';
  const { container } = render(<>
    <WeaponIcon name={name} faction="aeldari" />
    <WeaponIcon name={name} faction="drukhari" />
    <WeaponIcon name="Prism cannon – focused lances" weaponName="Prism cannon" faction="aeldari" />
    <WeaponIcon name="Singing spear" faction="aeldari" kind="melee" />
    <WeaponIcon name="Unlisted weapon" faction="aeldari" keywords={['[Torrent]']} />
  </>);
  expect([...container.querySelectorAll('[data-weapon-glyph]')].map((node) => node.getAttribute('data-weapon-glyph')))
    .toEqual(['blast', 'aeldari:prism-cannon', 'kannon', 'lance', 'aeldari:prism-cannon', 'melee', 'aeldari:singing-spear', 'torrent']);
});
