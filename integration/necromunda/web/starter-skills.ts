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
  Ferocity: ['Berserker', 'Fearsome', 'Impetuous', 'Nerves of Steel', 'True Grit', 'Unstoppable'],
  Leadership: ['Commanding Presence', 'Inspirational', 'Iron Will', 'Mentor', 'Overseer', 'Regroup'],
  Savant: ['Ballistics Expert', 'Connected', 'Fixer', 'Medicae', 'Munitioneer', 'Savvy Trader'],
  Shooting: ['Fast Shot', 'Gunfighter', 'Hip Shooting', 'Marksman', 'Precision Shot', 'Trick Shot'],
  Bravado: ['Big Brother', 'Bring It On!', 'Guilder Contacts', 'King Hit', 'Shotgun Savant', 'Steady Hands'],
  Finesse: ['Acrobatic', 'Combat Focus', 'Combat Virtuoso', 'Hit & Run', 'Lightning Reflexes', 'Somersault'],
  Muscle: ['Fists of Steel', 'Iron Man', 'Immovable Stance', 'Naargah!', 'Unleash the Beast', 'Walk It Off'],
  Obfuscation: ['Faceless', 'Psi-touched', 'Take Down', 'Rumour-Monger', 'Fake Out', 'Doppelganger'],
  Piety: ['Lord of Rats', "Scavenger's Eye", 'Blazing Faith', 'Unshakable Conviction', 'Devotional Frenzy', 'Restless Faith']
} as const;

export type PrimarySkillSet = keyof typeof primarySkills;
export type StarterFighter = { name: string; house: string };

const access: Record<string, PrimarySkillSet[]> = {
  // Exact fighter rows from the house books (not role-name substitutions).
  'House Cawdor|Word Keeper': ['Brawn', 'Combat', 'Leadership'],
  'House Delaque|Phantom': ['Cunning', 'Savant', 'Obfuscation'],
  'House Escher|Gang Queen': ['Agility', 'Combat', 'Leadership'],
  'House Escher|Matriarch': ['Agility', 'Combat'],
  'House Goliath|Forge Tyrant': ['Brawn', 'Ferocity', 'Leadership'],
  'House Goliath|Forge Boss': ['Brawn', 'Ferocity'],
  'House Goliath|Bully (Specialist)': ['Brawn', 'Ferocity'],
  'House Orlock|Road Captain': ['Ferocity', 'Leadership', 'Savant'],
  'House Orlock|Wrecker': ['Shooting'],
  'House Orlock|Arms Master': ['Ferocity', 'Bravado']
};

const sources: Record<string, string> = {
  'House Cawdor': 'https://pdfcoffee.com/necromunda-house-of-faith-pdf-free.html',
  'House Delaque': 'https://pdfcoffee.com/necromunda-house-of-shadow-5-pdf-free.html',
  'House Escher': 'https://pdfcoffee.com/07-necromunda-house-of-blades-pdf-free.html',
  'House Goliath': 'https://studylib.net/doc/28156700/house-of-chains',
  'House Orlock': 'https://pdfcoffee.com/08-necromunda-house-of-iron-pdf-free.html'
};

/** Return the primary skill sets supported by the N23 table, if known. */
export function classicPrimary(f: StarterFighter): PrimarySkillSet[] | undefined {
  const sets = access[`${f.house}|${f.name}`];
  return sets ? [...sets] : undefined;
}

/** Cite the N23 skill tables used for this reference entry. */
export function classicSource(f: StarterFighter): string {
  return sources[f.house] ?? 'https://www.waywardgarage.com/games/necromunda/Necrodamus%20%28N23%20Rules%29.pdf';
}
