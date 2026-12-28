import { expect, it } from 'vitest';
import guideWeapons from './guide-weapons.json';
import catalogue from './catalogue.json';
import {
  compactRange,
  compactStats,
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

it('resolves contextual text for catalogue, gang guide and Goliath tool profiles', () => {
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
  for (const [gang, weapons] of Object.entries(guideWeapons)) {
    for (const [name, , , , , , labels] of weapons) {
      const traits = labels.split(',').map(t => t.trim()).filter(t => t && t !== '-');
      for (const trait of traits) {
        const info = traitInfo(trait, '2026', traits);
        if (/No local rule is available|\{\w+\}/.test(info.details))
          missing.push(gang + ' · ' + name + ' · ' + trait);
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

it('adds the bearer hit target only when a fighter is available', () => {
  const bolt = profilesFor(equipmentFor('Bolt pistol', '2026', 'House Goliath')!)[0];
  const melee = asProfile(toolProfiles.find((tool) => tool.name === 'Forge axe')!);
  const fighter = { stats: [5, 3, 4, 4, 4, 1, 3, 1, null, null, null, null] };
  expect(weaponStats(bolt).some(([label]) => label === 'BS')).toBe(false);
  expect(weaponStats(bolt, fighter).find(([label]) => label === 'BS')).toEqual([
    'BS',
    '4+',
    'Ballistic Skill',
    expect.stringContaining('ranged weapon')
  ]);
  expect(weaponStats(melee, fighter).find(([label]) => label === 'WS')).toEqual([
    'WS',
    '3+',
    'Weapon Skill',
    expect.stringContaining('close combat')
  ]);
});

it('shows the N26 ammunition rule for each Escher autogun profile', () => {
  const autogun = equipmentFor('Autogun', '2026', 'House Escher')!;
  expect(autogun.name).toBe('Autogun [Escher · N26]');
  const ammo = (profile: WeaponProfile) =>
    compactStats(weaponStats(profile, undefined, '2026'), true).find(([label]) => label === 'Ammo');
  const [standard, warpRound] = profilesFor(autogun);
  expect(ammo(standard)?.slice(1)).toEqual([
    'Firepower',
    'Ammo',
    expect.stringContaining('Out of Ammo')
  ]);
  expect(ammo(warpRound)?.[1]).toBe('Single Shot');
  const bolt = profilesFor(equipmentFor('Bolt pistol', '2026', 'House Escher')!)[0];
  expect(ammo(bolt)?.[1]).toBe('3+');
  const axe = asProfile(toolProfiles.find((tool) => tool.name === 'Forge axe')!);
  expect(ammo(axe)).toBeUndefined();
});

it('uses bars alone only for exact half-range pairs and keeps all printed fields in the key', () => {
  const bolt = profilesFor(equipmentFor('Bolt pistol', '2026', 'House Goliath')!)[0];
  const auto = profilesFor(equipmentFor('Autogun', '2023')!)[0];
  expect(compactRange(bolt)).toBe('');
  expect(compactRange(auto)).toBe('8" / 24"');
  expect(compactRange({ ...bolt, short: '4"', long: '8"' })).toBe('4" / 8"');
  expect(compactRange({ ...bolt, short: 'Sx2', long: 'Sx4' })).toBe('Sx2 / Sx4');
  expect(compactRange({ ...bolt, short: '-', long: '6"' })).toBe('– / 6"');
  expect(compactRange({ ...bolt, short: 'E', long: '2"' })).toBe('2"');
  const full = weaponStats(auto);
  expect(compactStats(full, true).map(([label]) => label)).toEqual(['Acc S', 'S', 'Ammo']);
  expect(compactStats(full, false).slice(0, 2)).toEqual(full.slice(0, 2));
  expect(full.map(([label]) => label)).toEqual([
    'Short',
    'Long',
    'Acc S',
    'Acc L',
    'S',
    'AP',
    'D',
    'Ammo'
  ]);
});

it('keeps template attacks free of a ballistic target and explains strength formulas', () => {
  const fighter = { stats: [5, 3, 4, 4, 4, 1, 3, 1, null, null, null, null] };
  const melee = {
    ...asProfile(toolProfiles.find((tool) => tool.name === 'Forge axe')!),
    strength: 'S−1'
  };
  const fixed = { ...melee, strength: '5' };
  const multiplied = { ...melee, strength: 'Sx2' };
  const template = { ...melee, short: 'T', long: 'T', traits: 'Template' };
  expect(weaponStats(template, fighter).some(([label]) => label === 'BS')).toBe(false);
  expect(compactRange(template)).toBe('');
  for (const strength of ['S+1', '+1']) {
    const weapon = { ...melee, strength };
    expect(weaponStats(weapon, fighter).find(([label]) => label === 'S')?.[1]).toBe('5');
    expect(weaponStats(weapon, { stats: [] }).find(([label]) => label === 'S')?.[1]).toBe(strength);
  }
  expect(weaponStats(melee, fighter).find(([label]) => label === 'S')?.[3]).toContain('4 −1 = 3');
  expect(weaponStats(fixed, fighter).find(([label]) => label === 'S')?.[3]).toContain(
    'Printed Strength is 5'
  );
  expect(weaponStats(multiplied, fighter).find(([label]) => label === 'S')?.[3]).toContain(
    '4 x2 = 8'
  );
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
