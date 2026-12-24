/** The Gorkamorka/Necromunda 2026 equipment reference.
 *
 * Prices are Teef (the supplement's equivalent of credits).  Keeping this
 * catalogue separate from the 2023 Trading Post is deliberate: these entries
 * have different profiles, availability and fighter restrictions.
 */
export type GorkGearCategory =
  | 'melee'
  | 'pistol'
  | 'basic'
  | 'special'
  | 'heavy'
  | 'grenade'
  | 'wargear'
  | 'armour'
  | 'mount'
  | 'pet';

export interface GorkGear {
  name: string;
  cost: number;
  category: GorkGearCategory;
  /** Short profile or rules reminder shown in the reference sheet. */
  detail: string;
  page: number;
  /** Restriction printed in the equipment list, when applicable. */
  restriction?: string;
}

const ork: GorkGear[] = [
  {
    name: 'Big Choppa',
    cost: 40,
    category: 'melee',
    detail: 'S+2, AP -1, L2. Heavy, Melee',
    page: 13
  },
  {
    name: 'Chainchoppa',
    cost: 20,
    category: 'melee',
    detail: 'S, AP -1, L1. Melee, Shred (5+)',
    page: 13
  },
  {
    name: 'Choppa',
    cost: 20,
    category: 'melee',
    detail: 'S+1, AP –, L1. Concussive (6+), Melee',
    page: 13
  },
  {
    name: 'Flail',
    cost: 10,
    category: 'melee',
    detail: 'S, AP –, L1. Knockback (6+), Melee',
    page: 13
  },
  {
    name: 'Grot Whip',
    cost: 10,
    category: 'melee',
    detail: 'S3, AP –, L1. Knockback (6+), Melee, Shock (6+)',
    page: 13,
    restriction: 'Runtherd only'
  },
  {
    name: 'Grot Zappa',
    cost: 15,
    category: 'melee',
    detail: 'S3, AP –, L1. Melee, Shock (5+)',
    page: 13,
    restriction: 'Runtherd only'
  },
  {
    name: 'Heavy Chainchoppa',
    cost: 40,
    category: 'melee',
    detail: 'S, AP -2, L2. Heavy, Melee, Shred (5+)',
    page: 13
  },
  {
    name: 'Paired Stabbas',
    cost: 15,
    category: 'melee',
    detail: 'S, AP –, L1. Melee, Paired (2)',
    page: 13
  },
  {
    name: 'Power Stabba',
    cost: 40,
    category: 'melee',
    detail: 'S, AP -2, L1. Breaching (6+), Melee, Parry',
    page: 13
  },
  {
    name: 'Powerklaw',
    cost: 60,
    category: 'melee',
    detail: 'S+4, AP -2, L1. Damage (2), Melee, Rending (6+), Unwieldy',
    page: 13
  },
  {
    name: 'Killsaw',
    cost: 55,
    category: 'melee',
    detail: 'S+2, AP -3, L2. Melee, Shred (5+), Unwieldy',
    page: 13
  },
  { name: 'Stabba', cost: 5, category: 'melee', detail: 'S, AP –, L1. Backstab, Melee', page: 13 },
  {
    name: 'Stikka',
    cost: 35,
    category: 'melee',
    detail:
      'Primed: S5 AP-1 L1, Heavy, Knockback (5+), Lance-bomb, Melee. Spent: S AP– L1, Heavy, Lance, Melee',
    page: 13
  },
  {
    name: 'Tank Hammer',
    cost: 50,
    category: 'melee',
    detail:
      'Primed: S8 AP-2 L2, Damage (2), Heavy, Lance-bomb, Melee. Spent: S AP– L1, Heavy, Lance, Melee',
    page: 13
  },
  {
    name: 'Weirdboy Stave',
    cost: 25,
    category: 'melee',
    detail: 'S, AP –, L2. Knockback (6+), Melee',
    page: 13,
    restriction: 'Weirdboy only'
  },
  {
    name: 'Kustom Power Slugga',
    cost: 45,
    category: 'pistol',
    detail: 'SR6 LR12 S5 AP-1 L2. Ammo (3+), Light, Rapid Fire (1)',
    page: 12
  },
  {
    name: 'Six Shoota',
    cost: 5,
    category: 'pistol',
    detail: 'SR6 LR12 S4 AP– L1. Light',
    page: 12
  },
  {
    name: 'Slugga',
    cost: 10,
    category: 'pistol',
    detail: 'SR4 LR12 S4 AP– L1. Ammo (3+), Light, Rapid Fire (1)',
    page: 12
  },
  {
    name: 'Kannon',
    cost: 30,
    category: 'basic',
    detail: 'Scatter: SR4 LR8 S4 AP– L1 Rapid Fire (2). Solid: SR8 LR16 S5 AP– L1 Knockback (5+)',
    page: 12
  },
  {
    name: 'Shoota',
    cost: 20,
    category: 'basic',
    detail: 'SR8 LR24 S4 AP– L1. Ammo (3+), Rapid Fire (1)',
    page: 12
  },
  {
    name: 'Burna',
    cost: 70,
    category: 'special',
    detail: 'Template S5 AP-1 L1. Ammo (6+), Blaze (5+), Template',
    page: 12
  },
  {
    name: 'Harpoon Launcher',
    cost: 80,
    category: 'special',
    detail: 'SR6 LR18 S6 AP-3 L1. Ammo (5+), Drag',
    page: 12
  },
  {
    name: 'Kombi-shoota',
    cost: 55,
    category: 'special',
    detail:
      'Shoota SR12 LR24 S5 AP-1 L1, Ammo (3+), Combi, Rapid Fire (1). One auxiliary Rokkit or Burna option costs +35',
    page: 12
  },
  {
    name: 'Auxiliary Kombi Rokkit',
    cost: 35,
    category: 'special',
    detail: 'SR12 LR24 S6 AP−2 L2. Combi, Single Shot. One auxiliary per Kombi-shoota.',
    page: 12
  },
  {
    name: 'Auxiliary Kombi Burna',
    cost: 35,
    category: 'special',
    detail: 'Template S5 AP−1 L1. Blaze (5+), Combi, Single Shot. One auxiliary per Kombi-shoota.',
    page: 12
  },
  {
    name: 'Kustom Mega-Blasta',
    cost: 85,
    category: 'special',
    detail: 'SR12 LR24 S6 AP-2 L2. Ammo (6+), Damage (2), Rapid Fire (1), Unstable',
    page: 12
  },
  {
    name: 'Kustom Super Scorcha',
    cost: 140,
    category: 'special',
    detail: 'SR6 LR12 S9 AP-4 L3. Ammo (6+), Damage (3)',
    page: 12
  },
  {
    name: 'Shokk Attackgun',
    cost: 115,
    category: 'special',
    detail: 'SR18 LR36 S2D6 AP-2 L2. Ammo (5+), Blast (3"), Damage (D3), Shokk',
    page: 12,
    restriction: 'Bigmek only'
  },
  {
    name: 'Big Shoota',
    cost: 70,
    category: 'heavy',
    detail: 'SR20 LR40 S5 AP-1 L1. Heavy, Rapid Fire (2)',
    page: 12
  },
  {
    name: 'Rokkit Launcha',
    cost: 110,
    category: 'heavy',
    detail:
      'Krak: SR20 LR40 S7 AP-2 L2, Ammo (4+), Damage (2), Heavy. Frag: S4 AP– L1, Blast (3"), Heavy, Knockback (4+)',
    page: 12
  },
  {
    name: 'Krak Stikkbomb',
    cost: 50,
    category: 'grenade',
    detail: 'S×2" S7 AP-2 L1. Ammo (4+), Limited',
    page: 12
  },
  {
    name: 'Smoke Bombs',
    cost: 15,
    category: 'grenade',
    detail: 'LR9, Ammo (4+), Blast (3"), Limited, Smoke',
    page: 12
  },
  {
    name: 'Stikkbomb',
    cost: 30,
    category: 'grenade',
    detail: 'S×2" S4 AP– L1. Ammo (4+), Blast (3"), Knockback (6+), Limited',
    page: 12
  },
  {
    name: 'Tankbusta Bomb',
    cost: 80,
    category: 'grenade',
    detail: 'S×2" S8 AP-3 L3. Ammo (6+), Blast (5"), Damage (2), Limited',
    page: 12
  },
  {
    name: 'Ammo Runt',
    cost: 20,
    category: 'wargear',
    detail:
      'Automatically pass the first Ammo check each battle, then unavailable until afterwards.',
    page: 33
  },
  {
    name: 'Banna',
    cost: 30,
    category: 'wargear',
    detail: 'Once per battle, automatically pass a Bottle check. Maximum one per mob.',
    page: 33
  },
  {
    name: 'Blue Squig Juice',
    cost: 50,
    category: 'wargear',
    detail: 'Once per battle, reroll one die. Remove after use.',
    page: 33
  },
  {
    name: 'Bomb Squig',
    cost: 30,
    category: 'wargear',
    detail: 'Prime Bomb Squig (Single) delivers a carried Blast grenade as a moving bomb token.',
    page: 34
  },
  {
    name: 'Bosspole',
    cost: 25,
    category: 'wargear',
    detail: 'Increase Group Activation range to 6".',
    page: 33,
    restriction: 'Bossnob or Nob only'
  },
  {
    name: 'Cybork Body',
    cost: 100,
    category: 'wargear',
    detail: '+2 Strength and +1 Toughness, but -1 Movement and Initiative.',
    page: 33
  },
  {
    name: "Finkin' Cap",
    cost: 20,
    category: 'wargear',
    detail: 'Once per battle, automatically pass an Intelligence check.',
    page: 33
  },
  {
    name: 'Hair Squig',
    cost: 20,
    category: 'wargear',
    detail: 'Once per battle, automatically pass a Cool check.',
    page: 33
  },
  {
    name: 'Kustom Forcefield',
    cost: 50,
    category: 'wargear',
    detail:
      'Bigmek action activates a 5+ ranged Invulnerable save for bearer and friendly Fighters within 3".',
    page: 33,
    restriction: 'Bigmek only'
  },
  {
    name: 'Medi-squig',
    cost: 25,
    category: 'wargear',
    detail: 'First Injured condition each battle reduces damaging weapon Lethality by 1.',
    page: 33
  },
  {
    name: 'Rokkit Pack',
    cost: 40,
    category: 'wargear',
    detail:
      'Risky activation grants +3" Movement and +1 Strength on charges. Grenades and flame weapons become Unstable.',
    page: 34
  },
  {
    name: 'Shiny Gubbinz',
    cost: 25,
    category: 'wargear',
    detail: 'Enemy charging bearer suffers -1 to Hit rolls during resulting Fight.',
    page: 33
  },
  {
    name: 'Spiky Bits',
    cost: 20,
    category: 'wargear',
    detail: 'On a successful hit by a charging enemy, 5+ causes a S3 D1 L1 hit with no save.',
    page: 33
  },
  {
    name: 'Spicy Squig Juice',
    cost: 25,
    category: 'wargear',
    detail:
      'Once per battle, +2 Movement, Strength and Toughness for the round, then risk a S3 hit.',
    page: 34
  },
  {
    name: 'Squiglet',
    cost: 15,
    category: 'wargear',
    detail:
      'Grants one additional close-combat attack using its profile (S2, additional attacks (1)).',
    page: 34
  },
  {
    name: "Targettin' Squig",
    cost: 20,
    category: 'wargear',
    detail:
      'Weapon accessory for a ranged weapon without Rapid Fire. Within Long Range, reduce cover benefit.',
    page: 34
  },
  {
    name: 'Tellyporta',
    cost: 80,
    category: 'wargear',
    detail: 'Double action Intelligence check. On success place bearer at least 6" from enemies.',
    page: 15
  },
  {
    name: 'Mega Armour',
    cost: 100,
    category: 'armour',
    detail: '+2 Save, -2 Movement and -1 Initiative.',
    page: 15
  },
  {
    name: 'Squig Hide',
    cost: 40,
    category: 'armour',
    detail: '+1 Save when resolving hits suffered in close combat.',
    page: 33
  },
  {
    name: 'Warbike',
    cost: 65,
    category: 'mount',
    detail: 'Mounted. Movement 8"; Dash adds 5". Includes Twin Shoota.',
    page: 15
  },
  {
    name: 'Squig Hog',
    cost: 55,
    category: 'mount',
    detail: 'Mounted. Movement 7"; Dash adds 4". Two additional attacks using Squig Hog Jaws.',
    page: 15
  },
  {
    name: 'Pet Squig',
    cost: 45,
    category: 'pet',
    detail: 'Bite: S3 AP– L1 Melee. Leash 3".',
    page: 13,
    restriction: 'Bossnob or Nob only'
  },
  {
    name: 'Loyal Attack Squig',
    cost: 65,
    category: 'pet',
    detail: 'Ferocious Jaws: S AP-1 L1, Melee, Rending (6+). Counter-Charge once per round.',
    page: 13,
    restriction: 'Bossnob or Nob only'
  }
];

const grots: GorkGear[] = [
  {
    name: 'Shiv',
    cost: 5,
    category: 'melee',
    detail: 'S, AP–, L1. Backstab, Breaching (6+), Melee',
    page: 27
  },
  {
    name: 'Mutant Squig Fang',
    cost: 30,
    category: 'melee',
    detail: 'S, AP-1, L1. Melee, Toxin (3+)',
    page: 27
  },
  {
    name: 'Paired Mutant Squig Fangs',
    cost: 50,
    category: 'melee',
    detail: 'S, AP-1, L1. Melee, Paired (2), Toxin (3+)',
    page: 27,
    restriction: 'Stabby Git only'
  },
  {
    name: 'Glowstick',
    cost: 25,
    category: 'melee',
    detail: 'S, AP-1, L1. Melee, Rad-phage',
    page: 27
  },
  {
    name: 'Grot Drill',
    cost: 30,
    category: 'melee',
    detail: 'S, AP-2, L1. Melee, Rending (5+)',
    page: 27
  },
  {
    name: 'Mini Klaw',
    cost: 45,
    category: 'melee',
    detail: 'S×2, AP-2, L1. Damage (2), Melee, Rending (6+), Unwieldy',
    page: 27,
    restriction: 'Head Honcho or Da Kommittee only'
  },
  {
    name: 'Big Stabba',
    cost: 25,
    category: 'melee',
    detail: 'S+1, AP-1, L1. Melee, Parry, Reckless',
    page: 27
  },
  {
    name: 'Squig Prod',
    cost: 15,
    category: 'melee',
    detail: 'S3, AP-1, L1. Melee, Shock (5+)',
    page: 27,
    restriction: 'Squigherder only'
  },
  {
    name: 'Grot Blasta',
    cost: 5,
    category: 'pistol',
    detail: 'SR6 LR12 S3 AP– L1. Light',
    page: 14
  },
  {
    name: 'Grot Slugga',
    cost: 10,
    category: 'pistol',
    detail: 'SR4 LR12 S3 AP– L1. Ammo (3+), Light, Rapid Fire (1)',
    page: 26
  },
  {
    name: 'Hand Flama',
    cost: 35,
    category: 'pistol',
    detail: 'Template S3 AP-1 L1. Ammo (6+), Blaze (6+), Light, Template',
    page: 26
  },
  {
    name: 'Grot Shoota',
    cost: 20,
    category: 'basic',
    detail: 'SR8 LR24 S3 AP– L1. Ammo (3+), Assault, Rapid Fire (1)',
    page: 26
  },
  {
    name: 'Grot Blunderbuss',
    cost: 30,
    category: 'basic',
    detail: 'Salvo: SR4 LR12 S4 AP-1 L1 Knockback (6+). Shredder: Template S3, Ammo (5+)',
    page: 26
  },
  {
    name: "Ork Huntin' Rifle",
    cost: 45,
    category: 'basic',
    detail: 'SR12 LR24 S5 AP-1 L1. Ammo (4+), Breaching (6+), Knockback (6+)',
    page: 26
  },
  {
    name: 'Grot Blowpipe',
    cost: 15,
    category: 'special',
    detail: 'SR4 LR8 S2 AP– L1. Ammo (4+), Assault, Toxin (4+)',
    page: 26
  },
  {
    name: 'Glowgun',
    cost: 35,
    category: 'special',
    detail: 'SR6 LR12 S3 AP-1 L1. Ammo (5+), Rad-phage',
    page: 26
  },
  {
    name: 'Net Launcher',
    cost: 55,
    category: 'heavy',
    detail: 'SR6 LR12 S4 AP– L1. Ammo (5+), Blast (3"), Heavy, Scarce (4+), Web',
    page: 26
  },
  {
    name: 'Grotzooka',
    cost: 75,
    category: 'heavy',
    detail:
      'Standard: SR9 LR18 S4 AP-1 L1 Blast (3"), Heavy. Overcharged: S5 AP-1 Blast (5"), Single Shot, Unstable',
    page: 26
  },
  {
    name: 'Squig Net',
    cost: 15,
    category: 'grenade',
    detail: 'S×2" S3 AP– L1. Blast (3"), Single Shot, Web',
    page: 14
  },
  {
    name: 'Smoke Bombs',
    cost: 15,
    category: 'grenade',
    detail: 'LR9, Ammo (4+), Blast (3"), Limited, Smoke',
    page: 12
  },
  {
    name: 'Squig Hide',
    cost: 40,
    category: 'wargear',
    detail: '+1 Save when resolving hits suffered in close combat.',
    page: 33
  },
  {
    name: 'Shiny Gubbinz',
    cost: 25,
    category: 'wargear',
    detail: 'Enemy charging bearer suffers -1 to Hit rolls during resulting Fight.',
    page: 33
  },
  {
    name: 'Blue Squig Juice',
    cost: 50,
    category: 'wargear',
    detail: 'Once per battle, reroll one die. Remove after use.',
    page: 33
  },
  {
    name: 'Ammo Runt',
    cost: 20,
    category: 'wargear',
    detail:
      'Automatically pass the first Ammo check each battle, then unavailable until afterwards.',
    page: 33
  },
  {
    name: 'Grappling Hook',
    cost: 25,
    category: 'wargear',
    detail: 'Grants Grapnel (Double), a 12" straight-line move ending higher than it began.',
    page: 33
  },
  {
    name: "Finkin' Cap",
    cost: 20,
    category: 'wargear',
    detail: 'Once per battle, automatically pass an Intelligence check.',
    page: 33
  },
  {
    name: 'Hair Squig',
    cost: 20,
    category: 'wargear',
    detail: 'Once per battle, automatically pass a Cool check.',
    page: 33
  },
  {
    name: 'Spiky Bits',
    cost: 20,
    category: 'wargear',
    detail: 'On a successful hit by a charging enemy, 5+ causes a S3 D1 L1 hit with no save.',
    page: 33
  },
  {
    name: 'Medi-Squig',
    cost: 25,
    category: 'wargear',
    detail: 'First Injured condition each battle reduces damaging weapon Lethality by 1.',
    page: 33
  },
  {
    name: 'Bomb Squig',
    cost: 30,
    category: 'wargear',
    detail: 'Prime Bomb Squig (Single) delivers a carried Blast grenade as a moving bomb token.',
    page: 34
  },
  {
    name: 'Rokkit Pack',
    cost: 40,
    category: 'wargear',
    detail:
      'Risky activation grants +3" Movement and +1 Strength on charges. Grenades and flame weapons become Unstable.',
    page: 34
  },
  {
    name: 'Red Squig Juice',
    cost: 25,
    category: 'wargear',
    detail:
      'Once per battle, +2 Movement, Strength and Toughness for the round, then risk a S3 hit.',
    page: 34
  },
  {
    name: 'Squiglet',
    cost: 15,
    category: 'wargear',
    detail: 'Grants one additional close-combat attack using its profile.',
    page: 34
  },
  {
    name: "Targettin' Squig",
    cost: 20,
    category: 'wargear',
    detail: 'Weapon accessory for a ranged weapon without Rapid Fire.',
    page: 34
  },
  {
    name: 'War Squig',
    cost: 55,
    category: 'mount',
    detail: 'Mounted. Movement 7"; Dash adds 4". Two additional attacks using War Squig Jaws.',
    page: 27
  },
  {
    name: 'Pet Squig',
    cost: 45,
    category: 'pet',
    detail: 'Bite: S3 AP– L1 Melee. Leash 3".',
    page: 13,
    restriction: 'Head Honcho, Da Kommittee or Squigherder only'
  },
  {
    name: 'Loyal Attack Squig',
    cost: 65,
    category: 'pet',
    detail: 'Ferocious Jaws: S AP-1 L1, Melee, Rending (6+). Counter-Charge once per round.',
    page: 13,
    restriction: 'Head Honcho, Da Kommittee or Squigherder only'
  }
];

const slaveGrots: GorkGear[] = [
  {
    name: 'Grot Shiv',
    cost: 5,
    category: 'melee',
    detail: 'S, AP–, L1. Backstab, Breaching (6+), Melee',
    page: 13
  },
  {
    name: 'Grot Blasta',
    cost: 5,
    category: 'pistol',
    detail: 'SR6 LR12 S3 AP– L1. Light',
    page: 14
  },
  {
    name: 'Smoke Bombs',
    cost: 15,
    category: 'grenade',
    detail: 'LR9, Ammo (4+), Blast (3"), Limited, Smoke',
    page: 12
  },
  {
    name: 'Squig Net',
    cost: 15,
    category: 'grenade',
    detail: 'S×2" S3 AP– L1. Blast (3"), Single Shot, Web',
    page: 14
  },
  {
    name: 'Stikkbomb',
    cost: 30,
    category: 'grenade',
    detail: 'S×2" S4 AP– L1. Ammo (4+), Blast (3"), Knockback (6+), Limited',
    page: 12
  }
];

const killaKanReplacements: GorkGear[] = [
  {
    name: 'Burna (Killa Kan replacement)',
    cost: 20,
    category: 'special',
    detail: 'Replace the built-in Big Shoota. Template S5 AP-1 L1. Ammo (6+), Blaze (5+), Template',
    page: 23,
    restriction: 'Killa Kan only'
  },
  {
    name: 'Rokkit Launcha (Killa Kan replacement)',
    cost: 25,
    category: 'heavy',
    detail: 'Replace the built-in Big Shoota. Krak S7 AP-2 L2 or Frag S4 AP– L1; Heavy',
    page: 23,
    restriction: 'Killa Kan only'
  }
];

function permitted(item: GorkGear, fighterType: string): boolean {
  const f = fighterType.trim().toLowerCase();
  // Pets are recruited and owned on the fighter card. They are never weapon
  // options in the fighter editor, even for the types allowed to own them.
  if (item.category === 'pet') return false;
  if (!item.restriction) return true;
  const restriction = item.restriction.toLowerCase();
  if (restriction.includes('weirdboy only')) return f === 'weirdboy';
  if (restriction.includes('bigmek only')) return f === 'bigmek';
  if (restriction.includes('runtherd only')) return f === 'runtherd';
  if (restriction.includes('bossnob or nob'))
    return [
      'bossnob',
      'dakkaboss',
      'ardboss',
      'rukkboss',
      'bigmek',
      'weirdboy',
      'shooty nob',
      'hitty nob',
      'nob'
    ].includes(f);
  if (restriction.includes('stabby git only')) return f === 'stabby git';
  if (restriction.includes('squigherder only')) return f === 'squigherder';
  if (restriction.includes('head honcho or da kommittee'))
    return [
      'head honcho',
      'scrapper',
      'runtwhisperer',
      'unsquishable',
      'da kommittee',
      'stabby git',
      'sneaky git',
      'noizy git',
      'banna wava'
    ].includes(f);
  if (restriction.includes('head honcho, da kommittee'))
    return (
      [
        'head honcho',
        'scrapper',
        'runtwhisperer',
        'unsquishable',
        'da kommittee',
        'stabby git',
        'sneaky git',
        'noizy git',
        'banna wava'
      ].includes(f) || f === 'squigherder'
    );
  return true;
}

/** Return equipment available to a mob and fighter type.
 * Omitting fighterType returns the complete reference list, including pets.
 */
export function gorkGear(house: string, fighterType?: string): GorkGear[] {
  const f = fighterType?.trim() ?? '';
  if (['Pet Squig', 'Loyal Attack Squig', 'Snotling Swarm'].includes(f)) return [];
  let list = house === 'Ork Mobs' ? ork : house === 'Gretchin Revolutionary Committee' ? grots : [];
  if (house === 'Ork Mobs' && f.toLowerCase() === 'slave grot') list = slaveGrots;
  if (house === 'Gretchin Revolutionary Committee' && f.toLowerCase() === 'killa kan')
    list = killaKanReplacements;
  if (f) list = list.filter((item) => permitted(item, f));
  if (!fighterType && house === 'Ork Mobs') {
    list = [
      ...list,
      ...slaveGrots
        .filter((i) => !list.some((e) => e.name === i.name))
        .map((i) => ({ ...i, restriction: 'Slave Grot only' }))
    ];
  }
  return list.map((item) => ({ ...item }));
}

/** Reference-only category query, separate from fighter availability. */
export function gorkGearByCategory(house: string, category: GorkGearCategory): GorkGear[] {
  return gorkGear(house).filter((item) => item.category === category);
}

export const gorkGearHouses = ['Ork Mobs', 'Gretchin Revolutionary Committee'] as const;
