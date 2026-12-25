import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'free-ogryns',
  house: 'Free Ogryns',
  book: 'Gangs of the Outlands (2026)',
  overview:
    'Free Ogryn gangs are small, exceptionally tough crews of escaped labourers and pit fighters. Their high Strength and Toughness make every model a close-range threat, while poor Initiative and limited model count make positioning and protection important.',
  sources: [
    {
      title: 'NecroRAW N26 · Free Ogryn Gang List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/'
    },
    {
      title: 'NecroRAW N26 · Free Ogryn Equipment List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/equipment-list'
    },
    {
      title: 'Warhammer Community · Gangs of the Outlands',
      url: 'https://www.warhammer-community.com/en-gb/articles/nl75icdx/saturday-pre-orders-gang-warfare-erupts-in-the-underhive/'
    }
  ],
  lists: [
    {
      name: 'Free Ogryn Gang',
      description:
        'The standard Free Ogryn list. The Overboss is the required Leader. Underbosses and Stevedores provide the main bodies, while Lobos are inexpensive Prospects. Leaders and Champions gain Juggernaut and choose a starting skill from a Primary set.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/',
      limits: {
        'Ogryn Overboss': '',
        'Ogryn Underboss': '',
        'Stevedore Ogryn': '',
        'Lobo Ogryn': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Ogryn Overboss',
      role: 'Leader',
      cost: 180,
      xp: 61,
      stats: [5, 3, 5, 5, 5, 3, 4, 3, 8, 9, 7, 6],
      save: 5,
      primary: ['Brawn', 'Combat'],
      secondary: ['Savant'],
      skills: ['Juggernaut'],
      equipment: [],
      rules: ['Juggernaut'],
      freeSkill: true,
      guidance:
        'The required Leader buys weapons and wargear from the Free Ogryn Equipment List at recruitment and may later buy from that list and the Trading Post. It may never receive additional Augmetic Weapons during a campaign. Any Augmetic Weapons equipped must stay on every Model Card and cannot be discarded. Choose one skill from Brawn or Combat on recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/#ogryn-overboss-leader'
    },
    {
      name: 'Ogryn Underboss',
      role: 'Champion',
      cost: 155,
      xp: 37,
      stats: [5, 3, 5, 5, 5, 3, 3, 2, 7, 8, 6, 5],
      save: 5,
      primary: ['Brawn'],
      secondary: ['Combat', 'Savant'],
      skills: ['Juggernaut'],
      equipment: [],
      rules: ['Juggernaut'],
      freeSkill: true,
      guidance:
        'A durable Champion with Brawn Primary access and Combat or Savant as Secondary. It follows the same permanent Augmetic Weapon restriction as the Overboss, and chooses one Brawn skill when recruited.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/#ogryn-underboss-champion'
    },
    {
      name: 'Stevedore Ogryn',
      role: 'Specialist, Ganger',
      cost: 120,
      xp: 13,
      stats: [5, 4, 5, 5, 5, 2, 3, 2, 6, 7, 5, 5],
      save: 6,
      primary: ['Brawn'],
      secondary: ['Combat'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The gang’s specialist worker and main general-purpose body. It can buy Free Ogryn and Trading Post weapons and wargear during a campaign, but any Augmetic Weapons must be present on all Model Cards and can never be discarded or added later.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/#stevedore-ogryn-specialist-ganger'
    },
    {
      name: 'Lobo Ogryn',
      role: 'Prospect',
      cost: 100,
      xp: 1,
      stats: [4, 5, 6, 5, 5, 2, 2, 2, 4, 8, 4, 4],
      save: 6,
      primary: ['Brawn'],
      secondary: [],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'A low-cost Prospect with the slowest Movement and weakest mental profile in the list. It still brings Ogryn Strength and Toughness, and can buy from the Free Ogryn list and Trading Post subject to the permanent Augmetic Weapon restriction.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/#lobo-ogryn-prospect'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Immovable Brutes',
      text: 'Every Free Ogryn Leader and Champion gains the Juggernaut skill. This is granted by the gang list and does not use the fighter’s recruitment skill choice.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Starting skills',
      text: 'When added to a Gang Roster, the Overboss and Underboss each select one skill from a Primary Skill Set. The Overboss chooses from Brawn or Combat. The Underboss chooses from Brawn.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Augmetic Weapon permanence',
      text: 'No Free Ogryn can be given additional Augmetic Weapons during a campaign. Every Augmetic Weapon on a fighter must be included on all of its Model Cards and cannot be discarded. Record the choice carefully when building the model and roster.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/#ogryn-overboss-leader'
    },
    {
      section: 'Armoury',
      title: 'Augmetic ranged weapons',
      text: 'The Free Ogryn list has two distinctive ranged options. Las cutter is 2 inch short range, 4 inch long range, Strength 9, AP −2, Lethality 2, with Light and Single Shot. Storm welder reaches 8/16 inches at Strength 5 and has Rapid Fire (3), Shock (6+) and Unstable.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Augmetic close combat weapons',
      text: 'Arc welder is Engagement range, Strength +2, AP −3, Lethality 2 and Blaze (5+). Augmetic fist is Strength, Lethality 1 and Knockback (6+), while paired fists gain Paired (2). Heavy rock cutter is Strength +4, AP −4 and Lethality 2 with Heavy and Unwieldy. Heavy rock saw is Strength +3, AP −3, Lethality 2 with Damage (2), Heavy and Unwieldy.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Primitive and repurposed tools',
      text: 'The list also includes cleaver, axe, maul, two-handed axe and two-handed hammer. Spud-jacker is Engagement range, Strength +1, Lethality 1, with Concussive (6+), Knockback (6+) and Melee. Grenades, hazard or mesh armour, refractor fields, drop rigs, medicae kits, servo-harness and stimm-slug stash round out the wargear list.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/equipment-list'
    },
    {
      section: 'Skills & tactics',
      title: 'Skill access',
      text: 'Overboss uses Brawn and Combat as Primary with Savant Secondary. Underboss uses Brawn Primary with Combat and Savant Secondary. Stevedore uses Brawn Primary and Combat Secondary. Lobo uses Brawn Primary only. The gang therefore rewards durable melee builds, while Savant adds support options to its senior fighters.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/#gang-special-rules'
    },
    {
      section: 'Campaign',
      title: 'Building the crew over time',
      text: 'Buy additional Free Ogryn weapons and wargear or Trading Post items for eligible fighters during a campaign. Augmetic Weapons are the exception and must be fixed on the fighter’s Model Cards at recruitment. A small roster makes each recovery, equipment choice and injury especially consequential.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/#ogryn-overboss-leader'
    },
    {
      section: 'Lore',
      title: 'Free Ogryn identity',
      text: 'Free Ogryns are abhuman workers and fighters who have escaped the contracts and control of the hive. Their gang list focuses on a handful of powerful bodies carrying industrial augmetics and improvised tools into close combat.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/free-ogryns/'
    }
  ]
} satisfies GangGuide;
