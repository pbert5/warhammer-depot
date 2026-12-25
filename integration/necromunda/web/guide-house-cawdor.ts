import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'house-cawdor',
  house: 'House Cawdor',
  book: 'Gangs of the Underhive (2026)',
  overview:
    'Cawdor scavengers turn cheap bodies, improvised polearms and religious fervour into a flexible horde. At founding choose the Pious or Fanatic path, then keep the two subtypes balanced while the gang floods objectives and burns out threats.',
  sources: [
    {
      title: 'NecroRAW N26 · House Cawdor gang list',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/'
    },
    {
      title: 'NecroRAW N26 · Cawdor and Redemptionist equipment',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/equipment-list'
    },
    {
      title: 'Warhammer Community · the new Necromunda edition',
      url: 'https://www.warhammer-community.com/en-gb/articles/ek1kn9kh/sunday-preview-the-new-edition-of-necromunda-emerges-from-the-underhive/'
    }
  ],
  lists: [
    {
      name: 'House Cawdor',
      description:
        'Declare a path at founding. The leader must follow that path, but both Pious and Fanatic fighters can join within the chosen ratio.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/',
      limits: {
        'Cawdor Word-Keeper': '',
        'Cawdor Firebrand': '',
        'Cawdor Brethren': '',
        'Cawdor Way-Brethren': '',
        'Cawdor Bonepicker': '',
        'Cawdor Stig-Shambler': '',
        'Redemptionist Priest': '',
        'Redemptionist Deacon': '',
        'Redemptionist Brethren': '',
        'Redemptionist Zealot': '',
        'Sheen Bird': ''
      }
    },
    {
      name: 'Path of the Pious',
      description:
        'The Word-Keeper must lead. Fanatics may not outnumber Pious fighters, and the starting crew may include one additional Prospect.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/',
      limits: {
        'Cawdor Word-Keeper': '',
        'Cawdor Firebrand': '',
        'Cawdor Brethren': '',
        'Cawdor Way-Brethren': '',
        'Cawdor Bonepicker': '',
        'Cawdor Stig-Shambler': '',
        'Redemptionist Deacon': '',
        'Redemptionist Brethren': '',
        'Redemptionist Zealot': '',
        'Sheen Bird': ''
      }
    },
    {
      name: 'Path of the Fanatic',
      description:
        'The Redemptionist Priest must lead. Pious fighters may not outnumber Fanatics, and the gang may re-roll Bottle checks of a natural 11 or 12.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/',
      limits: {
        'Cawdor Firebrand': '',
        'Cawdor Brethren': '',
        'Cawdor Way-Brethren': '',
        'Cawdor Bonepicker': '',
        'Cawdor Stig-Shambler': '',
        'Redemptionist Priest': '',
        'Redemptionist Deacon': '',
        'Redemptionist Brethren': '',
        'Redemptionist Zealot': '',
        'Sheen Bird': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Cawdor Word-Keeper',
      role: 'Leader, Pious',
      cost: 115,
      xp: 61,
      stats: [5, 3, 3, 3, 3, 3, 3, 2, 6, 8, 8, 7],
      save: 5,
      primary: ['Brawn', 'Savant'],
      secondary: ['Combat', 'Shooting'],
      skills: [],
      equipment: [],
      rules: ['Pious'],
      freeSkill: true,
      guidance:
        'Path of the Pious leader. Choose one skill from Combat or Cunning when recruited. It can buy Cawdor-list equipment and later Trading Post gear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#cawdor-word-keeper-leader-pious'
    },
    {
      name: 'Cawdor Firebrand',
      role: 'Champion, Pious',
      cost: 95,
      xp: 37,
      stats: [5, 3, 3, 3, 3, 2, 3, 2, 7, 7, 6, 7],
      save: 5,
      primary: ['Brawn', 'Combat'],
      secondary: ['Savant'],
      skills: [],
      equipment: [],
      rules: ['Pious'],
      freeSkill: true,
      guidance:
        'A mobile Pious Champion. Pick one Agility or Brawn skill on recruitment and use the Cawdor list, then the Trading Post during the campaign.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#cawdor-firebrand-champion-pious'
    },
    {
      name: 'Cawdor Brethren',
      role: 'Ganger, Pious, Specialist',
      cost: 40,
      xp: 13,
      stats: [5, 4, 4, 3, 3, 1, 3, 1, 6, 6, 6, 6],
      save: 6,
      primary: ['Combat'],
      secondary: ['Agility', 'Brawn'],
      skills: [],
      equipment: [],
      rules: ['Pious'],
      freeSkill: false,
      guidance:
        'The standard Pious ganger and specialist. Combat is Primary, with Agility and Brawn Secondary.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#cawdor-brethren-ganger-pious-specialist'
    },
    {
      name: 'Cawdor Way-Brethren',
      role: 'Pious, Prospect',
      cost: 65,
      xp: 4,
      stats: [6, 5, 5, 3, 3, 1, 4, 1, 5, 6, 6, 5],
      save: 6,
      primary: ['Agility'],
      secondary: ['Combat'],
      skills: ['Dodge'],
      equipment: ['Ridge Walker'],
      rules: ['Pious'],
      freeSkill: false,
      guidance:
        'Fast Pious Prospect with Dodge and a Ridge Walker included in its cost. It may buy additional Cawdor or Trading Post gear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#cawdor-way-brethren-pious-prospect'
    },
    {
      name: 'Cawdor Bonepicker',
      role: 'Pious, Prospect',
      cost: 20,
      xp: 1,
      stats: [6, 5, 5, 3, 3, 1, 4, 1, 5, 5, 5, 5],
      save: 6,
      primary: ['Combat'],
      secondary: ['Agility'],
      skills: [],
      equipment: [],
      rules: ['Pious'],
      freeSkill: false,
      guidance:
        'An inexpensive Pious body for numbers and objectives. Combat is Primary and Agility Secondary.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#cawdor-bonepicker-pious-prospect'
    },
    {
      name: 'Cawdor Stig-Shambler',
      role: 'Brute, Loner, Pious',
      cost: 240,
      xp: 25,
      stats: [4, 4, 4, 5, 4, 4, 3, 2, 6, 6, 6, 5],
      save: 6,
      primary: ['Brawn'],
      secondary: ['Shooting'],
      skills: ['Bulging Biceps'],
      equipment: ['Heavy club', 'Heavy flamer'],
      rules: ['Loner', 'Pious'],
      freeSkill: false,
      guidance:
        'A fixed-loadout Brute with Bulging Biceps. It may replace its heavy flamer with a twin-linked heavy stubber for 10 credits when recruited, and cannot buy other gear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#cawdor-stig-shambler-brute-loner-pious'
    },
    {
      name: 'Redemptionist Priest',
      role: 'Fanatic, Leader',
      cost: 130,
      xp: 61,
      stats: [5, 3, 3, 3, 3, 3, 3, 3, 7, 7, 9, 7],
      save: 5,
      primary: ['Combat', 'Savant'],
      secondary: ['Brawn', 'Cunning'],
      skills: [],
      equipment: [],
      rules: ['Fanatic'],
      freeSkill: true,
      guidance:
        'Path of the Fanatic leader. Choose one Combat or Cunning skill at recruitment. Its equipment comes from the Redemptionist list, with Trading Post additions later.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#redemptionist-priest-fanatic-leader'
    },
    {
      name: 'Redemptionist Deacon',
      role: 'Champion, Fanatic',
      cost: 100,
      xp: 37,
      stats: [5, 3, 3, 3, 3, 2, 3, 2, 7, 7, 8, 6],
      save: 5,
      primary: ['Combat', 'Shooting'],
      secondary: ['Savant'],
      skills: [],
      equipment: [],
      rules: ['Fanatic'],
      freeSkill: true,
      guidance:
        'Fanatic Champion with Brawn Primary and Combat or Shooting Secondary. Choose one Brawn skill when recruited.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#redemptionist-deacon-champion-fanatic'
    },
    {
      name: 'Redemptionist Brethren',
      role: 'Fanatic, Ganger, Specialist',
      cost: 40,
      xp: 13,
      stats: [5, 4, 4, 3, 3, 1, 3, 1, 6, 7, 7, 5],
      save: 6,
      primary: ['Combat'],
      secondary: ['Cunning', 'Shooting'],
      skills: [],
      equipment: [],
      rules: ['Fanatic'],
      freeSkill: false,
      guidance:
        'Fanatic specialist with Combat Primary and Cunning or Shooting Secondary. Use the Redemptionist list for recruitment and later Trading Post purchases.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#redemptionist-brethren-fanatic-ganger-specialist'
    },
    {
      name: 'Redemptionist Zealot',
      role: 'Fanatic, Prospect',
      cost: 35,
      xp: 1,
      stats: [6, 5, 5, 3, 3, 1, 4, 2, 5, 6, 5, 5],
      save: 6,
      primary: ['Agility'],
      secondary: ['Combat'],
      skills: [],
      equipment: [],
      rules: ['Fanatic'],
      freeSkill: false,
      guidance: 'Fast Fanatic Prospect with two Attacks. Agility is Primary and Combat Secondary.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#redemptionist-zealot-fanatic-prospect'
    },
    {
      name: 'Sheen Bird',
      role: 'Beast, Flying, Pet',
      cost: 75,
      xp: 13,
      stats: [7, 3, 6, 2, 3, 1, 5, 2, 6, 6, 6, 4],
      save: 6,
      primary: ['Agility'],
      secondary: ['Combat'],
      skills: [],
      equipment: ['Beak & talons'],
      rules: ['Leash Range', 'Frenzied'],
      freeSkill: false,
      guidance:
        'Flying pet with a 6-inch Leash Range. Frenzied applies the Frenzy condition. It cannot buy or carry extra weapons or wargear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#sheen-bird-beast-flying-pet'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'House Divided',
      text: 'Declare Path of the Pious or Path of the Fanatic when founding the gang. The leader must have the matching subtype. If that leader dies, the opposing subtype cannot replace them.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Pious Warriors and Without Number',
      text: 'On the Pious path, Fanatics may not outnumber Pious fighters. At the end of Choose Crews, add one extra Prospect to the starting crew.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Fanatic Warriors and Fanatical',
      text: 'On the Fanatic path, Pious fighters may not outnumber Fanatics. A natural 11 or 12 on a Bottle check may be re-rolled.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Starting skills',
      text: 'Every Cawdor Leader and Champion selects one skill from one of its Primary Skill Sets when added to the roster.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#gang-special-rules'
    },
    {
      section: 'Armoury',
      title: 'Cawdor equipment',
      text: 'The House Cawdor list includes autoguns, heavy stubbers, long rifles, polearm combinations, chain glaives, lances, primitive axes and hammers, blasting charges and the Cawdor heavy crossbow. Check the linked N26 list for current credits, availability and weapon traits.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Redemptionist equipment',
      text: 'The Redemptionist list provides its own ranged and close-combat options, personal equipment and the Book of the Redemption. Redemptionist fighters use this list instead of the House Cawdor list, then may use the Trading Post during the campaign.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/equipment-list'
    },
    {
      section: 'Skills & tactics',
      title: 'Subtype skill access',
      text: 'Word-Keeper uses Combat and Cunning Primary. Firebrand uses Agility and Brawn Primary. Brethren uses Combat Primary. Way-Brethren uses Agility Primary. Redemptionist Priest uses Combat and Cunning Primary. Deacon uses Brawn Primary. Redemptionist Brethren uses Combat Primary. Zealot uses Agility Primary.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#gang-special-rules'
    },
    {
      section: 'Campaign',
      title: 'Prospects and pets',
      text: 'Way-Brethren’s Ridge Walker is included in its recruitment price. The Stig-Shambler has a fixed loadout and one flamer swap. Sheen Birds use a 6-inch leash and cannot be equipped, so keep their owner and nearby targets in mind.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/#sheen-bird-beast-flying-pet'
    },
    {
      section: 'Lore',
      title: 'The scavenger houses',
      text: 'Cawdor’s reclaimers survive by stripping the hive and preaching that every discarded object has a sacred use. The Redemptionist branch channels the same faith into openly militant fire-and-cleaver zealotry.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-cawdor/'
    }
  ]
} satisfies GangGuide;
