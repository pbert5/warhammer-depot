import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'palanite-enforcers',
  house: 'Palanite Enforcers',
  book: 'Gangs of the Underhive (2026)',
  overview:
    'Palanite patrols bring disciplined fire and crowd-control armour into the underhive. Their Group Activation rule rewards a compact, coordinated patrol, while Subjugators, a sanctioned Haunt, a cyber-mastiff and a Tauros give the list distinct assault, psychic, companion and vehicle builds.',
  sources: [
    {
      title: 'NecroRAW N26 Palanite Enforcer Patrol List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/'
    },
    {
      title: 'NecroRAW Palanite Enforcer Equipment List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/equipment-list'
    },
    {
      title: 'Warhammer Community · Palanite Enforcers and Bastions of Law',
      url: 'https://www.warhammer-community.com/en-gb/articles/6ojnf0ga/palanite-enforcers-unleash-their-unique-brand-of-justice-with-new-officers-weapons-and-a-book/'
    },
    {
      title: 'Warhammer Community · Bastions of Law designer notes',
      url: 'https://www.warhammer-community.com/en-gb/articles/hsvh7ixo/bastions-of-law-designers-notes-upholding-the-pax-helmawr/'
    },
    {
      title: 'Warhammer Community · Spire of Primus and Justicar Courts',
      url: 'https://www.warhammer-community.com/en-gb/articles/ufdc58kz/sunday-preview-the-divine-prince-returns-to-necromunda/'
    }
  ],
  lists: [
    {
      name: 'Palanite Enforcer Patrol',
      description:
        'The N26 patrol list uses a Captain as its Leader and mixes standard Patrol and armoured Subjugator specialists. Captains and Champions choose one skill from a Primary set when recruited. A fighter may buy from the Palanite Enforcer list at recruitment, then from that list and the Trading Post during a campaign, subject to the Subjugator restrictions printed on the fighter entry.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/',
      limits: {
        'Enforcer Captain': '',
        'Enforcer Sergeant': '',
        'Enforcer Subjugator Sergeant': '',
        'Enforcer Patrol Officer': '',
        'Enforcer Subjugator Patrol Officer': '',
        'Enforcer Rookie': '',
        'Enforcer Haunt': '',
        "Enforcer 'Sanctioner' Pattern Automata": '',
        'Hardcase Cyber-Mastiff': '',
        'Enforcer Tauros Venator': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Enforcer Captain',
      role: 'Leader',
      cost: 130,
      xp: 61,
      stats: [5, 3, 3, 3, 3, 3, 4, 3, 9, 7, 8, 7],
      save: 5,
      primary: ['Savant', 'Shooting'],
      secondary: ['Brawn', 'Combat'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'The patrol Leader has strong Leadership and both Savant and Shooting as Primary sets. May buy standard Palanite equipment and Trading Post gear during a campaign.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#enforcer-captain-leader'
    },
    {
      name: 'Enforcer Sergeant',
      role: 'Champion',
      cost: 90,
      xp: 37,
      stats: [5, 4, 3, 3, 3, 2, 4, 2, 8, 7, 7, 6],
      save: 5,
      primary: ['Savant', 'Shooting'],
      secondary: ['Combat'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'A ranged command Champion. It cannot purchase items from the Subjugator sections of the Enforcer list.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#enforcer-sergeant-champion'
    },
    {
      name: 'Enforcer Subjugator Sergeant',
      role: 'Champion',
      cost: 95,
      xp: 37,
      stats: [5, 3, 4, 3, 3, 2, 3, 2, 7, 8, 7, 6],
      save: 4,
      primary: ['Brawn', 'Combat'],
      secondary: ['Shooting'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'The armoured assault Champion has Brawn and Combat as Primary sets and access to the full Enforcer equipment list.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#enforcer-subjugator-sergeant-champion'
    },
    {
      name: 'Enforcer Patrol Officer',
      role: 'Ganger, Specialist',
      cost: 40,
      xp: 13,
      stats: [5, 4, 4, 3, 3, 1, 4, 1, 6, 6, 6, 6],
      save: 6,
      primary: ['Shooting'],
      secondary: ['Brawn', 'Combat'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The standard specialist is the economical shooting body. It may not purchase items from the Subjugator sections of the list.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#enforcer-patrol-officer-ganger-specialist'
    },
    {
      name: 'Enforcer Subjugator Patrol Officer',
      role: 'Ganger, Specialist',
      cost: 60,
      xp: 13,
      stats: [5, 4, 4, 3, 3, 1, 4, 2, 6, 6, 6, 6],
      save: 5,
      primary: ['Brawn'],
      secondary: ['Combat', 'Shooting'],
      skills: [],
      equipment: [],
      rules: ['Assault Specialist'],
      freeSkill: false,
      guidance:
        'Assault Specialist means this Officer chooses exactly one specialisation, Gunner, Brawler or Medic. The selection shapes its allowed advancement and battlefield role.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#enforcer-subjugator-patrol-officer-ganger-specialist'
    },
    {
      name: 'Enforcer Rookie',
      role: 'Prospect',
      cost: 20,
      xp: 1,
      stats: [6, 5, 5, 3, 3, 1, 4, 1, 5, 5, 5, 5],
      save: 6,
      primary: ['Shooting'],
      secondary: ['Combat'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'A cheap Prospect with Shooting Primary and Combat Secondary. It may not purchase items from the Subjugator sections of the list.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#enforcer-rookie-prospect'
    },
    {
      name: 'Enforcer Haunt',
      role: 'Prospect, Wyrd',
      cost: 50,
      xp: 4,
      stats: [6, 5, 5, 3, 3, 1, 3, 1, 5, 5, 7, 5],
      save: 6,
      primary: ['Savant'],
      secondary: ['Cunning'],
      skills: [],
      equipment: [],
      rules: ['Sanctioned Wyrd'],
      freeSkill: false,
      guidance:
        'Choose Psyrender or Bonecrusher when recruited. A Psyrender knows one Psyrender Wyrd Power and learns that set as Primary. A Bonecrusher knows one Bonecrusher Wyrd Power and learns that set as Primary. The Haunt may not buy Subjugator-section items.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#enforcer-haunt-prospect-wyrd'
    },
    {
      name: "Enforcer 'Sanctioner' Pattern Automata",
      role: 'Brute',
      cost: 235,
      xp: 25,
      stats: [5, 4, 4, 4, 5, 3, 3, 2, 7, 7, 7, 7],
      save: 4,
      primary: ['Brawn'],
      secondary: ['Combat'],
      skills: [],
      equipment: [
        'Pacifier assault claw',
        'Heavy shock baton',
        'Grenade launcher array with smoke grenades'
      ],
      rules: ['Automated Repair Systems', 'Mobile Bulwark'],
      freeSkill: false,
      guidance:
        'Automated Repair Systems makes a Seriously Injured recovery automatic with no Injury dice roll. Mobile Bulwark improves a friendly Fighter’s Save by 1 while that Fighter is in cover because the Automata obscures them. It can replace its claw and/or baton with a concussion cannon (+25), Sanction pattern man-catcher (+10), or SLHG pattern assault ram “sledge hammer” with auxiliary grenade launcher (+80). The launcher starts with choke gas and frag grenades, with stun (+15) or choke gas (+50) grenade options.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#enforcer-sanctioner-pattern-automata-brute'
    },
    {
      name: 'Hardcase Cyber-Mastiff',
      role: 'Beast, Pet',
      cost: 75,
      xp: 13,
      stats: [5, 3, 6, 3, 4, 1, 3, 2, 6, 6, 6, 4],
      save: 5,
      primary: ['Brawn'],
      secondary: ['Agility'],
      skills: [],
      equipment: ['Shock bite'],
      rules: ['Leash Range', 'Tenacious', 'Loyal Protector'],
      freeSkill: false,
      guidance:
        'Its Leash range is 3 inches. If taken Out of Action before it activates this round, it remains until the end of its activation. Enemies cannot Coup de Grâce its owner while the Mastiff is within Leash range. It cannot buy additional gear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#hardcase-cyber-mastiff-beast-pet'
    },
    {
      name: 'Enforcer Tauros Venator',
      role: 'Vehicle, Wheeled',
      cost: 250,
      xp: 13,
      stats: [7, 5, 4, 4, 5, 3, 4, 2, 6, 7, 7, 6],
      save: 4,
      primary: ['Shooting'],
      secondary: ['Brawn'],
      skills: [],
      equipment: ['Tauros concussion cannon', 'Tauros hull'],
      rules: [],
      freeSkill: false,
      guidance:
        'The wheeled vehicle may replace its Tauros concussion cannon with a Tauros heavy stubber for +20 credits. It cannot purchase or equip additional weapons or wargear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#enforcer-tauros-venator-wheeled'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Well Drilled',
      text: 'All Active Palanite Enforcers may perform Group Activation as a Free action. Keep the patrol close enough to exploit coordinated activations and concentrate fire.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/'
    },
    {
      section: 'Gang rules',
      title: 'Starting skills and access',
      text: 'Leaders and Champions each select one skill from a Primary set when added to the roster. The gang’s access is role-specific: Captains and Sergeants favour Savant/Shooting, Subjugators favour Brawn/Combat, Officers combine Shooting with Brawn or Combat, and Haunts favour Savant.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/'
    },
    {
      section: 'Gang rules',
      title: 'Haunt manifestations',
      text: 'The Sanctioned Wyrd choice is made when the Haunt joins the roster. Psyrender and Bonecrusher are separate Wyrd Power sets. A Haunt learns one power from its selected set immediately and can gain more from that set as Primary skills.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#enforcer-haunt-prospect-wyrd'
    },
    {
      section: 'Armoury',
      title: 'Subjugator equipment boundary',
      text: 'The standard Sergeant, Patrol Officer and Rookie explicitly cannot buy items from Subjugator sections. Subjugator Sergeants and Subjugator Patrol Officers can use the broader Enforcer list. Check the equipment list for each item’s availability, weapon traits and credits.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Automata options',
      text: 'At recruitment, swap either or both melee weapons for a concussion cannon (+25), man-catcher (+10) or Sledge Hammer with auxiliary launcher, choke gas and frag grenades (+80). Its built-in array starts with smoke and can add choke gas (+50) or stun (+15).',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#enforcer-sanctioner-pattern-automata-brute'
    },
    {
      section: 'Skills & tactics',
      title: 'Assault Specialist',
      text: 'A Subjugator Patrol Officer selects one specialisation only: Gunner, Brawler or Medic. Record the choice on the fighter because it limits the specialist’s future role.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/palanite-enforcers/#enforcer-subjugator-patrol-officer-ganger-specialist'
    },
    {
      section: 'Campaign',
      title: 'Territories and precinct identity',
      text: 'Bastions of Law moved Palanite Enforcers into the wider campaign economy so they can control and benefit from Territories like a Clan House gang, while retaining the Palanite Precinct unique Territory. Use the current campaign book and scenario wording for any territory-specific exception.',
      url: 'https://www.warhammer-community.com/en-gb/articles/hsvh7ixo/bastions-of-law-designers-notes-upholding-the-pax-helmawr/'
    },
    {
      section: 'Lore',
      title: 'Justicar Courts and delegations',
      text: 'Justicar Courts are a separate law-aligned gang and alliance framework in Spire of Primus, not an extra Palanite fighter profile in this patrol list. The associated Palanite Justicar Delegation is described as a Magistrate, Executioner and three Bailiffs that law-abiding gangs can request. Keep its delegation rules and costs in the alliance or campaign reference, then link back here.',
      url: 'https://www.warhammer-community.com/en-gb/articles/ufdc58kz/sunday-preview-the-divine-prince-returns-to-necromunda/'
    }
  ]
} satisfies GangGuide;
