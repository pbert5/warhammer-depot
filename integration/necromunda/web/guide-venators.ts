import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'venators',
  house: 'Venators',
  book: 'Gangs of the Underhive (2026)',
  overview:
    'Venator gangs are independent bounty hunters. Each fighter is built around a Gang Legacy, letting the crew mix House, Ogryn, Squat, Ratling and Beastman profiles while drawing equipment from the chosen origin. Pick four skill sets and rank them before assigning fighters.',
  sources: [
    {
      title: 'NecroRAW N26 Venator Gang List (Gangs of the Underhive, pp. 97–101)',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/'
    },
    {
      title: 'Warhammer Community — Apocrypha: Bonedry and Broke',
      url: 'https://www.warhammer-community.com/en-gb/articles/ed9zjhng/apocrypha-necromunda-bonedry-and-broke/'
    },
    {
      title: 'Games Workshop Necromunda overview',
      url: 'https://www.warhammer-community.com/en-gb/articles/ek1kn9kh/sunday-preview-the-new-edition-of-necromunda-emerges-from-the-underhive/'
    }
  ],
  lists: [
    {
      name: 'Venator Gang',
      description:
        'Choose any four Skill Sets and rank them 1–4. A House Hunt Leader or Champion chooses one of the six Clan House legacies. Ogryn, Squat, Ratling and Beastman profiles use their matching legacy. Each fighter has one origin, but a gang may mix origins freely.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/',
      limits: {
        'House Hunt Leader · Profile 1': '',
        'House Hunt Leader · Profile 2': '',
        'House Hunt Leader · Profile 3': '',
        'House Hunt Leader · Profile 4': '',
        'Ogryn Hunt Leader': '',
        'Squat Hunt Leader': '',
        'Ratling Hunt Leader': '',
        'Beastman Hunt Leader': '',
        'House Hunt Champion · Profile 1': '',
        'House Hunt Champion · Profile 2': '',
        'House Hunt Champion · Profile 3': '',
        'House Hunt Champion · Profile 4': '',
        'Ogryn Hunt Champion': '',
        'Squat Hunt Champion': '',
        'Ratling Hunt Champion': '',
        'Beastman Hunt Champion': '',
        'House Hunter · Profile 1': '',
        'House Hunter · Profile 2': '',
        'House Hunter · Profile 3': '',
        'House Hunter · Profile 4': '',
        'Ogryn Hunter': '',
        'Squat Hunter': '',
        'Ratling Hunter': '',
        'Beastman Hunter': ''
      }
    }
  ],
  fighters: [
    {
      name: 'House Hunt Leader · Profile 1',
      role: 'Leader',
      cost: 130,
      xp: 61,
      stats: [5, 3, 3, 3, 3, 3, 4, 2, 9, 9, 8, 8],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Ranks 3 and 4'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: true,
      guidance:
        'Select Cawdor, Delaque, Escher, Goliath, Orlock or Van Saar Legacy. May buy Legacy and Trading Post gear up to combined TP 5 at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#house-hunt-leader-leader'
    },
    {
      name: 'House Hunt Leader · Profile 2',
      role: 'Leader',
      cost: 130,
      xp: 61,
      stats: [4, 3, 3, 3, 4, 3, 4, 2, 8, 8, 8, 8],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Ranks 3 and 4'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: true,
      guidance:
        'Select Cawdor, Delaque, Escher, Goliath, Orlock or Van Saar Legacy. May buy Legacy and Trading Post gear up to combined TP 5 at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#house-hunt-leader-leader'
    },
    {
      name: 'House Hunt Leader · Profile 3',
      role: 'Leader',
      cost: 130,
      xp: 61,
      stats: [4, 3, 3, 4, 3, 3, 5, 2, 8, 7, 8, 8],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Ranks 3 and 4'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: true,
      guidance:
        'Select Cawdor, Delaque, Escher, Goliath, Orlock or Van Saar Legacy. May buy Legacy and Trading Post gear up to combined TP 5 at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#house-hunt-leader-leader'
    },
    {
      name: 'House Hunt Leader · Profile 4',
      role: 'Leader',
      cost: 130,
      xp: 61,
      stats: [5, 3, 3, 3, 3, 3, 4, 3, 7, 8, 8, 7],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Ranks 3 and 4'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: true,
      guidance:
        'Select Cawdor, Delaque, Escher, Goliath, Orlock or Van Saar Legacy. May buy Legacy and Trading Post gear up to combined TP 5 at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#house-hunt-leader-leader'
    },
    {
      name: 'Ogryn Hunt Leader',
      role: 'Leader, Ogryn',
      cost: 180,
      xp: 61,
      stats: [5, 3, 5, 5, 5, 3, 4, 3, 6, 9, 5, 6],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Ranks 3 and 4'],
      skills: ['Juggernaut'],
      equipment: [],
      rules: ['Venator Gang Legacy', 'Juggernaut'],
      freeSkill: true,
      guidance:
        'Ogryn Legacy only. High Strength and Toughness make this the durable close-range leader. It has Juggernaut, and may buy Ogryn Legacy and Trading Post gear up to combined TP 5 at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#ogryn-hunt-leader-leader-ogryn'
    },
    {
      name: 'Squat Hunt Leader',
      role: 'Leader',
      cost: 125,
      xp: 61,
      stats: [4, 3, 3, 3, 4, 3, 2, 2, 9, 9, 9, 8],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Ranks 3 and 4'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: true,
      guidance:
        'Ironhead Squat Legacy only. Slow but resilient, with a strong Will and Intelligence profile. May buy Legacy and Trading Post gear up to combined TP 5 at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#squat-hunt-leader-leader'
    },
    {
      name: 'Ratling Hunt Leader',
      role: 'Leader, Ratling',
      cost: 105,
      xp: 61,
      stats: [6, 4, 3, 2, 2, 3, 5, 2, 8, 8, 8, 9],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Ranks 3 and 4'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy', 'Sniping', 'Sneaking'],
      freeSkill: true,
      guidance:
        'Ratling Legacy only. Fast and accurate, with Ratling Sniping and Sneaking. May buy Legacy and Trading Post gear up to combined TP 5 at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#ratling-hunt-leader-leader-ratling'
    },
    {
      name: 'Beastman Hunt Leader',
      role: 'Leader, Beastman',
      cost: 145,
      xp: 61,
      stats: [4, 3, 4, 4, 4, 3, 4, 3, 7, 9, 7, 7],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Ranks 3 and 4'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy', 'Feral Warriors'],
      freeSkill: true,
      guidance:
        'Beastman Legacy only. Feral Warriors gives +1 Attack while Injured. May buy Legacy and Trading Post gear up to combined TP 5 at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#beastman-hunt-leader-leader-beastman'
    },
    {
      name: 'House Hunt Champion · Profile 1',
      role: 'Champion',
      cost: 100,
      xp: 37,
      stats: [5, 3, 3, 3, 3, 2, 3, 2, 7, 7, 7, 7],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Rank 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: true,
      guidance:
        'Choose a Clan House Legacy. May buy Legacy and Trading Post gear up to combined TP 4.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#house-hunt-champion-champion'
    },
    {
      name: 'House Hunt Champion · Profile 2',
      role: 'Champion',
      cost: 100,
      xp: 37,
      stats: [5, 4, 3, 3, 4, 2, 2, 2, 7, 7, 7, 7],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Rank 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: true,
      guidance:
        'Choose a Clan House Legacy. May buy Legacy and Trading Post gear up to combined TP 4.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#house-hunt-champion-champion'
    },
    {
      name: 'House Hunt Champion · Profile 3',
      role: 'Champion',
      cost: 100,
      xp: 37,
      stats: [4, 4, 3, 3, 3, 2, 3, 2, 8, 7, 7, 8],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Rank 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: true,
      guidance:
        'Choose a Clan House Legacy. May buy Legacy and Trading Post gear up to combined TP 4.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#house-hunt-champion-champion'
    },
    {
      name: 'House Hunt Champion · Profile 4',
      role: 'Champion',
      cost: 100,
      xp: 37,
      stats: [5, 3, 4, 3, 3, 2, 3, 3, 6, 7, 6, 7],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Rank 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: true,
      guidance:
        'Choose a Clan House Legacy. May buy Legacy and Trading Post gear up to combined TP 4.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#house-hunt-champion-champion'
    },
    {
      name: 'Ogryn Hunt Champion',
      role: 'Champion, Ogryn',
      cost: 150,
      xp: 37,
      stats: [5, 3, 5, 5, 5, 3, 3, 2, 6, 7, 5, 5],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Rank 3'],
      skills: ['Juggernaut'],
      equipment: [],
      rules: ['Venator Gang Legacy', 'Juggernaut'],
      freeSkill: true,
      guidance:
        'Ogryn Legacy only. Juggernaut is automatic. May buy Legacy and Trading Post gear up to combined TP 4 at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#ogryn-hunt-champion-champion-ogryn'
    },
    {
      name: 'Squat Hunt Champion',
      role: 'Champion',
      cost: 110,
      xp: 37,
      stats: [4, 3, 3, 3, 4, 2, 2, 2, 8, 8, 8, 7],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Rank 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: true,
      guidance:
        'Ironhead Squat Legacy only. May buy Legacy and Trading Post gear up to combined TP 4 at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#squat-hunt-champion-champion'
    },
    {
      name: 'Ratling Hunt Champion',
      role: 'Champion, Ratling',
      cost: 75,
      xp: 37,
      stats: [6, 5, 3, 2, 2, 2, 4, 1, 7, 8, 7, 9],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Rank 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy', 'Sniping', 'Sneaking'],
      freeSkill: true,
      guidance:
        'Ratling Legacy only. Sniping and Sneaking apply to this fighter. May buy Legacy and Trading Post gear up to combined TP 4.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#ratling-hunt-champion-champion-ratling'
    },
    {
      name: 'Beastman Hunt Champion',
      role: 'Champion, Beastman',
      cost: 110,
      xp: 37,
      stats: [4, 3, 4, 4, 4, 2, 3, 2, 6, 8, 7, 6],
      save: 5,
      primary: ['Ranks 1 and 2'],
      secondary: ['Rank 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy', 'Feral Warriors'],
      freeSkill: true,
      guidance:
        'Beastman Legacy only. Feral Warriors adds an Attack while Injured. May buy Legacy and Trading Post gear up to combined TP 4.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#beastman-hunt-champion-champion-beastman'
    },
    {
      name: 'House Hunter · Profile 1',
      role: 'Ganger, Specialist',
      cost: 45,
      xp: 13,
      stats: [5, 4, 4, 3, 3, 1, 3, 1, 6, 7, 7, 6],
      save: 6,
      primary: ['Rank 1'],
      secondary: ['Ranks 2 and 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: false,
      guidance:
        'Choose a Clan House Legacy. May buy Legacy and Trading Post gear up to combined TP 3.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#house-hunter-ganger-specialist'
    },
    {
      name: 'House Hunter · Profile 2',
      role: 'Ganger, Specialist',
      cost: 45,
      xp: 13,
      stats: [4, 4, 4, 3, 4, 1, 2, 1, 6, 6, 6, 7],
      save: 6,
      primary: ['Rank 1'],
      secondary: ['Ranks 2 and 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: false,
      guidance:
        'Choose a Clan House Legacy. May buy Legacy and Trading Post gear up to combined TP 3.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#house-hunter-ganger-specialist'
    },
    {
      name: 'House Hunter · Profile 3',
      role: 'Ganger, Specialist',
      cost: 45,
      xp: 13,
      stats: [6, 4, 4, 3, 3, 1, 4, 1, 6, 6, 6, 6],
      save: 6,
      primary: ['Rank 1'],
      secondary: ['Ranks 2 and 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: false,
      guidance:
        'Choose a Clan House Legacy. May buy Legacy and Trading Post gear up to combined TP 3.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#house-hunter-ganger-specialist'
    },
    {
      name: 'House Hunter · Profile 4',
      role: 'Ganger, Specialist',
      cost: 45,
      xp: 13,
      stats: [4, 4, 5, 3, 3, 1, 3, 2, 6, 6, 6, 6],
      save: 6,
      primary: ['Rank 1'],
      secondary: ['Ranks 2 and 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: false,
      guidance:
        'Choose a Clan House Legacy. May buy Legacy and Trading Post gear up to combined TP 3.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#house-hunter-ganger-specialist'
    },
    {
      name: 'Ogryn Hunter',
      role: 'Ganger, Ogryn, Specialist',
      cost: 120,
      xp: 13,
      stats: [5, 4, 5, 5, 5, 2, 3, 2, 5, 7, 5, 5],
      save: 6,
      primary: ['Rank 1'],
      secondary: ['Ranks 2 and 3'],
      skills: ['Juggernaut'],
      equipment: [],
      rules: ['Venator Gang Legacy', 'Juggernaut'],
      freeSkill: false,
      guidance:
        'Ogryn Legacy only. Juggernaut is automatic. May buy Legacy and Trading Post gear up to combined TP 3.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#ogryn-hunter-ganger-ogryn-specialist'
    },
    {
      name: 'Squat Hunter',
      role: 'Ganger, Specialist',
      cost: 50,
      xp: 13,
      stats: [4, 4, 4, 3, 4, 1, 2, 1, 6, 6, 6, 7],
      save: 6,
      primary: ['Rank 1'],
      secondary: ['Ranks 2 and 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy'],
      freeSkill: false,
      guidance:
        'Ironhead Squat Legacy only. May buy Legacy and Trading Post gear up to combined TP 3.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#squat-hunter-ganger-specialist'
    },
    {
      name: 'Ratling Hunter',
      role: 'Ganger, Ratling, Specialist',
      cost: 25,
      xp: 13,
      stats: [5, 5, 4, 2, 2, 1, 4, 1, 6, 6, 6, 7],
      save: 6,
      primary: ['Rank 1'],
      secondary: ['Ranks 2 and 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy', 'Sniping', 'Sneaking'],
      freeSkill: false,
      guidance:
        'Ratling Legacy only. Sniping and Sneaking apply. May buy Legacy and Trading Post gear up to combined TP 3.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#ratling-hunter-ganger-ratling-specialist'
    },
    {
      name: 'Beastman Hunter',
      role: 'Beastman, Ganger, Specialist',
      cost: 65,
      xp: 13,
      stats: [4, 4, 4, 4, 4, 1, 3, 1, 5, 8, 6, 6],
      save: 6,
      primary: ['Rank 1'],
      secondary: ['Ranks 2 and 3'],
      skills: [],
      equipment: [],
      rules: ['Venator Gang Legacy', 'Feral Warriors'],
      freeSkill: false,
      guidance:
        'Beastman Legacy only. Feral Warriors adds an Attack while Injured. May buy Legacy and Trading Post gear up to combined TP 3.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#beastman-hunter-beastman-ganger-specialist'
    }
  ],
  topics: [
    {
      section: 'Skills & tactics',
      title: 'Ranking four skill sets',
      text: 'Choose four core skill sets when founding the gang. Put the most widely useful one first. Leaders and Champions use the first two as Primary, while Specialists use the first. The Leader has sets three and four as Secondary, Champions have set three and Specialists have sets two and three.'
    },
    {
      section: 'Gang rules',
      title: 'Claiming Bounties',
      text: 'During Receive Rewards, if the gang took at least three enemy Fighters Out of Action during the battle, add 20 credits to the Stash.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Starting skills and ranked access',
      text: 'Leaders and Champions each select one skill from a Primary Skill Set when added. Before creating the gang, choose any four Skill Sets from the Core Rulebook and rank them 1–4. Leaders use ranks 1 and 2 as Primary and 3 and 4 as Secondary. Champions use ranks 1 and 2 as Primary and rank 3 as Secondary. Specialists use rank 1 as Primary and ranks 2 and 3 as Secondary.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Ogryn subtype',
      text: 'Every Ogryn has Juggernaut in addition to other skills. Ogryn profiles use the Ogryn Gang Legacy and cannot buy additional weapons or wargear from that Legacy list during the Post-cycle Sequence.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#new-subtype-ogryn'
    },
    {
      section: 'Gang rules',
      title: 'Ratling subtype',
      text: 'Sniping lets a Ratling re-roll a natural 1 to hit when performing an Aimed Shot. Sneaking means it always counts as being in Long Range when working out the cover bonus.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#new-subtype-ratling'
    },
    {
      section: 'Gang rules',
      title: 'Beastman subtype',
      text: 'Feral Warriors increases a Beastman’s Attacks characteristic by 1 while that fighter is Injured.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#new-subtype-beastman'
    },
    {
      section: 'Armoury',
      title: 'Gang Legacies',
      text: 'A House Legacy grants the selected fighter that House equipment list. Venator Leaders and Champions may buy from their Legacy and the Trading Post up to a combined TP of 5 or 4 respectively at recruitment. Specialists have a combined TP limit of 3. They may receive additional Trading Post gear later, but cannot buy more from the Legacy list during Post-cycle Sequence. House Leaders and Champions may also buy associated Pets from their Legacy.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#gang-legacy'
    },
    {
      section: 'Campaign',
      title: 'Origin choices stay separate',
      text: 'There is no gang-wide requirement to share a Legacy. A Venator gang can mix Legacies, but each fighter can originate from only one. Record the origin beside the fighter so gear, Pets and skill access remain unambiguous.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/#gang-legacy'
    },
    {
      section: 'Lore',
      title: 'Bounty hunters of the Underhive',
      text: 'Venators are independent hunters who turn the varied peoples of Necromunda into a flexible crew. Clan, abhuman and Beastman origins give the list its broad equipment access and make the four ranked Skill Sets the key gang-building decision.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/venators/'
    }
  ]
} satisfies GangGuide;
