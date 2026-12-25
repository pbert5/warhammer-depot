import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'ironhead-squats',
  house: 'Ironhead Squat Prospectors',
  book: 'Gangs of the Outlands (2026)',
  overview:
    'Ironhead Squat prospectors are compact, resilient mining crews. Their exo-suits, Techmites and tracked Skalvian Explorator make them a slow but exceptionally durable force with a clear split between ordinary mining kit and powered exo weaponry.',
  sources: [
    {
      title: 'NecroRAW N26 Ironhead Squat Prospectors list (Gangs of the Outlands, pp. 86–90)',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/'
    },
    {
      title: 'Games Workshop, Gangs of the Outlands preview',
      url: 'https://www.warhammer-community.com/en-gb/articles/nl75icdx/saturday-pre-orders-gang-warfare-erupts-in-the-underhive/'
    }
  ],
  lists: [
    {
      name: 'Ironhead Squat Prospectors',
      description:
        'The complete prospecting crew list. Leaders and Champions choose a starting skill from a Primary set. Exo fighters are restricted to the Exo Weapons and Power Pack sections; ordinary fighters cannot take Exo Weapons.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/',
      limits: {
        'Ironhead Squat Charter Master': '',
        'Ironhead Squat Drill Master': '',
        'Ironhead Squat Exo Master': '',
        'Ironhead Squat Drill-Kyn': '',
        'Ironhead Squat Exo-Kyn': '',
        'Ironhead Squat Digger': '',
        'Ironhead Squat Vartijan Exo-Driller': '',
        'Techmite Exovator': '',
        'Techmite Oculi': '',
        'Ironhead Squat Skalvian Explorator': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Ironhead Squat Charter Master',
      role: 'Leader',
      cost: 130,
      xp: 61,
      stats: [4, 3, 3, 3, 4, 3, 2, 3, 8, 8, 8, 7],
      save: 5,
      primary: ['Savant', 'Shooting'],
      secondary: ['Brawn', 'Combat'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'The only required Leader. May buy ordinary Ironhead Squat weapons and wargear and Trading Post additions, but cannot choose Exo Weapons. Pick one skill from Shooting or Savant when recruited.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#ironhead-squat-charter-master-leader'
    },
    {
      name: 'Ironhead Squat Drill Master',
      role: 'Champion',
      cost: 90,
      xp: 37,
      stats: [4, 4, 3, 3, 4, 2, 2, 2, 7, 7, 7, 6],
      save: 5,
      primary: ['Brawn', 'Shooting'],
      secondary: ['Savant'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'A generalist Champion for the mining crew. May buy ordinary list and Trading Post equipment, but never Exo Weapons. Choose one Brawn or Shooting skill at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#ironhead-squat-drill-master-champion'
    },
    {
      name: 'Ironhead Squat Exo Master',
      role: 'Champion',
      cost: 105,
      xp: 49,
      stats: [4, 3, 4, 3, 4, 2, 2, 2, 8, 7, 7, 7],
      save: 4,
      primary: ['Brawn', 'Combat'],
      secondary: ['Savant'],
      skills: [],
      equipment: ['Exo-suit'],
      rules: [],
      freeSkill: true,
      guidance:
        'A powered Champion. The exo-suit is included. This fighter may select only from Exo Weapons and Power Pack sections of the Ironhead Squat list and Trading Post. Choose one Brawn or Combat skill at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#ironhead-squat-exo-master-champion'
    },
    {
      name: 'Ironhead Squat Drill-Kyn',
      role: 'Ganger, Specialist',
      cost: 45,
      xp: 13,
      stats: [4, 4, 4, 3, 4, 1, 2, 1, 6, 7, 7, 6],
      save: 6,
      primary: ['Shooting'],
      secondary: ['Brawn', 'Combat'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The standard specialist and a reliable place for ranged mining weapons. It uses ordinary list and Trading Post equipment, with Exo Weapons barred.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#ironhead-squat-drill-kyn-ganger-specialist'
    },
    {
      name: 'Ironhead Squat Exo-Kyn',
      role: 'Prospect',
      cost: 40,
      xp: 4,
      stats: [4, 5, 5, 3, 4, 1, 3, 1, 5, 6, 5, 5],
      save: 5,
      primary: ['Brawn'],
      secondary: ['Combat'],
      skills: ['Nerves of Steel'],
      equipment: ['Exo-suit'],
      rules: [],
      freeSkill: false,
      guidance:
        'A young exo-suit fighter with Nerves of Steel. It may buy only from Power Pack and Exo Weapons sections of the gang list and Trading Post. The suit is included in its cost.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#ironhead-squat-exo-kyn-prospect'
    },
    {
      name: 'Ironhead Squat Digger',
      role: 'Prospect',
      cost: 30,
      xp: 1,
      stats: [5, 5, 5, 3, 4, 1, 3, 1, 5, 6, 5, 5],
      save: 6,
      primary: ['Shooting'],
      secondary: ['Brawn'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The inexpensive prospect and fastest Squat on foot. It can buy ordinary list and Trading Post equipment, but cannot take Exo Weapons.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#ironhead-squat-digger-prospect'
    },
    {
      name: 'Ironhead Squat Vartijan Exo-Driller',
      role: 'Brute',
      cost: 280,
      xp: 25,
      stats: [4, 3, 3, 4, 5, 3, 3, 2, 7, 7, 6, 6],
      save: 4,
      primary: ['Brawn', 'Combat'],
      secondary: ['Shooting'],
      skills: ['Bulging Biceps'],
      equipment: ['Power fist', 'Heavy flamer', 'Seismic crusher'],
      rules: ['Sensor Suite'],
      freeSkill: false,
      guidance:
        'A heavily armed Brute with an exo-suit built in. Sensor Suite treats Visibility as 3 inches higher. It cannot buy more equipment. Replace the heavy flamer with a heavy bolter for +10 credits when recruited.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#ironhead-squat-vartijan-exo-driller-brute'
    },
    {
      name: 'Techmite Exovator',
      role: 'Beast, Pet',
      cost: 45,
      xp: 13,
      stats: [4, 4, 4, 2, 3, 1, 3, 1, 6, 7, 6, 5],
      save: 6,
      primary: ['Shooting'],
      secondary: ['Cunning'],
      skills: [],
      equipment: [],
      rules: ['Leash Range', 'Bi-arm'],
      freeSkill: false,
      guidance:
        'A mining automaton pet with a 3-inch Leash Range. Bi-arm permits at most two weapons. It may purchase only Power Pack weapons from the gang list or Trading Post.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#techmite-exovator-beast-pet'
    },
    {
      name: 'Techmite Oculi',
      role: 'Beast, Flying, Pet',
      cost: 50,
      xp: 13,
      stats: [7, 5, 5, 2, 3, 1, 3, 1, 6, 7, 6, 5],
      save: 6,
      primary: ['Cunning'],
      secondary: ['Agility'],
      skills: [],
      equipment: ['Pincers'],
      rules: ['Leash Range', 'Target Paint'],
      freeSkill: false,
      guidance:
        'A flying scout with a 12-inch Leash Range. Target Paint makes its owner count as firing at short range for cover bonuses while an Oculi is within 6 inches of an enemy. It cannot buy additional equipment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#techmite-oculi-beast-flying-pet'
    },
    {
      name: 'Ironhead Squat Skalvian Explorator',
      role: 'Vehicle, Tracked',
      cost: 560,
      xp: 13,
      stats: [6, 5, 4, 7, 8, 5, 3, 3, 7, 7, 7, 7],
      save: 3,
      primary: ['Brawn'],
      secondary: ['Shooting'],
      skills: [],
      equipment: ['Skalvian flamer', 'Skalvian heavy stubber', 'Ironhead claw', 'Skalvian hull'],
      rules: [],
      freeSkill: false,
      guidance:
        'The gang vehicle is supplied with its full profile and cannot purchase or receive additional weapons or wargear. It brings high Toughness and multiple integrated weapons at a substantial cost.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#ironhead-squat-skalvian-explorator-tracked'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Dauntless',
      text: 'Ironhead Squats do not make Nerve checks when a friendly Fighter goes Out of Action within 3 inches. Keep the crew close to objectives so casualties do not cause a sudden bottle test.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Starting skills',
      text: 'Every Ironhead Squat Leader and Champion selects one skill from one of its listed Primary Skill Sets when added to the Gang Roster. This is an actual starting choice and should be recorded with the fighter.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#gang-special-rules'
    },
    {
      section: 'Armoury',
      title: 'Exo-suit access',
      text: 'Exo Master and Exo-Kyn have the suit built into their cost and may use only Power Pack and Exo Weapons sections. Charter Master, Drill Master and Drill-Kyn cannot select Exo Weapons. Keep these restrictions visible while editing equipment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#fighters'
    },
    {
      section: 'Armoury',
      title: 'Vartijan Exo-Driller',
      text: 'The Vartijan carries a power fist, heavy flamer and seismic crusher. Its heavy flamer can be exchanged for a heavy bolter for 10 credits. Sensor Suite raises the effective Visibility distance by 3 inches.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#ironhead-squat-vartijan-exo-driller-brute'
    },
    {
      section: 'Armoury',
      title: 'Techmites',
      text: 'Exovator is a 3-inch-leash, two-weapon mining pet. Oculi is a 12-inch-leash flying spotter. Oculi’s Target Paint improves its owner’s cover calculation while it is within 6 inches of an enemy, and Oculi has no equipment choices beyond its pincers.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#techmite-oculi-beast-flying-pet'
    },
    {
      section: 'Armoury',
      title: 'Skalvian Explorator',
      text: 'The tracked vehicle has a fixed loadout of Skalvian flamer, Skalvian heavy stubber, Ironhead claw and Skalvian hull. It cannot buy or receive additional weapons or wargear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#ironhead-squat-skalvian-explorator-tracked'
    },
    {
      section: 'Skills & tactics',
      title: 'Skill access',
      text: 'Charter Master uses Shooting and Savant as Primary, with Brawn and Combat Secondary. Drill Master uses Brawn and Shooting Primary, Savant Secondary. Exo Master uses Brawn and Combat Primary, Savant Secondary. Drill-Kyn is primarily Shooting. Exo-Kyn is primarily Brawn. Digger is primarily Shooting. Vartijan is primarily Brawn and Combat. Techmites and vehicle have narrower access shown on their profiles.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#gang-special-rules'
    },
    {
      section: 'Campaign',
      title: 'Equipment over a campaign',
      text: 'Fighters who can buy from the Ironhead Squat Equipment List may receive additional weapons and wargear during the campaign from that list and the Trading Post, subject to their Exo or ordinary access restriction. The Vartijan, Oculi and Explorator have fixed or bounded loadouts.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/#fighters'
    },
    {
      section: 'Lore',
      title: 'Prospector identity',
      text: 'The gang combines mining crews, exo-suit specialists, autonomous Techmites and a tracked exploration vehicle. The profile split rewards protecting the crew’s specialists while the vehicle and exo fighters absorb pressure.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ironhead-squats/'
    }
  ]
} satisfies GangGuide;
