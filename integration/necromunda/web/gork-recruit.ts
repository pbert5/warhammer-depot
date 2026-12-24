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

import type { Fighter } from './gang-model';
import { orks, rebels } from './gork';

export function eligibleOwners(house: string, roster: Fighter[]) {
  return roster.filter(
    (f) =>
      f.status !== 'Dead' &&
      f.status !== 'Retired' &&
      (house === orks
        ? /Bossnob|\bNob\b/.test(f.role)
        : house === rebels && (/Head Honcho|Kommittee/.test(f.role) || f.type === 'Squigherder'))
  );
}

export function promotion(house: string, fighter: Fighter) {
  if (fighter.xp < 13 || ['Dead', 'Retired'].includes(fighter.status)) return;
  if (house === orks && fighter.type === 'Yoof') return 'Boy';
  if (house === rebels && fighter.type === 'Recruit') return 'Aktivist';
}

export function promote(fighter: Fighter, target: Preset, skill: string): Fighter {
  return {
    ...fighter,
    type: target.name,
    role: target.role,
    cost: fighter.cost + 15,
    skills: [...new Set([...fighter.skills, skill])]
  };
}
