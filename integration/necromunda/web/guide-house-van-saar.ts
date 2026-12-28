import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'house-van-saar',
  house: 'House Van Saar',
  book: 'Gangs of the Underhive (2026)',
  overview:
    'Van Saar gangs bring advanced las technology, disciplined fire lanes and excellent armour to the underhive. Their fighters are physically fragile compared with other Houses, so overlapping shooting, careful cover and the gang-wide las improvement are central to keeping them alive.',
  sources: [
    {
      title: 'NecroRAW N26 · House Van Saar Gang List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/'
    },
    {
      title: 'NecroRAW N26 · House Van Saar Equipment List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/equipment-list'
    },
    {
      title: 'Games Workshop · Necromunda setting',
      url: 'https://necromunda.com/setting/'
    },
    {
      title: 'Warhammer Community · Sunday Preview: the new edition',
      url: 'https://www.warhammer-community.com/en-gb/articles/ek1kn9kh/sunday-preview-the-new-edition-of-necromunda-emerges-from-the-underhive/'
    }
  ],
  lists: [
    {
      name: 'House Van Saar Gang',
      description:
        'The standard list uses the Prime as Leader, Augmeks and Archeoteks as Champions, Teks as Specialists and Neoteks or Subteks as Prospects. Cyberachnids and the Ash Wastes Arachni-Rig are optional entries with their own fixed equipment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/',
      limits: {
        'Van Saar Prime': '',
        'Van Saar Augmek': '',
        'Van Saar Archeotek': '',
        'Van Saar Tek': '',
        'Van Saar Neotek': '',
        'Van Saar Subtek': '',
        Cyberachnid: '',
        "Van Saar Ash Wastes 'Arachni-Rig'": ''
      }
    }
  ],
  fighters: [
    {
      name: 'Van Saar Prime',
      role: 'Leader',
      cost: 115,
      xp: 61,
      stats: [4, 3, 3, 3, 3, 3, 3, 2, 8, 8, 7, 9],
      save: 5,
      primary: ['Savant', 'Shooting'],
      secondary: ['Combat', 'Cunning'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'The Prime is the gang Leader and may buy House Van Saar gear at recruitment. During a campaign they may also receive gear from the Trading Post. Leaders and Champions choose one skill from a Primary set when added to the roster.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#van-saar-prime-leader'
    },
    {
      name: 'Van Saar Augmek',
      role: 'Champion',
      cost: 95,
      xp: 37,
      stats: [4, 3, 3, 3, 3, 2, 3, 2, 7, 7, 6, 8],
      save: 5,
      primary: ['Savant', 'Shooting'],
      secondary: ['Cunning'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'An Augmek is a dependable gunline Champion with the gang’s best generalist shooting access. It may buy House Van Saar equipment at recruitment and later Trading Post equipment. Choose one Primary skill on recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#van-saar-augmek-champion'
    },
    {
      name: 'Van Saar Archeotek',
      role: 'Champion, Loner',
      cost: 85,
      xp: 49,
      stats: [4, 4, 3, 3, 3, 2, 2, 1, 7, 8, 6, 8],
      save: 4,
      primary: ['Combat', 'Shooting'],
      secondary: ['Savant'],
      skills: [],
      equipment: [],
      rules: ['Loner'],
      freeSkill: true,
      guidance:
        'The Archeotek is a Loner Champion with a better armour save and close-combat access than an Augmek, at the cost of Initiative and Attacks. Only use its Leadership for Bottle checks when every friendly model on the battlefield is a Beast or a Loner. Choose one Primary skill on recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#van-saar-archeotek-champion-loner'
    },
    {
      name: 'Van Saar Tek',
      role: 'Ganger, Specialist',
      cost: 30,
      xp: 13,
      stats: [4, 4, 4, 3, 3, 1, 2, 1, 6, 6, 5, 7],
      save: 6,
      primary: ['Shooting'],
      secondary: ['Cunning', 'Savant'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The Tek is the efficient Specialist core of a Van Saar firing line. It can buy from the House list at recruitment and later receive House or Trading Post equipment. Keep it supported because its single Wound and 6+ save make exposed trades costly.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#van-saar-tek-ganger-specialist'
    },
    {
      name: 'Van Saar Neotek',
      role: 'Prospect',
      cost: 65,
      xp: 4,
      stats: [5, 5, 5, 3, 3, 1, 3, 1, 5, 6, 4, 6],
      save: 6,
      primary: ['Shooting'],
      secondary: ['Agility'],
      skills: ['Gunfighter'],
      equipment: ['Grav Cutter'],
      rules: [],
      freeSkill: false,
      guidance:
        'A Neotek is the mobile Prospect. Grav Cutter is included in its cost, and Gunfighter is its starting skill. It may buy further House gear at recruitment and House or Trading Post gear later. Its 5-inch Movement and Agility access make it useful for angles the slower gunline cannot cover.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#van-saar-neotek-prospect'
    },
    {
      name: 'Van Saar Subtek',
      role: 'Prospect',
      cost: 20,
      xp: 1,
      stats: [5, 5, 5, 3, 3, 1, 3, 1, 5, 5, 4, 6],
      save: 6,
      primary: ['Shooting'],
      secondary: ['Cunning'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The inexpensive Subtek is a fast Prospect and a strong route to more bodies in a shooting gang. It starts without free gear, can buy from the House list at recruitment and can later receive House or Trading Post equipment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#van-saar-subtek-prospect'
    },
    {
      name: 'Cyberachnid',
      role: 'Beast, Pet',
      cost: 90,
      xp: 13,
      stats: [6, 4, 5, 2, 2, 1, 5, 1, 6, 7, 6, 5],
      save: 6,
      primary: ['Combat'],
      secondary: ['Agility'],
      skills: ['Clamber'],
      equipment: ['Venomous bite', 'Web projector'],
      rules: ['Leash Range', 'Fear Inducing'],
      freeSkill: false,
      guidance:
        'The Cyberachnid is a fixed-loadout Pet and cannot buy or receive extra weapons or wargear. It has a 3-inch Leash range and is subject to the Fearsome condition. Clamber lets it exploit vertical routes, while the web projector and venomous bite give it close support value.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#cyberachnid-beast-pet'
    },
    {
      name: "Van Saar Ash Wastes 'Arachni-Rig'",
      role: 'Vehicle, Skimmer, Walker, Hybrid, Loner',
      cost: 275,
      xp: 25,
      stats: [5, 4, 4, 5, 4, 4, 3, 4, 7, 7, 6, 7],
      save: 4,
      primary: ['Brawn'],
      secondary: ['Shooting'],
      skills: [],
      equipment: ['Twin-linked heavy las carbine', 'Servo-arm array'],
      rules: ['Loner'],
      freeSkill: false,
      guidance:
        'The Arachni-Rig is a fixed-loadout Loner vehicle with Skimmer, Walker and Hybrid types. It may not buy additional wargear, but can take a rad gun (+35), plasma gun (+75), flamer (+70) or harpoon launcher (+80). Each selected option reduces Attacks by 1, so balance extra firepower against the Rig’s four starting Attacks.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#van-saar-ash-wastes-arachni-rig-skimmer-walker-hybrid-loner'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Las Experts',
      text: 'Increase the AP of all Las Weapons wielded by Van Saar models by 1. This applies to fighters, pets and vehicles when the weapon is a Las Weapon. Recheck the weapon profile after any equipment change.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Starting skills',
      text: 'When added to a Gang Roster, every Van Saar Leader and Champion may select one skill from one of that fighter’s Primary Skill Sets. This is a recruitment choice, separate from later advancements.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#gang-special-rules'
    },
    {
      section: 'Skills & tactics',
      title: 'Skill access',
      text: 'Prime: Savant and Shooting Primary, Combat and Cunning Secondary. Augmek: Savant and Shooting Primary, Cunning and Combat Secondary. Archeotek: Combat and Shooting Primary, Savant Secondary. Tek: Shooting Primary, Cunning and Savant Secondary. Neotek: Shooting Primary, Agility Secondary. Subtek: Shooting Primary, Cunning Secondary. Arachni-Rig: Brawn Primary, Shooting Secondary. Cyberachnid: Combat Primary, Agility Secondary.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#gang-special-rules'
    },
    {
      section: 'Armoury',
      title: 'House equipment',
      text: 'The House list covers las and combi-pistol options, las weapons, radiation weapons, esoteric melee and ranged tools, shields, Augurspex, Refraction Cloaks, Servo-Medicae and Vox Arrays. Prices and availability are edition-specific; use the linked N26 equipment list when purchasing.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Arachni-Rig options',
      text: 'The Rig begins with a twin-linked heavy las carbine and servo-arm array. It may take rad gun, plasma gun, flamer or harpoon launcher options at the listed credits. Every option selected reduces its Attacks characteristic by 1, and no other weapons or wargear may be added.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#van-saar-ash-wastes-arachni-rig-skimmer-walker-hybrid-loner'
    },
    {
      section: 'Armoury',
      title: 'Fixed pet loadout',
      text: 'Cyberachnids are armed with a venomous bite and web projector and may not purchase or be equipped with additional weapons or wargear. Their 3-inch Leash range must be respected when using a Pet.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/#cyberachnid-beast-pet'
    },
    {
      section: 'Campaign',
      title: 'Recruitment and later gear',
      text: 'The Prime, Augmek, Archeotek and Tek may purchase from the House list when added and may later receive House or Trading Post equipment. Neoteks and Subteks follow the same purchase pattern. Cyberachnid and Arachni-Rig entries have fixed restrictions described in their profiles.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-van-saar/'
    },
    {
      section: 'Lore',
      title: 'House Van Saar',
      text: 'Van Saar’s advanced technology and failing STC-derived suits make them powerful but dependent on precision and maintenance. In play, their accurate shooting and Las Experts rule reward controlled lanes, while low Toughness and small saves punish reckless exposure.',
      url: 'https://necromunda.com/setting/'
    }
  ]
} satisfies GangGuide;
