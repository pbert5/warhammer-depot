import type { Preset } from './presets';
import { skillSets } from './skills-2026';

const specialSkills = [
  'Bulging Biceps',
  'Hip-shooting',
  'Berserker',
  'Medicate',
  'Gunfighter',
  'Clamber',
  'Munitioneer'
];
const boy = ['Big ’un', 'Dakkaboy', 'Madboy', 'Painboy', 'Shooty Boy', 'Sneaky Boy', 'Spanna'];
const aktivist = [
  'Lil Big ’Un',
  'Nimble Git',
  'Mad Git',
  'Grot Orderly',
  'Two-Gun Git',
  'Sneaky Git',
  'Ammo Grot'
];

export function startingChoices(p?: Preset) {
  if (!p) return [];
  const names = p.name === 'Boy' ? boy : p.name === 'Aktivist' ? aktivist : undefined;
  if (names) return specialSkills.map((value, i) => ({ value, label: names[i] + ' · ' + value }));
  if (!p.freeSkill) return [];
  return (p.primary ?? []).flatMap((set) =>
    Object.keys(skillSets[set])
      .filter((s) => !p.skills.includes(s))
      .map((value) => ({ value, label: set + ' · ' + value }))
  );
}
