import type { Preset } from './presets';

/** Gorkamorkamunda 26 fighter cards. Costs are Teef, represented as credits in Depot. */
export type GorkPreset = Preset & { secondary?: string[]; guidance?: string };

const source = 'https://gorkamorka.co.uk/uploads/gorkamunda-26.pdf';
const orkPrimary = ['Brawn', 'Combat'];
const grotPrimary = ['Cunning', 'Shooting'];
// Purchase lists are described in guidance. `equipment` is reserved for items
// actually included on the fighter card, such as the Banna Wava's Banner.

function fighter(
  house: string,
  name: string,
  role: string,
  cost: number,
  stats: number[],
  save: number | undefined,
  xp: number,
  skills: string[],
  equipment: string[],
  primary: string[],
  rules: string[],
  guidance: string,
  secondary: string[] = house === 'Ork Mobs' ? ['Shooting'] : ['Agility', 'Savant']
): GorkPreset {
  const recruitSkill = role.includes('Leader') || role.includes('Champion');
  const purchase =
    name === 'Slave Grot'
      ? ' Purchase only from the Slave Grot Equipment List.'
      : house === 'Ork Mobs' && !role.includes('Beast')
        ? ' May purchase weapons and wargear from the Ork Equipment List.'
        : house === 'Gretchin Revolutionary Committee' &&
            !['Killa Kan', 'Snotling Swarm'].includes(name) &&
            !role.includes('Beast')
          ? ' May purchase weapons and wargear from the Rebel Grot Equipment List.'
          : '';
  return {
    house,
    name,
    role,
    cost,
    stats,
    save,
    xp,
    skills,
    equipment,
    primary,
    rules,
    guidance: guidance + purchase,
    secondary,
    freeSkill: recruitSkill,
    hired: false,
    url: `${source}#page=${pageFor(name, house)}`
  };
}

function pageFor(name: string, house: string): number {
  if (['Dakkaboss', 'Ardboss', 'Rukkboss'].includes(name)) return 7;
  if (['Shooty Nob', 'Hitty Nob', 'Weirdboy', 'Bigmek'].includes(name)) return 8;
  if (['Boy', 'Yoof', 'Runtherd'].includes(name)) return 9;
  if (house === 'Ork Mobs' && ['Slave Grot', 'Pet Squig', 'Loyal Attack Squig'].includes(name))
    return 10;
  if (['Scrapper', 'Runtwhisperer', 'Unsquishable'].includes(name)) return 19;
  if (['Stabby Git', 'Sneaky Git', 'Banna Wava'].includes(name)) return 20;
  if (name === 'Noizy Git') return 21;
  if (['Aktivist', 'Squigherder', 'Recruit'].includes(name)) return 22;
  if (['Killa Kan', 'Snotling Swarm'].includes(name)) return 23;
  return 24;
}

// Profile order follows the Depot/N26 order: M, WS, BS, S, T, W, I, A, Ld, Cl, Wil, Int.
export const gorkFighters: GorkPreset[] = [
  fighter(
    'Ork Mobs',
    'Dakkaboss',
    'Leader · Bossnob',
    140,
    [5, 3, 3, 4, 4, 3, 3, 2, 8, 9, 7, 8],
    5,
    61,
    ['Inspiring'],
    [],
    orkPrimary,
    ['Bossnob', 'Ork'],
    'Choose Gorker or Morker allegiance and one warpaint colour when creating the mob.'
  ),
  fighter(
    'Ork Mobs',
    'Ardboss',
    'Leader · Bossnob',
    140,
    [5, 3, 4, 4, 5, 3, 3, 2, 8, 8, 7, 8],
    5,
    61,
    ['Inspiring'],
    [],
    orkPrimary,
    ['Bossnob', 'Ork'],
    'Choose Gorker or Morker allegiance and one warpaint colour when creating the mob.'
  ),
  fighter(
    'Ork Mobs',
    'Rukkboss',
    'Leader · Bossnob',
    140,
    [5, 3, 4, 4, 4, 3, 3, 3, 8, 8, 7, 8],
    5,
    61,
    ['Inspiring'],
    [],
    orkPrimary,
    ['Bossnob', 'Ork'],
    'Choose Gorker or Morker allegiance and one warpaint colour when creating the mob.'
  ),
  fighter(
    'Ork Mobs',
    'Shooty Nob',
    'Champion · Nob',
    100,
    [5, 4, 3, 4, 4, 2, 3, 2, 8, 8, 6, 7],
    5,
    37,
    ['Inspiring'],
    [],
    orkPrimary,
    ['Nob', 'Ork'],
    'Up to two Nobz, Weirdboyz and Bigmeks total.'
  ),
  fighter(
    'Ork Mobs',
    'Hitty Nob',
    'Champion · Nob',
    100,
    [5, 3, 4, 4, 4, 2, 3, 2, 8, 8, 6, 7],
    5,
    37,
    ['Inspiring'],
    [],
    orkPrimary,
    ['Nob', 'Ork'],
    'Up to two Nobz, Weirdboyz and Bigmeks total.'
  ),
  fighter(
    'Ork Mobs',
    'Weirdboy',
    'Champion · Wyrd · Nob',
    90,
    [5, 4, 4, 4, 4, 2, 3, 1, 8, 8, 8, 7],
    5,
    37,
    ['Inspiring'],
    [],
    orkPrimary,
    ['Nob', 'Weirdboy', 'Da Jump', 'Warpath', 'Da Krunch'],
    'Knows Da Jump (Double, teleport the Weirdboy and all Fighters within 3" to a legal point at least 6" from enemies, then Suppress transported models), Warpath (Double, nearby friendlies gain +1 Attack when charging until round end, failure limits their attacks), and Da Krunch (Double, visible enemy within 12" suffers S4 Damage 1 Lethality 1 with no save; on failure the Weirdboy suffers it). Up to two Nob-equivalents total.'
  ),
  fighter(
    'Ork Mobs',
    'Bigmek',
    'Champion · Nob',
    80,
    [5, 4, 4, 4, 4, 2, 3, 2, 8, 8, 6, 9],
    5,
    37,
    ['Inspiring'],
    [],
    orkPrimary,
    ['Nob', 'Bigmek'],
    'May buy a Kustom Forcefield. Up to two Nob-equivalents total.'
  ),
  fighter(
    'Ork Mobs',
    'Boy',
    'Ganger · Specialist',
    45,
    [5, 4, 4, 4, 4, 1, 3, 1, 6, 7, 5, 6],
    6,
    13,
    [],
    [],
    orkPrimary,
    ['Ork', 'Boy', 'Specialist'],
    'Select one free Boy specialisation at recruitment: Big ’un (Bulging Biceps), Dakkaboy (Hip-shooting), Madboy (Berserker), Painboy (Medicate), Shooty Boy (Gunfighter), Sneaky Boy (Clamber) or Spanna (Munitioneer).'
  ),
  fighter(
    'Ork Mobs',
    'Yoof',
    'Prospect',
    30,
    [6, 5, 5, 4, 4, 1, 4, 1, 5, 6, 5, 6],
    6,
    1,
    [],
    [],
    orkPrimary,
    ['Ork', 'Yoof'],
    'At 13 Skars, promote to Boy and choose a Boy specialisation.'
  ),
  fighter(
    'Ork Mobs',
    'Runtherd',
    'Ganger',
    50,
    [5, 4, 4, 4, 4, 1, 3, 1, 8, 7, 5, 6],
    6,
    13,
    [],
    [],
    orkPrimary,
    ['Ork', 'Boy', 'Runtherd', 'Grot Orders', 'Keep Da Grots in Line'],
    'Group Activate Ready Slave Grots for free. Grots within 3″ may use this Runtherd’s Cool while the handler is on the battlefield and not Seriously Injured.'
  ),
  fighter(
    'Ork Mobs',
    'Slave Grot',
    'Prospect',
    20,
    [5, 5, 4, 2, 3, 1, 4, 1, 4, 4, 4, 7],
    undefined,
    1,
    [],
    [],
    ['Cunning'],
    ['Slave Grot', 'Small Target', 'Grot Orders', 'Know Yer Place'],
    'Only Runtherds can include Slave Grots in Group Activations. A Slave Grot attempting to activate Orks goes Out of Action. In cover, use the long-range cover bonus. Slave Grots never promote.'
  ),
  fighter(
    'Ork Mobs',
    'Pet Squig',
    'Beast · Pet',
    45,
    [5, 4, 5, 3, 3, 1, 4, 1, 6, 6, 4, 4],
    undefined,
    4,
    [],
    ['Bite (included)'],
    ['Brawn'],
    ['Squig', 'Pet Squig', 'Leash 3"'],
    'Only a Bossnob or Nob may own this pet. It cannot buy equipment.',
    ['Agility']
  ),
  fighter(
    'Ork Mobs',
    'Loyal Attack Squig',
    'Beast · Pet',
    65,
    [5, 3, 6, 3, 3, 1, 4, 2, 6, 7, 4, 4],
    5,
    13,
    [],
    ['Ferocious Jaws (included)'],
    ['Brawn'],
    ['Squig', 'Loyal Attack Squig', 'Leash 3"', 'Counter-Charge'],
    'Only a Bossnob or Nob may own this pet. It cannot buy equipment.',
    ['Agility']
  ),

  fighter(
    'Gretchin Revolutionary Committee',
    'Scrapper',
    'Leader · Head Honcho',
    100,
    [5, 3, 3, 3, 3, 3, 4, 3, 8, 7, 7, 8],
    5,
    61,
    ['Two-Weapon Fighter', 'Inspiring'],
    [],
    grotPrimary,
    ['Rebel Grot', 'Head Honcho', 'Scrapper'],
    'Choose Kollectivists or Self-Preservationists at mob creation.'
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Runtwhisperer',
    'Leader · Head Honcho',
    100,
    [6, 3, 3, 3, 3, 3, 4, 2, 9, 7, 7, 9],
    5,
    61,
    ['Mentor', 'Inspiring'],
    [],
    grotPrimary,
    ['Rebel Grot', 'Head Honcho', 'Runtwhisperer'],
    'Choose Kollectivists or Self-Preservationists at mob creation.'
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Unsquishable',
    'Leader · Head Honcho',
    100,
    [5, 3, 3, 3, 4, 3, 4, 2, 8, 7, 7, 8],
    5,
    61,
    ['Unstoppable', 'Inspiring'],
    [],
    grotPrimary,
    ['Rebel Grot', 'Head Honcho', 'Unsquishable'],
    'Choose Kollectivists or Self-Preservationists at mob creation.'
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Stabby Git',
    'Champion · Kommittee',
    80,
    [5, 3, 4, 3, 3, 2, 4, 2, 7, 7, 6, 7],
    5,
    37,
    ['Rain of Blows', 'Inspiring'],
    [],
    grotPrimary,
    ['Rebel Grot', 'Kommittee', 'Stabby Git'],
    'One of up to two ordinary Da Kommittee members.'
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Sneaky Git',
    'Champion · Kommittee',
    80,
    [5, 4, 3, 3, 3, 2, 4, 2, 7, 7, 6, 7],
    5,
    37,
    ['Infiltrate', 'Inspiring'],
    [],
    grotPrimary,
    ['Rebel Grot', 'Kommittee', 'Sneaky Git'],
    'One of up to two ordinary Da Kommittee members.'
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Banna Wava',
    'Champion · Kommittee',
    80,
    [5, 4, 4, 3, 3, 2, 4, 2, 8, 7, 6, 7],
    5,
    13,
    ['Inspiring'],
    ['Banner (included)'],
    grotPrimary,
    ['Rebel Grot', 'Kommittee', 'Banna Wava', 'Rally Round Da Banna!'],
    'One additional Banna Wava position. Engaged Aktivists and Recruits within 3″ gain +1 Attack. Multiple banners do not stack.'
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Noizy Git',
    'Champion · Kommittee',
    75,
    [5, 4, 5, 3, 3, 2, 4, 1, 6, 6, 8, 7],
    6,
    37,
    ['Inspiring'],
    [],
    grotPrimary,
    ['Rebel Grot', 'Kommittee', 'Noizy Git', 'Revolushon!', 'Leg It, Ya Gitz!', 'Up to 11'],
    'Kommands reach 9″. Revolushon! (Double) borrows a Ready enemy Grot for an activation without spending its marker. Leg It, Ya Gitz! (Single) moves a friendly Grot up to its Initiative once a round. Up to 11 (Single) can Suppress a visible enemy. See p. 21 for targeting exceptions. Each activation allows one normal Willpower check and a second at –1 Willpower.'
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Aktivist',
    'Ganger · Specialist',
    35,
    [5, 4, 4, 3, 3, 1, 4, 1, 6, 6, 6, 7],
    6,
    13,
    [],
    [],
    grotPrimary,
    ['Rebel Grot', 'Aktivist', 'Specialist'],
    'Select one free Aktivist specialisation at recruitment: Lil Big ’Un (Bulging Biceps), Nimble Git (Hip-shooting), Mad Git (Berserker), Grot Orderly (Medicate), Two-Gun Git (Gunfighter), Sneaky Git (Clamber) or Ammo Grot (Munitioneer).'
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Squigherder',
    'Ganger',
    45,
    [5, 4, 4, 3, 3, 1, 4, 1, 6, 6, 6, 7],
    6,
    13,
    [],
    [],
    grotPrimary,
    ['Rebel Grot', 'Squigherder', 'Squig Handler'],
    'May own a Pet Squig or Loyal Attack Squig.'
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Recruit',
    'Prospect',
    20,
    [6, 5, 5, 2, 3, 1, 4, 1, 5, 5, 5, 6],
    6,
    1,
    [],
    [],
    grotPrimary,
    ['Rebel Grot', 'Recruit'],
    'At 13 Skars, promote to Aktivist and choose an Aktivist specialisation.'
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Killa Kan',
    'Brute',
    230,
    [5, 4, 4, 4, 5, 3, 2, 2, 6, 7, 6, 7],
    4,
    25,
    ['Juggernaut'],
    ['Big Shoota (included)', 'Powerklaw or Killsaw (included)'],
    ['Shooting', 'Cunning'],
    ['Killa Kan', 'Built-in weapons', 'No Scarper!'],
    'Replace Big Shoota with Burna for +20 Teef or Rokkit Launcha for +25 Teef. It receives no mob philosophy benefits.',
    ['Brawn']
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Snotling Swarm',
    'Ganger',
    55,
    [5, 6, 6, 2, 2, 4, 4, 4, 4, 4, 4, 4],
    undefined,
    4,
    [],
    ['Primitive Melee Weapons (included)', 'Primitive Ranged Weapons (included)'],
    ['Agility'],
    ['Rebel Grot', 'Snotling Swarm', 'Swarm', 'No Scarper!'],
    'One model. Never promotes and receives no mob philosophy or Banna Wava aura benefits.',
    ['Cunning']
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Pet Squig',
    'Beast · Pet',
    45,
    [5, 4, 5, 3, 3, 1, 4, 1, 6, 6, 4, 4],
    undefined,
    4,
    [],
    ['Bite (included)'],
    ['Brawn'],
    ['Squig', 'Pet Squig', 'Leash 3"'],
    'Head Honchos, Da Kommittee and Squigherders may own this pet. It cannot buy equipment.',
    ['Agility']
  ),
  fighter(
    'Gretchin Revolutionary Committee',
    'Loyal Attack Squig',
    'Beast · Pet',
    65,
    [5, 3, 6, 3, 3, 1, 4, 2, 6, 7, 4, 4],
    5,
    13,
    [],
    ['Ferocious Jaws (included)'],
    ['Brawn'],
    ['Squig', 'Loyal Attack Squig', 'Leash 3"', 'Counter-Charge'],
    'Head Honchos, Da Kommittee and Squigherders may own this pet. It cannot buy equipment.',
    ['Agility']
  )
];
