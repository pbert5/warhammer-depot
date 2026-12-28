// The main gang and both variant lists share profiles, but have different
// recruitment limits and equipment lists. Keep them out of the 2023 seed.
export type Variant = 'Furnace Brutes' | 'Unborn';
export const goliathSource = 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-goliath/';
export const variantPages = { 'Furnace Brutes': 'furnace-brutes', Unborn: 'unborn-gangs' };
export interface GoliathFighter {
  house: 'House Goliath';
  name: string;
  role: string;
  cost: number;
  stats: number[];
  save: number;
  xp: number;
  equipment: string[];
  skills: string[];
  rules: string[];
  primary: string[];
  hired: false;
  freeSkill: boolean;
  guidance: string;
  url: string;
  page: number;
  variant?: Variant;
}

// Numbers in print order, with Sv between A and Ld. Stored fighter profiles
// carry the twelve characteristics in stats and an independent armour save.
type Line = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number
];
function fighter(
  name: string,
  role: string,
  cost: number,
  xp: number,
  line: Line,
  primary: string[],
  page: number,
  guidance: string,
  options: Partial<Pick<GoliathFighter, 'skills' | 'rules' | 'equipment' | 'variant'>> = {}
): GoliathFighter {
  const list = options.variant ? variantPages[options.variant] : '';
  const anchor = (name + ' ' + role).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return {
    house: 'House Goliath',
    name,
    role,
    cost,
    xp,
    stats: [...line.slice(0, 8), ...line.slice(9)],
    save: line[8],
    primary: [...primary, 'Muscle'],
    page,
    guidance,
    hired: false,
    freeSkill: role === 'Leader' || role.startsWith('Champion'),
    url: goliathSource + list + '#' + anchor,
    equipment: [],
    skills: [],
    rules: [],
    ...options
  };
}

export const goliathFighters = [
  fighter(
    'Goliath Forge Tyrant',
    'Leader',
    140,
    61,
    [4, 3, 3, 3, 4, 3, 4, 3, 5, 8, 8, 7, 8],
    ['Brawn', 'Savant'],
    49,
    'At the annual gathering in Hive City, even a Forge Tyrant can challenge the Over-tyrant. First comes the harder job of keeping the gang in line.'
  ),
  fighter(
    'Goliath Forge Boss',
    'Champion',
    100,
    37,
    [4, 3, 3, 3, 4, 2, 3, 2, 5, 7, 8, 6, 6],
    ['Brawn', 'Combat'],
    49,
    'On shift, the Boss decides who works the furnace. When the alarm sounds, the same crew follows that hammer into the dark.'
  ),
  fighter(
    'Goliath Stimmer',
    'Champion, Loner',
    120,
    49,
    [4, 3, 4, 4, 4, 2, 4, 3, 5, 6, 8, 7, 6],
    ['Brawn', 'Combat'],
    49,
    'The dose that takes a Stimmer through a barricade can leave them shaking on the far side.',
    { rules: ['Combat Chems Stash'] }
  ),
  fighter(
    'Goliath Bruiser',
    'Ganger, Specialist',
    45,
    13,
    [4, 4, 4, 3, 4, 1, 3, 1, 6, 6, 7, 5, 6],
    ['Brawn'],
    50,
    'The forge is home turf. A Bruiser knows which gantries hold a charging Goliath and which ones give way.'
  ),
  fighter(
    'Goliath Forge Breaker',
    'Ganger',
    70,
    19,
    [4, 4, 4, 3, 4, 1, 3, 2, 6, 6, 6, 6, 6],
    ['Combat'],
    38,
    'A hook made to haul a crucible of molten metal can pull a rival clean off a walkway.',
    { skills: ['Heavy Blows', 'Unstoppable Force'] }
  ),
  fighter(
    'Goliath Forge Gunner',
    'Ganger',
    60,
    19,
    [4, 4, 4, 3, 4, 1, 3, 1, 6, 6, 7, 6, 6],
    ['Shooting'],
    38,
    'A Gunner can plant a rivet in a dome wall on the move, even with a rival standing in the way.',
    { skills: ['Hip-shooting', 'Mighty Leap'] }
  ),
  fighter(
    'Goliath Forge Hauler',
    'Ganger',
    60,
    19,
    [4, 4, 4, 3, 4, 1, 3, 1, 6, 6, 6, 7, 6],
    ['Brawn'],
    38,
    'After a shift hauling scrap, a heavy stubber and a belt of ammunition make a light load.',
    { skills: ['Bulging Biceps', 'Immovable Object'] }
  ),
  fighter(
    'Goliath Forge Patcher',
    'Ganger',
    60,
    19,
    [4, 4, 4, 3, 4, 1, 3, 1, 6, 6, 6, 6, 7],
    ['Savant'],
    39,
    'A Patcher can have a mangled arm off and a bionic fitted before the next shift whistle.',
    { skills: ['Medicate'], rules: ['Back to the Forge!'] }
  ),
  fighter(
    'Goliath Forge-Born',
    'Prospect',
    35,
    4,
    [5, 5, 5, 3, 4, 1, 3, 1, 6, 5, 6, 5, 5],
    ['Brawn'],
    50,
    'A fresh coat of paint on furnace plate tells the whole shift that another prospect has joined the gang.',
    { skills: ['Iron Jaw'] }
  ),
  fighter(
    'Goliath Bully',
    'Prospect',
    25,
    1,
    [4, 5, 5, 3, 4, 1, 3, 1, 6, 5, 6, 5, 5],
    ['Brawn'],
    50,
    'A Bully with something to prove can always find a willing opponent in the fight pit.'
  ),
  fighter(
    "Goliath 'Zerker",
    'Brute, Loner',
    175,
    25,
    [4, 3, 6, 6, 5, 4, 2, 3, 6, 6, 7, 6, 4],
    ['Brawn'],
    51,
    'When growth stimms run wild, muscle keeps swelling and bone pushes through the skin. The gang sends the ’Zerker in first.',
    { equipment: ['Open fists'], rules: ['Combat Chems Stash'] }
  ),
  fighter(
    'Sumpkroc',
    'Beast, Pet',
    65,
    13,
    [4, 3, 6, 3, 3, 1, 2, 2, 5, 6, 7, 6, 4],
    ['Brawn'],
    51,
    'The chain at a handler’s belt gives a sudden jerk. Something in the sump has spotted its next meal.',
    { equipment: ['Ferocious jaws'], rules: ['Leash Range', 'Counter-charge'] }
  ),
  fighter(
    'Goliath Forge Despot',
    'Leader',
    140,
    73,
    [4, 3, 3, 3, 4, 3, 4, 3, 5, 8, 8, 7, 8],
    ['Brawn', 'Savant'],
    36,
    'The Despot claims distant furnaces for the House, then stays at the anvil long after the crew clocks off.',
    { variant: 'Furnace Brutes', skills: ['Fists of Steel'], rules: ['Master of the Forge'] }
  ),
  fighter(
    'Goliath Forge Master',
    'Champion',
    105,
    49,
    [4, 3, 3, 3, 4, 2, 3, 2, 5, 7, 8, 6, 6],
    ['Brawn', 'Shooting'],
    36,
    'A Forge Master carries the handiwork of the gene-smiths in every fibre of muscle.',
    { variant: 'Furnace Brutes', skills: ['Headbutt'], rules: ['Paragon of the Vats'] }
  ),
  fighter(
    'Goliath Unborn Doc',
    'Leader',
    145,
    73,
    [4, 3, 3, 3, 4, 3, 4, 3, 5, 8, 8, 7, 8],
    ['Combat', 'Savant'],
    37,
    'Outsiders come to the Doc with a handful of credits and a wish to wake up Goliath.',
    { variant: 'Unborn', skills: ['Medicate'] }
  ),
  fighter(
    'Goliath Twice Born',
    'Champion',
    100,
    49,
    [4, 3, 3, 3, 4, 2, 3, 2, 5, 7, 7, 6, 7],
    ['Brawn', 'Shooting'],
    37,
    'The Doc can rebuild a body. The Twice Born brings the tricks learned in a previous life to the fight.',
    { variant: 'Unborn', skills: ['Unleash the Beast'] }
  ),
  fighter(
    'Goliath Malformed',
    'Brute, Loner',
    80,
    37,
    [4, 4, 6, 4, 4, 2, 2, 2, 6, 6, 7, 6, 4],
    ['Brawn'],
    37,
    'A blow from a Malformed can shake every fighter on the gantry, including their own crew.',
    { variant: 'Unborn', skills: ['Fists of Steel', 'Ground Pound'] }
  )
];

// An empty limit means the fighter is available without a numerical restriction.
export const variantLists: Record<Variant, Record<string, string>> = {
  'Furnace Brutes': {
    'Forge Despot': '',
    'Forge Boss': '',
    'Forge Master': '',
    Stimmer: '0–1',
    'Forge Breaker': '0–2',
    'Forge Hauler': '0–3',
    'Forge Patcher': '0–1',
    Bruiser: '',
    'Forge-Born': '2+',
    Bully: '',
    "'Zerker": '0–1',
    Sumpkroc: '1+'
  },
  Unborn: {
    'Unborn Doc': '',
    'Twice Born': '',
    'Forge Boss': '0–1',
    Stimmer: '',
    'Forge Gunner': '0–3',
    'Forge Patcher': '1+',
    Bruiser: '',
    'Forge-Born': '0–2',
    Bully: '0–2',
    "'Zerker": '',
    Malformed: '1+',
    Sumpkroc: ''
  }
};

export const shortName = (name: string) => name.replace(/^Goliath /, '');

export function goliathVariant(value?: string): Variant | undefined {
  return (Object.keys(variantLists) as Variant[]).find(
    (key) => key.toLowerCase() === value?.trim().toLowerCase()
  );
}

export function goliathFor(variant?: string): GoliathFighter[] {
  variant = goliathVariant(variant);
  if (variant !== 'Furnace Brutes' && variant !== 'Unborn')
    return goliathFighters.filter((f) => !f.variant);
  const available = Object.keys(variantLists[variant]);
  return available.map((type) => goliathFighters.find((f) => shortName(f.name) === type)!);
}

export const fighterRules: Record<string, string> = {
  'Master of the Forge': 'Take one extra post-cycle action to Enhance Weapon.',
  'Paragon of the Vats': 'You may buy a second gene-smithing upgrade at recruitment.',
  'Back to the Forge!': 'This fighter can Fit Bionics after the cycle for 20 credits less.',
  'Combat Chems Stash':
    'On activation, take chems for +D3 Attacks until the End phase. A natural 1 sets Attacks to 1 instead.',
  'Leash Range': 'Stay within 3″ of the handler.',
  'Counter-charge':
    'Once per round, an Active Sumpkroc may interrupt an enemy Charge or Engage against its handler. Charge the attacker after movement, before attacks.'
};

export const descriptions: Record<string, string> = {
  'House Goliath':
    'Furious Charge gives a fighter +1 Strength from the moment they Charge until their activation ends.',
  'Furnace Brutes':
    'Smiths of Renown can Enhance Weapon after a cycle. Fires of the Forge lets the gang buy from the Trading Post without a visit, but grants no extra TP.',
  Unborn:
    'Outsiders bring their old trades into the gang. Each new Unborn fighter without the Beast subtype chooses one additional secondary skill set.'
};
