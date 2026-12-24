import { profiles } from './profiles.json';

export type EpicProfile = (typeof profiles)[number];

const clean = (value: string) =>
  value
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b\d+\s*x?\b/gi, ' ')
    .replace(/\b(?:unit|squad|detachment|company|mob|brood|section)s?\b/gi, ' ')
    .replace(/[^a-z0-9]+/gi, ' ')
    .trim()
    .toLowerCase();

const singular = (value: string) => value.replace(/ies$/, 'y').replace(/s$/, '');

const aliases: Record<string, string[]> = {
  'space marines': ['space marine'],
  'imperial guard': ['imperial guard unit', 'ig'],
  'chaos space marines': ['chaos space marine', 'csm'],
  'chaos space marine bikers': ['chaos space marine biker'],
  'termagants': ['termagant'],
  'hormagaunts': ['hormagaunt'],
  'genestealers': ['genestealer'],
  'gargoyles': ['gargoyle'],
  'jet bikes': ['jet bike', 'eldar jetbike'],
  'vyper jet bikes': ['vyper jet bike'],
  'aspect warriors': ['aspect warrior'],
  'wraithguard': ['wraith guard'],
  'bikeboyz': ['bike boyz'],
  'orks': ['ork'],
  'gretchin': ['gretchin unit'],
  'big gunz': ['big gun'],
  'chaos artillery': ['artillery'],
  'support weapons': ['support weapon'],
  'support weapon': ['support weapons']
};

const profileTerms = (profile: EpicProfile) => {
  const name = clean(profile.name);
  const extra = aliases[name] ?? [];
  return [...new Set([name, singular(name), ...extra.map(clean)])].filter(Boolean);
};

const containsTerm = (text: string, term: string) =>
  text === term || text.includes(` ${term} `) || text.startsWith(`${term} `) || text.endsWith(` ${term}`);

/**
 * Finds the Compendium profile(s) represented by an Armyforge choice.
 * A choice can describe several profiles, such as a transport upgrade or a
 * named variant. We only link when the profile's full name is present after
 * removing quantities and list annotations, so generic words never create
 * misleading links.
 */
export function profilesForChoice(faction: string, choiceName: string): EpicProfile[] {
  const choice = clean(choiceName);
  if (!choice || /^mount in\b/.test(choice)) return [];
  return profiles.filter((profile) => {
    if (profile.faction !== faction) return false;
    return profileTerms(profile).some((term) => containsTerm(choice, term));
  });
}

