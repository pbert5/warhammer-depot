import { expect, it } from 'vitest';
import catalogue from './catalogue.json';
import { guides } from './gang-guide-data';
import { goliathFighters } from './goliath-fighters';
import { ruleDescription } from './fighter-rule';

it('explains every named rule on its actual fighter and edition', () => {
  const profiles = [...guides.flatMap((guide) => guide.fighters), ...goliathFighters];
  expect(new Set(profiles.flatMap((fighter) => fighter.rules)).size).toBeGreaterThan(50);
  for (const fighter of profiles) {
    for (const rule of fighter.rules)
      expect(ruleDescription(rule, fighter.name, '2026'), fighter.name + ' · ' + rule).toBeTruthy();
  }
  for (const fighter of catalogue.fighters) {
    for (const rule of fighter.rules)
      expect(ruleDescription(rule, fighter.name, '2023'), fighter.name + ' · ' + rule).toBeTruthy();
  }
});

it('keeps pet distances, saves, and identically named rules specific to their bearer', () => {
  expect(ruleDescription('Leash Range', 'Sumpkroc', '2026')).toContain('3″');
  expect(ruleDescription('Leash Range', 'Psychoteric Wyrm', '2026')).toContain('12″');
  expect(ruleDescription('Leash Range', 'Phyrr Cat', '2026')).toContain('9″');
  expect(ruleDescription('Leash Range', 'Sheen Bird', '2026')).toContain('6″');
  expect(ruleDescription('Precognition', 'Caryatid Prime', '2026')).toContain('3+');
  expect(ruleDescription('Precognition', 'Chaos Familiar', '2026')).toContain('4+');
  expect(ruleDescription('Blessed by the Chaos Gods', 'Chaos Spawn', '2026')).toContain('Out Cold');
  expect(ruleDescription('Blessed by the Chaos Gods', 'Chaos Helot Cult Demagogue', '2026')).toContain('Ritual');
});

it('does not borrow rules from Goliath, an unrelated profile or another edition', () => {
  expect(ruleDescription('Leash Range', 'Unknown', '2026')).toBeUndefined();
  expect(ruleDescription('Counter-charge', 'Sheen Bird', '2026')).toBeUndefined();
  expect(ruleDescription('Leash Range', 'Sumpkroc', '2023')).toBeUndefined();
  expect(ruleDescription('Slotted', 'Arbelesta Raen Catallus', '2023')).toContain('Aramista');
  expect(ruleDescription('Slotted', 'Arbelesta Raen Catallus', '2026')).toBeUndefined();
  expect(ruleDescription('constructor', 'Unknown', '2026')).toBeUndefined();
});
