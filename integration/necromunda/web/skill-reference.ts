import { muscle } from './goliath-rules';
import { legacySkillNotes, modernSkillNotes } from './skill-notes';
import { skillSets, skillUrl } from './skills-2026';
import { primarySkills } from './starter-skills';

interface SkillReference {
  name: string;
  family?: string;
  choices?: readonly string[];
  text?: string;
  profile?: string;
  timing?: string;
  source: string;
}

const normalize = (name: string) =>
  name.trim().replace(/^\[(.+)\]$/, '$1').trim().toLowerCase()
    .replace(/[’‘]/g, "'").replace(/[\s‐‑–-]+/g, ' ');

const legacy = new Map<string, SkillReference>();
const modern = new Map<string, SkillReference>();

for (const [family, choices] of Object.entries(primarySkills)) {
  const url = 'https://www.necroraw.com.ru/docs/n17-n23/gang-fighters-and-their-weaponry/skills/' +
    (family === 'Obfuscation' ? 'gang-specific-skills' : '') + '#';
  legacy.set(normalize(family), { name: family, choices, source: url + family.toLowerCase() });
  choices.forEach((name, i) => {
    const slug = name.toLowerCase().replaceAll(' ', '-');
    legacy.set(normalize(name), {
      name, family, text: legacySkillNotes[name], source: url + (i + 1) + '-' + slug
    });
  });
}

for (const [family, skills] of Object.entries(skillSets)) {
  const choices = Object.keys(skills);
  modern.set(normalize(family), { name: family, choices, source: skillUrl(family)! });
  for (const name of choices) {
    const rule = muscle.find((skill) => skill.name === name);
    modern.set(normalize(name), {
      name, family, text: modernSkillNotes[name], ...rule, source: skillUrl(name, family)!
    });
  }
}

for (const name of ['Rank 1', 'Rank 3', 'Ranks 1 and 2', 'Ranks 2 and 3', 'Ranks 3 and 4']) {
  modern.set(normalize(name), {
    name,
    family: 'Venators',
    text: 'Use the skill sets at these positions in the gang’s founding order. Rank four core sets when founding the gang. Leaders and Champions use the first two as Primary, Specialists the first. Secondary access is ranks 3 and 4 for Leaders, rank 3 for Champions and ranks 2 and 3 for Specialists.',
    choices: ['Agility', 'Brawn', 'Combat', 'Cunning', 'Savant', 'Shooting'],
    source: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#gang-special-rules'
  });
}

export function skillReference(name: string, edition?: '2023' | '2026', setName?: string) {
  const key = normalize(name);
  if (edition !== '2026') return legacy.get(key);
  const entry = modern.get(key);
  // Both cults have Assail. Keep a nested lookup on its own source page.
  if (entry && setName && entry.family !== setName && skillUrl(entry.name, setName))
    return { ...entry, family: setName, source: skillUrl(entry.name, setName)! };
  return entry;
}
