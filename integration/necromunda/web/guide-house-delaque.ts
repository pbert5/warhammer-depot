import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'house-delaque',
  house: 'House Delaque',
  book: 'Gangs of the Underhive (2026)',
  overview:
    'House Delaque is the House of Shadow, built around information, hidden deployment and psychic manipulation. Keep fighters close enough to form a Psychoteric Choir, then use stealth, precision and wyrd powers to choose where the enemy can act.',
  sources: [
    {
      title: 'NecroRAW N26 · House Delaque Gang List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/'
    },
    {
      title: 'NecroRAW N26 · House Delaque Equipment List and Psychoteric Whispers',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/equipment-list'
    },
    {
      title: 'Warhammer Community · The Delaque are so sneaky',
      url: 'https://www.warhammer-community.com/en-gb/articles/hNbnUPMH/the-delaque-are-so-sneaky-youll-wonder-if-they-were-ever-there-at-all/'
    },
    {
      title: 'Warhammer Community · House of Shadow',
      url: 'https://www.warhammer-community.com/en-gb/articles/rrIVZxzy/house-of-shadow-sheds-new-light-on-the-delaque-but-dont-believe-everything-you-read/'
    }
  ],
  lists: [
    {
      name: 'House Delaque Gang',
      description:
        'The standard House list combines a Master of Shadow, Phantom, Nacht-Ghul, Ghosts and Prospects with optional Piscean and Spektor pets. The Delaque Equipment List supplies the gang-specific weapons and wargear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/',
      limits: {
        'Delaque Master of Shadow': '',
        'Delaque Phantom': '',
        'Delaque Nacht-Ghul': '',
        'Delaque Ghost': '',
        'Delaque Psy-Gheist': '',
        'Delaque Shadow': '',
        'Piscean Spektor': '',
        'Cephalopod Spektor': '',
        'Psychoteric Wyrm': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Delaque Master of Shadow',
      role: 'Leader',
      cost: 140,
      xp: 61,
      stats: [5, 3, 3, 3, 3, 3, 4, 3, 8, 8, 9, 8],
      save: 5,
      primary: ['Cunning', 'Savant'],
      secondary: ['Agility', 'Shooting'],
      skills: [],
      equipment: [],
      rules: ['Master of Whispers'],
      freeSkill: true,
      guidance:
        'The required leader may gain the Wyrd subtype and select one Psychoteric Whispers power for +35 credits when recruited. Otherwise they buy House Delaque gear and may later buy from that list and the Trading Post. Choose one Primary skill at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#delaque-master-of-shadow-leader'
    },
    {
      name: 'Delaque Phantom',
      role: 'Champion',
      cost: 100,
      xp: 37,
      stats: [5, 3, 3, 3, 3, 2, 4, 2, 7, 7, 8, 7],
      save: 5,
      primary: ['Cunning', 'Savant'],
      secondary: ['Agility'],
      skills: [],
      equipment: [],
      rules: ['Master of Whispers'],
      freeSkill: true,
      guidance:
        'A Phantom may gain the Wyrd subtype and one Psychoteric Whispers power for +35 credits at recruitment. It buys the Delaque list and later the Trading Post. Choose one Primary skill at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#delaque-phantom-champion'
    },
    {
      name: 'Delaque Nacht-Ghul',
      role: 'Champion, Loner',
      cost: 120,
      xp: 49,
      stats: [6, 3, 4, 4, 3, 2, 5, 3, 6, 8, 8, 7],
      save: 5,
      primary: ['Agility', 'Combat'],
      secondary: ['Cunning'],
      skills: [],
      equipment: [],
      rules: ['From the Shadows'],
      freeSkill: true,
      guidance:
        'From the Shadows lets this fighter be held back and deployed at the start of any round after the first, out of enemy line of sight and more than 9 inches from enemy fighters. They may buy Delaque gear and later Trading Post equipment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#delaque-nacht-ghul-champion-loner'
    },
    {
      name: 'Delaque Ghost',
      role: 'Ganger, Specialist',
      cost: 45,
      xp: 13,
      stats: [5, 4, 4, 3, 3, 1, 4, 1, 6, 6, 7, 6],
      save: 6,
      primary: ['Cunning'],
      secondary: ['Agility', 'Savant'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The core specialist has Cunning Primary and Savant Secondary. It buys from the House Delaque list at recruitment and may receive that gear or Trading Post items during a campaign.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#delaque-ghost-ganger-specialist'
    },
    {
      name: 'Delaque Psy-Gheist',
      role: 'Prospect, Wyrd',
      cost: 30,
      xp: 4,
      stats: [6, 5, 5, 3, 3, 1, 4, 1, 5, 6, 7, 5],
      save: 6,
      primary: ['Cunning'],
      secondary: ['Agility'],
      skills: [],
      equipment: [],
      rules: ['Whispers in the Dark'],
      freeSkill: false,
      guidance:
        'A Psy-Gheist selects one Psychoteric Whispers Wyrd Power when added to the roster. It buys House Delaque equipment and may later receive Trading Post gear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#delaque-psy-gheist-prospect-wyrd'
    },
    {
      name: 'Delaque Shadow',
      role: 'Prospect',
      cost: 25,
      xp: 1,
      stats: [6, 5, 5, 3, 3, 1, 4, 1, 5, 5, 6, 5],
      save: 6,
      primary: ['Cunning'],
      secondary: ['Agility'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'A fast, inexpensive Prospect with Cunning Primary. It buys from the House Delaque list and can receive Trading Post additions in a campaign.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#delaque-shadow-prospect'
    },
    {
      name: 'Piscean Spektor',
      role: 'Beast, Brute, Flying, Wyrd',
      cost: 250,
      xp: 25,
      stats: [5, 3, 5, 4, 4, 4, 4, 2, 6, 7, 7, 5],
      save: 5,
      primary: ['Brawn'],
      secondary: ['Combat'],
      skills: [],
      equipment: ['Psychomantic claws'],
      rules: ['Whispers in the Dark'],
      freeSkill: false,
      guidance:
        'This flying Wyrd Brute selects one Psychoteric Whispers power when recruited. Psychomantic claws are included. It cannot purchase or carry additional weapons or wargear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#piscean-spektor-beast-brute-flying-wyrd'
    },
    {
      name: 'Cephalopod Spektor',
      role: 'Beast, Flying, Pet',
      cost: 75,
      xp: 13,
      stats: [5, 4, 5, 2, 3, 1, 4, 1, 6, 7, 7, 7],
      save: 6,
      primary: ['Cunning'],
      secondary: ['Agility'],
      skills: [],
      equipment: ['Shock tendrils'],
      rules: ['Leash Range', 'Sensor Array'],
      freeSkill: false,
      guidance:
        'Its 3-inch Leash Range ties it to its owner. While within leash range, Sensor Array gives the owner an extra die on Intelligence checks and lets the owner discard one die. It cannot buy extra gear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#cephalopod-spektor-beast-flying-pet'
    },
    {
      name: 'Psychoteric Wyrm',
      role: 'Beast, Pet',
      cost: 50,
      xp: 13,
      stats: [6, 4, 6, 2, 3, 1, 3, 1, 5, 6, 7, 5],
      save: 6,
      primary: ['Agility'],
      secondary: ['Cunning'],
      skills: [],
      equipment: ['Ferocious jaws'],
      rules: ['Leash Range', 'Psychoteric Node', 'Burrowing'],
      freeSkill: false,
      guidance:
        'The Wyrm has a 12-inch leash. Psychoteric Node lets an owner channel a Psychoteric Power through an Active Wyrm within leash range, measuring line of sight and distance from the Wyrm. Burrowing permits movement beneath impassable terrain, but it cannot end there. No additional gear is allowed.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#psychoteric-wyrm-beast-pet'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Psychoteric Choir',
      text: 'A Delaque Fighter within 3 inches of two or more other friendly Delaque Fighters improves Leadership and Willpower by 1. Keep a small group together when resisting fear, nerve and psychic effects, while sending Nacht-Ghuls or infiltrating pieces ahead.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Starting skills',
      text: 'Every Delaque Leader and Champion chooses one skill from one of its Primary Skill Sets when added to the roster. The free choice is separate from the ordinary advancement sequence.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Wyrd recruitment',
      text: 'Master of Shadow and Phantom may each gain the Wyrd subtype and choose one Psychoteric Whispers power for 35 credits. Psy-Gheists and Piscean Spektors choose one Psychoteric Whispers power when recruited.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#delaque-master-of-shadow-leader'
    },
    {
      section: 'Gang rules',
      title: 'From the Shadows',
      text: 'A Nacht-Ghul may wait off the table, then deploy at the start of any round after round one, before Priority, anywhere not in enemy line of sight and more than 9 inches from enemy Fighters. Resolve simultaneous deployments with a roll-off.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/#delaque-nacht-ghul-champion-loner'
    },
    {
      section: 'Armoury',
      title: 'House Delaque equipment',
      text: 'The gang list includes esoteric weapons, natural weapons, web weapons and personal equipment such as the Psychomancer’s Harness. Check the linked N26 list for credits, availability, ranges and weapon traits before buying. Full prices are kept on the equipment reference.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'No extra gear for creatures',
      text: 'Piscean Spektor, Cephalopod Spektor and Psychoteric Wyrm have fixed included weapons and may not purchase or carry additional weapons or wargear. Their special rules are the meaningful build choices.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/'
    },
    {
      section: 'Skills & tactics',
      title: 'Psychoteric Whispers',
      text: 'Terrible Truths (Single) gives a visible enemy within 6 inches a Willpower test or Insanity. Psychotic Lure (Single) forces a Ready enemy within 6 inches to activate next without Group Activation. Deceitful Thoughts (Double) makes a failed-Willpower enemy within 6 inches move up to its Movement under your control, without pushing it into harmful terrain. Cacophony of Silence (Single, maintained) makes enemies within 6 inches re-roll successful ranged hits. A Perfect Void (Free, maintained) counts the Wyrd as always in cover and at Long Range to enemies within 10 inches. Eternal Slumber (Single) takes a Seriously Injured enemy within 3 inches Out of Action.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/equipment-list#psychoteric-whispers'
    },
    {
      section: 'Campaign',
      title: 'Psy-Gheist advancement',
      text: 'Psychoteric Whispers is available as an Advancement to Delaque Fighters with the Wyrd subtype as though it were a Primary Skill Set. Keep the power name recorded with the fighter and apply the maintained-effect rules when a power says it is continuous.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-delaque/equipment-list#psychoteric-whispers'
    },
    {
      section: 'Lore',
      title: 'House of Shadow',
      text: 'Delaque agents trade secrets across the hive and cultivate a reputation for espionage, hidden motives and unsettling psychic phenomena. Their list rewards information control, close formations and attacks from unexpected positions.',
      url: 'https://www.warhammer-community.com/en-gb/articles/hNbnUPMH/the-delaque-are-so-sneaky-youll-wonder-if-they-were-ever-there-at-all/'
    }
  ]
} satisfies GangGuide;
