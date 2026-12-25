import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'outcasts',
  house: 'Outcasts',
  book: 'Gangs of the Outlands (2026)',
  overview:
    'Outcast gangs are built around a leader who has slipped free of the hive’s formal houses. Choose an Affiliation for the equipment and campaign identity, then an Archetype for the skill access. A leader can be a fast duellist, a mutant, a wyrd or even an elevated fighter from another publication with the Arbitrator’s agreement.',
  sources: [
    {
      title: 'NecroRAW N26 · Outcast Gang List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/'
    },
    {
      title: 'NecroRAW N26 · Outcast Equipment List and Mutations',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/equipment-list'
    },
    {
      title: 'Warhammer Community · Sunday Preview: the new edition of Necromunda',
      url: 'https://www.warhammer-community.com/en-gb/articles/ek1kn9kh/sunday-preview-the-new-edition-of-necromunda-emerges-from-the-underhive/'
    }
  ],
  lists: [
    {
      name: 'Outcast Gang',
      description:
        'The base list uses one Outcast Leader, Outcast Champions and Outcast Hive Scum. Every Champion requires three Hive Scum on the roster, so adding champions also commits the gang to a broad base of fighters.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/',
      limits: {
        'Outcast Leader · Profile 1': '',
        'Outcast Leader · Profile 2': '',
        'Outcast Leader · Profile 3': '',
        'Outcast Leader · Profile 4': '',
        'Outcast Champion': '',
        'Outcast Hive Scum': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Outcast Leader · Profile 1',
      role: 'Leader',
      cost: 135,
      xp: 61,
      stats: [7, 4, 3, 3, 3, 3, 4, 2, 9, 9, 8, 9],
      save: 5,
      primary: ['Combat', 'Savant'],
      secondary: ['Brawn', 'Cunning'],
      skills: [],
      equipment: [],
      rules: ['Affiliation & Archetype'],
      freeSkill: true,
      guidance:
        'Pick an Affiliation and an Archetype permanently. Leaders choose one skill from a Primary set on recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#outcast-leader-leader'
    },
    {
      name: 'Outcast Leader · Profile 2',
      role: 'Leader',
      cost: 135,
      xp: 61,
      stats: [6, 3, 3, 3, 3, 3, 4, 3, 8, 7, 7, 7],
      save: 5,
      primary: ['Combat', 'Savant'],
      secondary: ['Brawn', 'Cunning'],
      skills: [],
      equipment: [],
      rules: ['Affiliation & Archetype'],
      freeSkill: true,
      guidance:
        'Pick an Affiliation and an Archetype permanently. Leaders choose one skill from a Primary set on recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#outcast-leader-leader'
    },
    {
      name: 'Outcast Leader · Profile 3',
      role: 'Leader',
      cost: 135,
      xp: 61,
      stats: [5, 3, 4, 4, 3, 3, 3, 3, 8, 8, 9, 9],
      save: 5,
      primary: ['Combat', 'Savant'],
      secondary: ['Brawn', 'Cunning'],
      skills: [],
      equipment: [],
      rules: ['Affiliation & Archetype'],
      freeSkill: true,
      guidance:
        'Pick an Affiliation and an Archetype permanently. Leaders choose one skill from a Primary set on recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#outcast-leader-leader'
    },
    {
      name: 'Outcast Leader · Profile 4',
      role: 'Leader',
      cost: 135,
      xp: 61,
      stats: [4, 3, 4, 3, 4, 3, 2, 2, 8, 9, 8, 8],
      save: 4,
      primary: ['Combat', 'Savant'],
      secondary: ['Brawn', 'Cunning'],
      skills: [],
      equipment: [],
      rules: ['Affiliation & Archetype'],
      freeSkill: true,
      guidance:
        'Pick an Affiliation and an Archetype permanently. Leaders choose one skill from a Primary set on recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#outcast-leader-leader'
    },
    {
      name: 'Outcast Champion',
      role: 'Champion',
      cost: 95,
      xp: 37,
      stats: [5, 3, 3, 3, 3, 2, 3, 2, 7, 6, 7, 7],
      save: 5,
      primary: ['Brawn', 'Combat'],
      secondary: ['Savant'],
      skills: [],
      equipment: [],
      rules: ['Archetype'],
      freeSkill: true,
      guidance:
        'A Champion chooses an Archetype when added. It may differ from the Leader’s Archetype, which lets the gang mix skill access. They use their Leader’s Affiliation equipment, the Outcast list and Trading Post gear up to a combined TP of 3 at recruitment, then may buy more during the campaign.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#outcast-champion-champion'
    },
    {
      name: 'Outcast Hive Scum',
      role: 'Ganger, Specialist',
      cost: 30,
      xp: 13,
      stats: [5, 4, 4, 3, 3, 1, 3, 1, 6, 6, 6, 6],
      save: 6,
      primary: ['Combat'],
      secondary: ['Brawn', 'Cunning'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'Hive Scum are the affordable foundation of the gang. They can buy from the Outcast Equipment List and later the Trading Post. Keep at least three Hive Scum for every Outcast Champion during the Update Roster step, or remove Champions until the ratio is restored.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#outcast-hive-scum-ganger-specialist'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Cold Personality',
      text: 'All Outcast Fighters within 6″ of their Leader automatically pass Nerve checks and are unaffected by the Fearsome Condition. Keep the Leader central when the gang must hold ground.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Lead the Masses',
      text: 'Maintain three Outcast Hive Scum for every Outcast Champion. This is checked during the Post-cycle Sequence Update Roster step. If the ratio fails, remove Champions until it is legal.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Elevating a leader',
      text: 'With Arbitrator approval, almost any fighter profile can become an Outcast Leader. The fighter can retain its existing skills, gear and rules or use the Outcast Leader options, then gains an Affiliation, an Archetype and the Outcast Leader special rules. This is a campaign conversion tool, not a default fourth profile.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Affiliations',
      text: 'Clanless grants each Leader and Champion +1 TP at creation and makes the first Visit Trading Post Post-cycle Action each cycle generate +1 TP. Clan House requires Cawdor, Delaque, Escher, Goliath, Van Saar or Orlock and permits those House lists, including Pets, for Leaders and Champions. Mutant allows Leaders and Champions up to two Mutations and Hive Scum one Mutation. Aranthian permits Leaders and Champions to use the Aranthian Equipment List at creation and during each Post-cycle Sequence. The choice cannot change.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#affiliation'
    },
    {
      section: 'Skills & tactics',
      title: 'Archetypes',
      text: 'Brawler gives the Leader Brawn Primary, Combat Secondary and the gang broad Brawn/Cunning access. Gunslinger makes Shooting Primary for the Leader and Hive Scum, with Agility and Cunning support. Mastermind gives the Leader Agility and Savant Primary, with Cunning support. Survivor gives the Leader Brawn and Cunning Primary, with Savant support. Wyrd gives Cunning Primary to the Leader, adds Wyrd Powers as a Primary set and gives the Leader the Wyrd subtype. Champions may choose a different Archetype, while Hive Scum use the Leader’s Archetype.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#archetype'
    },
    {
      section: 'Armoury',
      title: 'Outcast and Affiliation equipment',
      text: 'Outcast Leaders buy from their Affiliation list, Outcast list and Trading Post up to combined TP 4 at creation. Champions use the Leader’s Affiliation and a combined TP 3. Hive Scum use the Outcast list. Clan House and Aranthian affiliations expand the available lists. Check the linked N26 equipment reference for current credits, availability and weapon profiles.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Mutations',
      text: 'Mutant gangs can buy Void soul (15 cr, cannot be targeted by Wyrd Powers), Extra appendage (20 cr, +1 Attack and four weapon allowance), Horrific appearance (15 cr, Fearsome), Massive claws (35 cr, free S+1/AP−1 melee weapon with Breaching 6+), Needle spines (15 cr, close-combat Save +1 and once-per-battle 3″ Fire Spines Toxin 3+ attack, with armour restrictions), Tentacles (10 cr, re-roll failed Agility tests), Toxic blood (15 cr, nearby fighters test Agility after an unsaved Wound) or Wing membranes (20 cr, automatic Agility tests for short leaps and Jump Down). Leaders and Champions can take two, Hive Scum one.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/equipment-list#void-soul'
    },
    {
      section: 'Campaign',
      title: 'Trading Post limits',
      text: 'The TP limits apply to the combined value of starting weapons and wargear. During the campaign, Leaders and Champions can buy additional Outcast and Trading Post items, while Affiliation rules may add access. Clanless creates extra TP during recruitment and the first Trading Post visit each cycle.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#affiliation'
    },
    {
      section: 'Campaign',
      title: 'Champion upkeep',
      text: 'The three-to-one Hive Scum ratio is a continuing campaign constraint. Before removing a Hive Scum fighter, check whether doing so would force a Champion off the roster at the next Update Roster step.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/#gang-special-rules'
    },
    {
      section: 'Lore',
      title: 'A gang without a house',
      text: 'Outcasts carry the history of the hive into the badzones. A Clanless leader cuts old ties, a Clan House leader exploits former contacts, an Aranthian leader remains tied to Lady Credo’s rebellion, and a Mutant leader turns persecution into a source of power.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/outcasts/'
    }
  ]
} satisfies GangGuide;
