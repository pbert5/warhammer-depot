import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'house-orlock',
  house: 'House Orlock',
  book: 'Gangs of the Underhive (2026) · Underhive Journal – Orlock: The House of Iron',
  overview:
    'Orlock road crews combine dependable gunlines, close-range brawlers and fast prospects. Their Bravado access supports aggressive leaders and coordinated fire, while the Journal variants focus the gang on demolition or mounted convoy warfare.',
  sources: [
    {
      title: 'NecroRAW N26 House Orlock gang list',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/'
    },
    {
      title: 'Official Warhammer Community · New rules for House Orlock gangs',
      url: 'https://www.warhammer-community.com/en-gb/articles/di0mzbww/new-rules-for-house-orlock-gangs/'
    }
  ],
  lists: [
    {
      name: 'House Orlock',
      description:
        'Standard Orlock list. Leaders and Champions choose one skill from a Primary set on recruitment. One extra fighter may Work a Territory during the post-cycle sequence.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/',
      limits: {
        'Orlock Road Captain': '',
        'Orlock Road Sergeant': '',
        'Orlock Arms Master': '',
        'Orlock Road Enforcer': '',
        'Orlock Road Blaster': '',
        'Orlock Road Shooter': '',
        'Orlock Road Engineer': '',
        'Orlock Gunner': '',
        'Orlock Wrecker': '',
        'Orlock Greenhorn': '',
        'Orlock Ogryn Minder': '',
        'Cyber-Mastiff': ''
      }
    },
    {
      name: 'Wrecking Crew',
      description:
        'Demolition-focused variant. Fire in the Hole grants a 5+ invulnerable save against Blast hits from friendly Fighters. Its composition uses a Demolitions Captain, Demolitions Master, Wrecker Scouts and minimum/maximum model limits shown in the source. Variant models buy from the Wrecking Crew Equipment List.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/wrecking-crews',
      limits: {
        'Orlock Demolitions Captain': '',
        'Orlock Demolitions Master': '',
        'Orlock Road Sergeant': '0–1',
        'Orlock Wrecker Scout': '1+',
        'Orlock Road Engineer': '0–3',
        'Orlock Road Enforcer': '0–3',
        'Orlock Wrecker': '2+',
        'Orlock Greenhorn': '0–2',
        'Orlock Ogryn Minder': '',
        'Cyber-Mastiff': ''
      }
    },
    {
      name: 'Outrider Gang',
      description:
        'Mounted convoy variant. Devils on Quads gives mounted fighters +1 Cool, and Custom Rides allows the Modify Mount post-cycle action. Outrider fighters buy from the Outrider Gang Equipment List.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/outrider-gangs',
      limits: {
        'Orlock Outrider Boss': '',
        'Orlock Outrider Sergeant': '1+',
        'Orlock Arms Master': '',
        'Orlock Road Enforcer': '0–3',
        'Orlock Road Blaster': '',
        'Orlock Road Engineer': '',
        'Orlock Outrider Scout': '1+',
        'Orlock Wrecker': '0–3',
        'Orlock Ogryn Minder': '0–1',
        'Cyber-Mastiff': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Orlock Road Captain',
      role: 'Leader',
      cost: 115,
      xp: 61,
      stats: [5, 3, 3, 3, 3, 3, 3, 2, 8, 8, 8, 7],
      save: 5,
      primary: ['Savant', 'Shooting', 'Bravado'],
      secondary: ['Brawn', 'Combat'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'The standard leader can buy House Orlock equipment at recruitment, then add Trading Post purchases during a campaign.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/#orlock-road-captain-leader'
    },
    {
      name: 'Orlock Road Sergeant',
      role: 'Champion',
      cost: 100,
      xp: 37,
      stats: [5, 3, 3, 3, 3, 2, 3, 2, 7, 7, 7, 7],
      save: 5,
      primary: ['Brawn', 'Shooting', 'Bravado'],
      secondary: ['Savant'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance: 'A flexible champion for melee, ranged or Bravado builds.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/#orlock-road-sergeant-champion'
    },
    {
      name: 'Orlock Arms Master',
      role: 'Champion',
      cost: 110,
      xp: 49,
      stats: [5, 3, 4, 3, 4, 2, 3, 2, 8, 7, 6, 7],
      save: 5,
      primary: ['Brawn', 'Combat', 'Bravado'],
      secondary: ['Savant'],
      skills: [],
      equipment: [],
      rules: ['Rule of Iron'],
      freeSkill: true,
      guidance: 'While this fighter is on the battlefield, the gang may re-roll Bottle checks.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/#orlock-arms-master-champion'
    },
    {
      name: 'Orlock Road Enforcer',
      role: 'Ganger',
      cost: 65,
      xp: 19,
      stats: [5, 4, 4, 3, 3, 1, 3, 2, 6, 6, 6, 6],
      save: 6,
      primary: ['Combat', 'Bravado'],
      secondary: ['Agility', 'Brawn'],
      skills: ['Bring It On!', 'Counter-Attack'],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance: 'A close-range road fighter with two useful starting skills.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/#orlock-road-enforcer-ganger'
    },
    {
      name: 'Orlock Road Blaster',
      role: 'Ganger',
      cost: 55,
      xp: 19,
      stats: [5, 4, 4, 3, 3, 1, 3, 1, 6, 6, 7, 6],
      save: 6,
      primary: ['Shooting', 'Bravado'],
      secondary: ['Brawn', 'Cunning'],
      skills: ['Hip-shooting', 'Overwatch'],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The mobile shooting specialist. Hip-shooting and Overwatch support aggressive lanes.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/#orlock-road-blaster-ganger'
    },
    {
      name: 'Orlock Road Shooter',
      role: 'Ganger',
      cost: 55,
      xp: 19,
      stats: [5, 4, 4, 3, 3, 1, 3, 1, 6, 7, 6, 6],
      save: 6,
      primary: ['Shooting', 'Bravado'],
      secondary: ['Agility', 'Brawn'],
      skills: ['Gunfighter', 'Shotgun Savant'],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance: 'A close-range gunner who improves paired-pistol and shotgun play.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/#orlock-road-shooter-ganger'
    },
    {
      name: 'Orlock Road Engineer',
      role: 'Ganger',
      cost: 55,
      xp: 19,
      stats: [5, 4, 4, 3, 3, 1, 3, 1, 6, 6, 6, 7],
      save: 6,
      primary: ['Savant', 'Bravado'],
      secondary: ['Brawn', 'Shooting'],
      skills: ['Demolitionist', 'Strong Arm'],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The explosives specialist. Demolitionist and Strong Arm reward grenades and demolition gear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/#orlock-road-engineer-ganger'
    },
    {
      name: 'Orlock Gunner',
      role: 'Ganger, Specialist',
      cost: 40,
      xp: 13,
      stats: [5, 4, 4, 3, 3, 1, 3, 1, 6, 6, 6, 6],
      save: 6,
      primary: ['Brawn', 'Bravado'],
      secondary: ['Combat', 'Shooting'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance: 'The affordable specialist can carry the gang list’s heavier weapons.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/#orlock-gunner-ganger-specialist'
    },
    {
      name: 'Orlock Wrecker',
      role: 'Prospect',
      cost: 65,
      xp: 4,
      stats: [6, 5, 5, 3, 3, 1, 4, 1, 5, 5, 5, 5],
      save: 6,
      primary: ['Agility', 'Bravado'],
      secondary: ['Brawn'],
      skills: ['Nerves of Steel'],
      equipment: ['Jump booster'],
      rules: [],
      freeSkill: false,
      guidance:
        'The jump booster is included in the cost. Use this prospect to reach elevated objectives and survive pinning.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/#orlock-wrecker-prospect'
    },
    {
      name: 'Orlock Greenhorn',
      role: 'Prospect',
      cost: 20,
      xp: 1,
      stats: [6, 5, 5, 3, 3, 1, 4, 1, 5, 5, 5, 5],
      save: 6,
      primary: ['Brawn', 'Bravado'],
      secondary: ['Combat'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance: 'The low-cost prospect grows into a generalist.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/#orlock-greenhorn-prospect'
    },
    {
      name: 'Orlock Ogryn Minder',
      role: 'Brute',
      cost: 155,
      xp: 25,
      stats: [5, 4, 5, 5, 5, 3, 3, 2, 7, 8, 6, 5],
      save: 5,
      primary: ['Brawn', 'Bravado'],
      secondary: ['Combat'],
      skills: ['Bring It On!'],
      equipment: ['Maul'],
      rules: ['Bodyguard'],
      freeSkill: false,
      guidance:
        'Bodyguard can transfer a ranged Hit against a friendly Leader or Champion within 2 inches to this fighter. Replace the maul with knuckledusters (+20), spud-jacker (+5) or take a ripper gun (+55). No other gear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/#orlock-ogryn-minder-brute'
    },
    {
      name: 'Cyber-Mastiff',
      role: 'Beast, Pet',
      cost: 65,
      xp: 13,
      stats: [5, 3, 6, 3, 3, 1, 4, 1, 6, 8, 6, 5],
      save: 6,
      primary: ['Brawn', 'Bravado'],
      secondary: ['Agility'],
      skills: [],
      equipment: ['Savage bite'],
      rules: ['Leash Range', 'Loyal Protector'],
      freeSkill: false,
      guidance:
        'The 3-inch Leash Range protects the owner: an enemy cannot Coup de Grâce the owner while the mastiff is within range. It cannot buy gear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/#cyber-mastiff-beast-pet'
    },
    {
      name: 'Orlock Demolitions Captain',
      role: 'Leader',
      cost: 175,
      xp: 73,
      stats: [5, 3, 3, 3, 3, 3, 3, 3, 8, 8, 7, 7],
      save: 5,
      primary: ['Brawn', 'Savant', 'Bravado'],
      secondary: ['Combat', 'Shooting'],
      skills: ['Strong Arm'],
      equipment: ['Jump booster'],
      rules: [],
      freeSkill: true,
      guidance:
        'Wrecking Crew leader. The jump booster is included. Buy from the Wrecking Crew Equipment List and Trading Post.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/wrecking-crews#orlock-demolitions-captain-leader'
    },
    {
      name: 'Orlock Demolitions Master',
      role: 'Champion',
      cost: 110,
      xp: 49,
      stats: [5, 3, 3, 3, 3, 2, 3, 2, 7, 8, 7, 7],
      save: 5,
      primary: ['Brawn', 'Combat', 'Bravado'],
      secondary: ['Savant'],
      skills: ['Demolitionist', 'Heavy Blows'],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance: 'Wrecking Crew champion built around explosives and heavy melee.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/wrecking-crews#orlock-demolitions-master-champion'
    },
    {
      name: 'Orlock Wrecker Scout',
      role: 'Ganger',
      cost: 90,
      xp: 19,
      stats: [5, 4, 4, 3, 3, 1, 3, 1, 6, 7, 6, 6],
      save: 6,
      primary: ['Agility', 'Bravado'],
      secondary: ['Cunning', 'Shooting'],
      skills: ['Dodge', 'Headbutt'],
      equipment: ['Jump booster'],
      rules: [],
      freeSkill: false,
      guidance: 'Wrecking Crew jump infantry. The booster is included.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/wrecking-crews#orlock-wrecker-scout-ganger'
    },
    {
      name: 'Orlock Outrider Boss',
      role: 'Leader',
      cost: 210,
      xp: 73,
      stats: [5, 3, 3, 3, 3, 3, 3, 2, 8, 8, 7, 7],
      save: 5,
      primary: ['Brawn', 'Savant', 'Bravado'],
      secondary: ['Combat', 'Shooting'],
      skills: ['Connected'],
      equipment: ['Outrider Quad'],
      rules: [],
      freeSkill: true,
      guidance: 'Outrider leader. The quad is included and grants the mounted variant rules.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/outrider-gangs#orlock-outrider-boss-leader'
    },
    {
      name: 'Orlock Outrider Sergeant',
      role: 'Champion',
      cost: 195,
      xp: 49,
      stats: [5, 3, 3, 3, 3, 2, 3, 2, 8, 7, 8, 7],
      save: 5,
      primary: ['Agility', 'Brawn', 'Bravado'],
      secondary: ['Savant'],
      skills: ['Bring It On!', 'Fearsome'],
      equipment: ['Outrider Quad'],
      rules: [],
      freeSkill: true,
      guidance: 'Mounted champion with an included quad.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/outrider-gangs#orlock-outrider-sergeant-champion'
    },
    {
      name: 'Orlock Outrider Scout',
      role: 'Prospect',
      cost: 120,
      xp: 4,
      stats: [6, 4, 5, 3, 3, 1, 4, 1, 5, 5, 5, 5],
      save: 6,
      primary: ['Agility', 'Bravado'],
      secondary: ['Brawn'],
      skills: ['Iron Jaw'],
      equipment: ['Outrider Quad'],
      rules: [],
      freeSkill: false,
      guidance: 'Mounted prospect. The quad is included.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/outrider-gangs#orlock-outrider-scout-prospect'
    }
  ],
  topics: [
    {
      section: 'Lore',
      title: 'The House of Iron',
      text: 'Orlock road crews trace their roots to the duster clans of the ash wastes. Protection of the ore convoys pays for their weapons, while the names earned on those routes follow a fighter into the hive.',
      url: 'https://www.warhammer-community.com/en-gb/articles/di0mzbww/new-rules-for-house-orlock-gangs/'
    },
    {
      section: 'Gang rules',
      title: 'Drudging Classes',
      text: 'A House Orlock gang may assign one extra Fighter to perform the Work Territory post-cycle action. Leaders and Champions select one skill from a Primary set when recruited.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/'
    },
    {
      section: 'Gang rules',
      title: 'Variant gang framework',
      text: 'Wrecking Crew and Outrider gangs count as Orlock for Gang Tactics, Territory Boons and skill access. Their fighters use their variant Equipment List, with the exceptions stated by the source.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/wrecking-crews'
    },
    {
      section: 'Gang rules',
      title: 'Wrecking Crew · Fire in the Hole',
      text: 'Whenever a Wrecking Crew Fighter is hit by a Blast (3 inch/5 inch) weapon fired by a friendly Fighter, they gain a 5+ invulnerable save against that Hit.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/wrecking-crews'
    },
    {
      section: 'Gang rules',
      title: 'Outrider · Devils on Quads and Custom Rides',
      text: 'Mounted Outrider fighters increase Cool by 1. Outrider fighters may perform the Modify Mount post-cycle action to improve their ride.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/outrider-gangs'
    },
    {
      section: 'Campaign',
      title: 'Earning a Legendary Name',
      text: 'Orlock and variant Leaders and Champions can choose a Legendary Name on recruitment. A fighter can earn one on an advancement roll of 6+ for +10 credits, or after earning 5 or more XP in a battle for +5 credits. Leaders and Champions can have up to two names, all other fighters one. Names carry explicit benefits and some drawbacks, including Iron Hard, Bullet Dodger, One Shot and Slippery Scummer.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/legendary-names'
    },
    {
      section: 'Armoury',
      title: 'Road weapons and mounts',
      text: 'The House Orlock list supplies the gang’s firearms, close-combat tools and wargear. Wrecking Crew uses its own demolition list, while Outrider uses its own mounted list and includes Outrider Quads for its mounted fighters. Review the linked equipment list before pricing a build.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/equipment-list'
    },
    {
      section: 'Skills & tactics',
      title: 'Bravado skills',
      text: 'All Orlock and Orlock-variant fighters treat Bravado as a Primary set. Beast Trainer gives pets within the fighter’s Leash Range +1 Attack. Bring It On! lets an Active fighter issue a 12-inch challenge that forces the chosen enemy to pass Willpower before attacking another target. Demolitionist allows attacks against obstacles, which are automatically hit, have Toughness 4 and are removed when wounded. Shotgun Savant treats targets as within Short Range for cover and makes the fighter’s shotguns Reliable. Strong Arm adds 3 inches to the Long Range of the fighter’s grenades. Sucker Punch grants a free weapon profile, but only one attack can be made with it and its attacks use Initiative 10.',
      url: 'https://www.necroraw.com.ru/docs/n26/skills/gang-specific-skills#bravado-skills'
    },
    {
      section: 'Skills & tactics',
      title: 'Orlock Gang Tactics',
      text: 'A Legend in the Making gives one fighter any Legendary Name for the battle, even over their normal maximum. Quick Trick lets an Active fighter fire a sawn-off shotgun when an enemy enters 1 inch during Charge or Engage, without Suppression, but a Seriously Injured target ends its activation. Down but not Out makes a Recovery test within 3 inches of an Active ally count as Injured unless an enemy is within 1 inch, then grants one action. Showboating gives a charging fighter that takes an enemy Out of Action a free second Charge, or a free Fight if still Engaged. Wall of Iron prevents Suppression for fighters in base contact with an Active friendly fighter for the round. Up Close and Personal gives all friendly Shotguns the Light trait for the round.',
      url: 'https://www.necroraw.com.ru/docs/n26/gang-tactics/gang-specific-gang-tactics#house-orlock-gang-tactics'
    },
    {
      section: 'Campaign',
      title: 'Legendary Names',
      text: 'Bigman extends Group Activation to 6 inches but reduces cover benefits by 1. Bullet Dodger forces one ranged attack to reroll successful Hits, then limits the fighter’s next activation to Move, Dash, Crawl or Retreat. Bullet Lord replaces one Firepower die with three bullet holes once per battle, then adds an ammo symbol. Chancer rerolls one die once per battle but must randomly generate future skills. Iron Hard downgrades the first Serious Injury or Out of Action to Injured, but applies -2 to Bottle checks that turn. Iron Stare makes the first ranged attack against the fighter require a Cool check. Knockout makes one Fight attack wound on 2+ and turns Out of Action results caused by that attack into Out Cold. One Shot automatically hits once per battle with a non-Rapid Fire, non-Blast ranged weapon, counts as a natural 6, and requires the fighter to Shoot when able. Slippery Scummer makes the first Retreat free and makes Desperate Escape automatically Out Cold. Too Pretty for Primus awards 2D3×5 credits if the fighter survives on the battlefield, but a double gives those credits to the opponent. True Grit treats the first Recovery test as Injured without rolling.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-orlock/legendary-names'
    },
    {
      section: 'Campaign',
      title: 'Orlock Side Jobs',
      text: 'Collect a Debt is completed when a fighter skips attacks to shake down an enemy. Clear the Smuggling Routes requires no enemy in their deployment zone or within 6 inches of the centre. Call Them Out requires a selected fighter to take the selected enemy Out of Action. Prospecting Mission places three separated tokens, with two removed by Interact actions completing the job. Wreck It! selects a terrain piece, which becomes Toughness 8, Wounds 4, Save 5+, and must be destroyed. Earn Your Name gives a randomly selected deployed fighter a temporary Legendary Name and completes if they remain deployed.',
      url: 'https://www.necroraw.com.ru/docs/n26/battlefield-set-up-and-scenarios/gang-specific-side-jobs#house-orlock-side-jobs'
    },
    {
      section: 'Campaign',
      title: 'Orlock Territories',
      text: 'Ammo Factoria earns 20 credits, or discounts a Trading Post ranged weapon with TP 3 or less by 10 credits, and improves Ammo X by 1 in battles for the territory. Vehicle Workshop earns 20 credits and lets one fighter Visit the Chop Shop in addition to their normal action; Vehicles roll an extra Injury die on Recovery tests in its battles. Wild Snake Distillery earns 20 credits or adds two Wild Snake bottles, and lets all fighters reroll failed Cool checks in its battles. Scrap Mine earns 15 credits, adds 15 credits to the first Work Territory action each cycle, and applies -1 to Agility tests in its battles. Toll Road earns 20 credits, or 30 for Orlock control, and lets the gang pay 20 credits per model to choose Reinforcements; Container Stacks earns 20 credits, adds 1 Reputation for Orlock control, and awards the battle winner an extra D3×5 credits.',
      url: 'https://www.necroraw.com.ru/docs/n26/campaigns/the-campaign/territories/gang-specific-territories#house-orlock-territories'
    },
    {
      section: 'Campaign',
      title: 'Modify Mount',
      text: 'An Outrider fighter may remove one Mount Upgrade to the Stash and reduce their Credit Value, then fit a Mount Upgrade from the Stash or the Mount Upgrade list if the Mount has fewer than two upgrades. Increase Credit Value by the upgrade cost.',
      url: 'https://www.necroraw.com.ru/docs/n26/the-rules/gang-specific-post-cycle-actions#house-orlock-post-cycle-actions'
    }
  ]
} satisfies GangGuide;
