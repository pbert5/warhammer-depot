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
  'space marines': ['space marine', 'sm', 'deathwing terminator'],
  'leman russ battle tank': ['leman russ'],
  'predator battle tank': ['predator'],
  'vindicator assault tank': ['vindicator'],
  'chimera armoured carrier': ['chimera'],
  'sentinel recon walker': ['sentinel'],
  'thunderhawk gunship': ['thunderhawk'],
  'marauder fighter bomber': ['marauder'],
  'thunderbolt fighter': ['thunderbolt'],
  bike: ['space marine biker'],
  'khorne engine': ['khorne daemon engine'],
  'slaanesh engine': ['slaanesh daemon engine'],
  'nurgle engine': ['nurgle daemon engine'],
  'falcon grav tank': ['falcon'],
  'imperial guard': ['imperial guard unit', 'ig'],
  'chaos space marines': ['chaos space marine', 'csm'],
  'chaos space marine bikers': ['chaos space marine biker'],
  termagants: ['termagant'],
  hormagaunts: ['hormagaunt'],
  genestealers: ['genestealer'],
  gargoyles: ['gargoyle'],
  'jet bikes': ['jet bike', 'jetbike', 'eldar jetbike'],
  'vyper jet bikes': ['vyper jet bike', 'vyper jetbike', 'vyper'],
  'aspect warriors': ['aspect warrior'],
  wraithguard: ['wraith guard'],
  bikeboyz: ['bike boyz'],
  gretchin: ['gretchin unit'],
  'big gunz': ['big gun'],
  'chaos artillery': ['artillery'],
  'support weapons': ['support weapon'],
  'support weapon': ['support weapons'],
  // Squat infantry variants are recorded against the sourced Warriors base
  // profile in variants.json.
  warriors: [
    'veterans',
    'thunderers',
    'thunderer veterans',
    'berserkers',
    'berserker veterans',
    'hearthguard',
    'warlord'
  ]
};

const profileTerms = (profile: EpicProfile) => {
  const name = clean(profile.name);
  const extra = aliases[name] ?? [];
  return [...new Set([name, singular(name), ...extra.map(clean)])].filter(Boolean);
};

// These lists use the Space Marine bikes/support weapons and Guard Sentinels.
// Chapter-specific modifiers still belong to the individual choice.
const candidates = profiles
  .filter(
    (p) =>
      p.faction !== 'Imperium' ||
      (!p.group.startsWith('Adeptus Arbites') && p.name !== 'Support Weapon')
  )
  .map((profile) => ({ profile, names: profileTerms(profile) }));

const generic = new Set([
  'Imperial Guard',
  'Orks',
  'Space Marines',
  'Chaos Space Marines',
  'Daemon',
  'Guardians'
]);

/** Link base profiles, including the names used in list annotations. */
export function profilesForChoice(
  faction: string,
  choiceName: string,
  detachmentId?: string
): EpicProfile[] {
  const choice = clean(choiceName);
  if (!choice) return [];
  const matched = candidates
    .filter(({ profile, names }) => {
      if (profile.faction !== faction) return false;
      if (profile.name === 'Bike' && /attack bike/.test(choice)) return false;
      if (profile.name === 'Jet Bikes' && /vyper/.test(choice)) return false;
      // "Scout" is a valid Eldar infantry profile, but must not absorb the
      // distinct Revenant Scout Titan catalogue entry.
      if (profile.name === 'Scouts' && /titan/.test(choice)) return false;
      if (profile.group === 'Chaos Daemonic Legion') return false;
      if (
        profile.name === 'Genestealers' &&
        detachmentId &&
        (profile.group === 'Genestealer Cult') !== (detachmentId === 'E40K_Tyranid_Cult')
      )
        return false;
      return names.some((term) => (' ' + choice + ' ').includes(' ' + term + ' '));
    })
    .map(({ profile }) => profile);
  const specific = matched.filter((p) => !generic.has(p.name));
  return specific.length ? specific : matched;
}
