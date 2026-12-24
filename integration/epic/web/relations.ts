import { profiles } from './profiles.json';

export type EpicProfile = (typeof profiles)[number];

const clean = (value: string) =>
  value
    // Keep list annotations. They often contain the canonical profile group,
    // for example `Dark Reapers (Aspect Warriors ...)`.
    .replace(/[()]/g, ' ')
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
  'jet bikes': ['jet bike', 'jetbike', 'eldar jetbike'],
  'vyper jet bikes': ['vyper jet bike', 'vyper jetbike'],
  'aspect warriors': ['aspect warrior'],
  'wraithguard': ['wraith guard'],
  'bikeboyz': ['bike boyz'],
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
  const matched = profiles.filter((profile) => {
    if (profile.faction !== faction) return false;
    return profileTerms(profile).some((term) => containsTerm(choice, term));
  });
  // A named unit is more precise than a generic unit which happens to occur
  // as a qualifier. Attack Bike should not also open Bike, and a Land Raider
  // choice should not open the Space Marines profile. Duplicate Support
  // Weapon rows remain available because there is no more specific match.
  const generic = new Set(['bike', 'imperial guard', 'orks', 'space marines', 'chaos space marines']);
  return matched.filter((profile) => {
    const name = clean(profile.name);
    if (!generic.has(name)) return true;
    return !matched.some((other) => other !== profile && !generic.has(clean(other.name)));
  });
}

