import { expect, it } from 'vitest';
import catalogue from './catalogue.json';
import {
  editionName,
  rangeIcon,
  rangeKey,
  traitInfo,
  traitList,
  traitParts,
  weaponStats
} from './weapon-context';
import { equipmentFor, profilesFor, type WeaponProfile } from './equipment-profile';
import { toolProfiles } from './goliath-rules';
import { legacyTraitsSource } from './traits-2023';
import { modernTraitsSource } from './traits-2026';

const asProfile = (profile: (typeof toolProfiles)[number]): WeaponProfile => ({
  ...profile,
  name: profile.name,
  traits: profile.text,
  accuracyShort: '',
  accuracyLong: '',
  damage: '',
  ammo: '',
  priceText: '',
  availability: ''
});

it('parses printed parameters and edition footnotes without changing the label', () => {
  expect(traitParts('Rapid Fire (1)')).toEqual({ key: 'rapid fire', value: '1' });
  expect(traitParts('Blast (3")***')).toEqual({ key: 'blast', value: '3"' });
  expect(traitParts('Vortex [sic]¹')).toEqual({ key: 'vortex', value: undefined });
  expect(traitParts('Melee')).toEqual({ key: 'melee', value: undefined });
  expect(traitInfo('Light', '2026', ['Light', 'Template']).details).toContain(
    'without placing the template'
  );
  expect(traitInfo('Light', '2026', ['Light']).details).not.toContain('template');

  const legacy = traitInfo('Rapid Fire (2)', '2023');
  expect(legacy.title).toBe('Rapid Fire (2)');
  expect(legacy.source).toBe(legacyTraitsSource);
  expect(legacy.details).toContain('2 Firepower dice');

  const modern = traitInfo('Rapid Fire (2)', '2026');
  expect(modern.source).toBe(modernTraitsSource);
  expect(modern.details).toContain('2 Firepower dice');
  expect(traitInfo('Light', '2026', ['Light', 'Rapid Fire (1)']).details).toMatch(/close combat/i);
});

it('resolves contextual text for every catalogue profile and Goliath tool profile', () => {
  const missing: string[] = [];
  for (const entry of catalogue.equipment) {
    for (const profile of profilesFor(entry)) {
      for (const trait of traitList(profile)) {
        const info = traitInfo(trait, entry.edition, traitList(profile));
        if (/No local rule is available|\{\w+\}/.test(info.details))
          missing.push(`${entry.edition} ${entry.name} · ${trait}`);
      }
    }
  }
  for (const profile of toolProfiles) {
    const converted = asProfile(profile);
    for (const trait of traitList(converted)) {
      const info = traitInfo(trait, '2026', traitList(converted));
      if (/No local rule is available|\{\w+\}/.test(info.details))
        missing.push(`N26 tool ${profile.name} · ${trait}`);
    }
  }
  expect(missing).toEqual([]);
});

it('keeps range icons, range explanations, and printed stat values data driven', () => {
  const bolt = profilesFor(equipmentFor('Bolt pistol', '2026', 'House Goliath')!)[0];
  expect(rangeIcon(bolt)).toMatchObject({
    range: '12"',
    melee: false,
    template: false,
    rapidFire: '1'
  });
  expect(rangeKey(bolt, true)).toContain('Each full bar represents 12');
  expect(rangeKey(bolt, true)).toContain('Rapid Fire dice (1)');
  expect(weaponStats(bolt).map(([label, value]) => [label, value])).toEqual([
    ['Short', '6"'],
    ['Long', '12"'],
    ['S', '4'],
    ['AP', '-1'],
    ['Lethality', '2']
  ]);

  const melee = asProfile(toolProfiles.find((tool) => tool.name === 'Forge axe')!);
  expect(rangeIcon(melee)).toMatchObject({ range: 'E', melee: true, template: false });
  expect(rangeKey(melee, true)).toContain('close combat');

  const template = catalogue.equipment
    .flatMap((entry) => profilesFor(entry))
    .find(
      (profile) =>
        profile.short === 'T' ||
        profile.long === 'T' ||
        traitList(profile).some((trait) => traitParts(trait).key === 'template')
    );
  expect(template).toBeDefined();
  expect(rangeIcon(template!)).toMatchObject({ template: true, melee: false });
  expect(rangeKey(template!, true)).toContain('template attack');
});

it('keeps edition names explicit for both catalogue editions', () => {
  expect(traitInfo('Shield', '2023').details).toBe(traitInfo('Assault Shield', '2023').details);
  expect(traitInfo('Shield', '2026').details).toContain('shooting attacks');
  expect(traitInfo('Shield', '2023').details).toContain('front arc');
  expect(traitInfo('Unlisted', '2023').details).toContain('No local rule');
  expect(traitInfo('Unlisted', '2026').details).toContain('No local rule');
  expect(traitInfo('Scarce (4+)', '2026').details).not.toEqual(traitInfo('Scarce', '2023').details);
  expect(editionName('2023')).toBe('2023');
  expect(editionName('2026')).toBe('N26');
  expect(catalogue.equipment.some((entry) => entry.edition === '2023')).toBe(true);
  expect(catalogue.equipment.some((entry) => entry.edition === '2026')).toBe(true);
});
