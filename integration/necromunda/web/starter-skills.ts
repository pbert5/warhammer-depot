/**
 * N23 (2023) starter skill access.
 *
 * The starter catalogue stores the free-skill flag, but not the skill-set
 * access table. Keep this table independent of the generated catalogue so the
 * reference can explain a fighter without changing the roster data contract.
 */
export const primarySkills = {
  Agility: ['Catfall', 'Clamber', 'Dodge', 'Mighty Leap', 'Spring Up', 'Sprint'],
  Brawn: ['Bull Charge', 'Bulging Biceps', 'Crushing Blow', 'Headbutt', 'Hurl', 'Iron Jaw'],
  Combat: ['Combat Master', 'Counter-attack', 'Disarm', 'Parry', 'Rain of Blows', 'Step Aside'],
  Cunning: ['Backstab', 'Escape Artist', 'Evade', 'Infiltrate', 'Lie Low', 'Overwatch'],
  Driving: ['Jink', 'Expert Driver', 'Heavy Foot', 'Slalom', 'T-bone', 'Running Repairs'],
  Ferocity: ['Berserker', 'Fearsome', 'Impetuous', 'Nerves of Steel', 'True Grit', 'Unstoppable'],
  Leadership: [
    'Commanding Presence',
    'Inspirational',
    'Iron Will',
    'Mentor',
    'Overseer',
    'Regroup'
  ],
  Savant: ['Ballistics Expert', 'Connected', 'Fixer', 'Medicae', 'Munitioneer', 'Savvy Trader'],
  Shooting: ['Fast Shot', 'Gunfighter', 'Hip Shooting', 'Marksman', 'Precision Shot', 'Trick Shot'],
  Obfuscation: ['Faceless', 'Psi-touched', 'Take Down', 'Rumour-Monger', 'Fake Out', 'Doppelganger']
} as const;

export type PrimarySkillSet = keyof typeof primarySkills;
export type StarterFighter = { name: string; house: string };

const access: Record<string, PrimarySkillSet[]> = {
  // N23 house books, Skill Access tables. Keep profiles with a conflicting
  // role out of this lookup (notably the starter Orlock Road Captain).
  'House Cawdor|Bonepicker': ['Ferocity'],
  'House Delaque|Master of Shadows': ['Agility', 'Cunning', 'Leadership'],
  'House Delaque|Ghost (Specialist)': ['Cunning', 'Savant'],
  'House Escher|Sister (Specialist)': ['Agility', 'Combat'],
  'House Escher|Little Sister': ['Agility'],
  'House Cawdor|Word Keeper': ['Brawn', 'Combat', 'Leadership'],
  'House Delaque|Phantom': ['Cunning', 'Savant', 'Obfuscation'],
  'House Escher|Gang Queen': ['Agility', 'Combat', 'Leadership'],
  'House Escher|Matriarch': ['Agility', 'Combat'],
  'House Goliath|Forge Tyrant': ['Brawn', 'Ferocity', 'Leadership'],
  'House Goliath|Forge Boss': ['Brawn', 'Ferocity'],
  'House Goliath|Bully (Specialist)': ['Brawn', 'Ferocity'],
  'House Orlock|Wrecker': ['Shooting']
};

const sources: Record<string, string> = {
  'House Cawdor': 'House of Faith',
  'House Delaque': 'House of Shadow',
  'House Escher': 'House of Blades',
  'House Goliath': 'House of Chains',
  'House Orlock': 'House of Iron'
};

/** Return the primary skill sets supported by the N23 table, if known. */
export function classicPrimary(f: StarterFighter): PrimarySkillSet[] | undefined {
  const sets = access[`${f.house}|${f.name}`];
  return sets ? [...sets] : undefined;
}

/** Cite the N23 skill tables used for this reference entry. */
export function classicSource(f: StarterFighter): string {
  return sources[f.house];
}
