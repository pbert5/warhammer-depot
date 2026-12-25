import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'ash-waste-nomads',
  house: 'Ash Waste Nomads',
  book: 'Gangs of the Outlands (2026)',
  overview:
    'Nomad tribes cross Necromunda’s ash wastes under heavy cloaks and rebreathers. Their speed, concealment, insects and weather control reward a mobile force that chooses its engagements and ignores the terrain that slows other gangs.',
  sources: [
    {
      title: 'NecroRAW N26 Ash Waste Nomad gang list',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/'
    },
    {
      title: 'Warhammer Community · Rule the dunes',
      url: 'https://www.warhammer-community.com/en-gb/articles/jom125hp/rule-the-dunes-playing-as-the-ash-waste-nomads-in-necromunda/'
    },
    {
      title: 'Warhammer Community · Tribes of the Wasteland',
      url: 'https://www.warhammer-community.com/en-gb/articles/buki0fri/tribes-of-the-wasteland-notes-from-the-designers/'
    }
  ],
  lists: [
    {
      name: 'Ash Waste Nomad Gang',
      description:
        'The standard list uses a Chieftain, Watcher or Stormcaller leadership core, Nomad fighters and prospects, and its native Arthromite creatures. The gang may only take vehicles or mounts included in its own equipment list.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/',
      limits: {
        'Ash Waste Nomad Chieftain': '',
        'Ash Waste Nomad Watcher': '',
        'Ash Waste Nomad Stormcaller': '',
        'Ash Waste Nomad Warrior': '',
        'Ash Waste Nomad Hunter': '',
        'Ash Waste Nomad Dust Runner': '',
        'Arthromite Duneskuttler': '',
        'Arthromite Spinewyrm': '',
        'Unbound Helamite': '',
        'Ashwing Helamite': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Ash Waste Nomad Chieftain',
      role: 'Leader',
      cost: 120,
      xp: 61,
      stats: [6, 3, 3, 3, 3, 3, 4, 2, 8, 8, 7, 7],
      save: 5,
      primary: ['Cunning', 'Savant'],
      secondary: ['Agility', 'Shooting'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'The mobile leader can buy from the gang list at recruitment and add Trading Post gear during a campaign. Leaders choose one skill from a Primary set when recruited.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/#ash-waste-nomad-chieftain-leader'
    },
    {
      name: 'Ash Waste Nomad Watcher',
      role: 'Champion',
      cost: 100,
      xp: 37,
      stats: [5, 3, 3, 3, 3, 2, 4, 2, 7, 7, 7, 7],
      save: 5,
      primary: ['Cunning', 'Shooting'],
      secondary: ['Savant'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'A flexible champion with strong shooting and Cunning access. Choose one Primary skill when recruited.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/#ash-waste-nomad-watcher-champion'
    },
    {
      name: 'Ash Waste Nomad Stormcaller',
      role: 'Champion',
      cost: 140,
      xp: 49,
      stats: [5, 3, 4, 3, 3, 2, 4, 2, 6, 8, 8, 7],
      save: 5,
      primary: ['Agility', 'Cunning'],
      secondary: ['Savant'],
      skills: [],
      equipment: ['Dustback Helamite'],
      rules: ['Call the Storm'],
      freeSkill: true,
      guidance:
        'The included Dustback Helamite gives mobility. While Active and carrying a Stormcaller staff, Call the Storm grants Dust Storm as a Single action. It establishes Visibility 24″, or shifts existing Visibility X″ by 6″, with a 6″ minimum for the rest of the battle.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/#ash-waste-nomad-stormcaller-champion'
    },
    {
      name: 'Ash Waste Nomad Warrior',
      role: 'Ganger, Specialist',
      cost: 45,
      xp: 13,
      stats: [6, 4, 4, 3, 3, 1, 4, 1, 6, 6, 6, 6],
      save: 6,
      primary: ['Cunning'],
      secondary: ['Agility', 'Shooting'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The core specialist can buy the gang list at recruitment and add Trading Post gear later. Its high Movement and Cunning access suit a mobile objective or fire-support role.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/#ash-waste-nomad-warrior-ganger-specialist'
    },
    {
      name: 'Ash Waste Nomad Hunter',
      role: 'Prospect',
      cost: 45,
      xp: 4,
      stats: [6, 5, 5, 3, 3, 1, 4, 2, 5, 6, 6, 5],
      save: 6,
      primary: ['Combat'],
      secondary: ['Brawn'],
      skills: ['Infiltrate'],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'Infiltrate places this prospect forward before the battle. It buys from the Nomad list and can receive Trading Post gear later.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/#ash-waste-nomad-hunter-prospect'
    },
    {
      name: 'Ash Waste Nomad Dust Runner',
      role: 'Prospect',
      cost: 25,
      xp: 1,
      stats: [6, 5, 5, 3, 3, 1, 4, 1, 5, 6, 6, 5],
      save: 6,
      primary: ['Agility'],
      secondary: ['Cunning'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The inexpensive fast prospect is a natural runner for objectives and short-range harassment. It buys from the Nomad list and can receive Trading Post gear later.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/#ash-waste-nomad-dust-runner-prospect'
    },
    {
      name: 'Arthromite Duneskuttler',
      role: 'Beast, Brute',
      cost: 225,
      xp: 25,
      stats: [6, 3, 5, 5, 5, 3, 4, 4, 7, 8, 6, 4],
      save: 4,
      primary: ['Brawn'],
      secondary: ['Agility'],
      skills: ['Clamber'],
      equipment: ['Mandibles'],
      rules: ['Hard to Kill'],
      freeSkill: false,
      guidance:
        'This brute cannot buy or carry extra gear. Hard to Kill lets its owner roll twice on Lasting Injury and choose either result.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/#arthromite-duneskuttler-beast-brute'
    },
    {
      name: 'Arthromite Spinewyrm',
      role: 'Beast, Pet',
      cost: 60,
      xp: 13,
      stats: [6, 4, 6, 2, 3, 1, 4, 1, 6, 7, 6, 4],
      save: 6,
      primary: ['Agility'],
      secondary: ['Cunning'],
      skills: [],
      equipment: ['Barbed fangs'],
      rules: ['Leash Range', 'Small Target', 'Burrowing'],
      freeSkill: false,
      guidance:
        'The 6″ leash pet is -1 to hit with ranged attacks, and can move beneath impassable terrain if it has enough Movement, but cannot finish there. It cannot buy gear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/#arthromite-spinewyrm-beast-pet'
    },
    {
      name: 'Unbound Helamite',
      role: 'Beast, Pet',
      cost: 70,
      xp: 13,
      stats: [8, 5, 6, 3, 3, 1, 4, 1, 6, 7, 7, 4],
      save: 6,
      primary: ['Agility'],
      secondary: ['Brawn'],
      skills: [],
      equipment: ['Helamite claws'],
      rules: ['Leash Range', 'Spare Mount'],
      freeSkill: false,
      guidance:
        'Its 3″ leash supports a Dustback rider. If the owner with a Dustback Helamite is Suppressed within 1″ of an Active Unbound Helamite, an Agility test can make the Helamite Suppressed instead.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/#unbound-helamite-beast-pet'
    },
    {
      name: 'Ashwing Helamite',
      role: 'Beast, Flying, Pet',
      cost: 70,
      xp: 13,
      stats: [8, 4, 6, 2, 3, 1, 5, 1, 6, 5, 6, 4],
      save: 6,
      primary: ['Agility'],
      secondary: ['Cunning'],
      skills: [],
      equipment: ['Toxic mandibles'],
      rules: ['Leash Range', 'Ashwing Lure'],
      freeSkill: false,
      guidance:
        'Its 9″ leash and flying profile enable a remote anchor. The owner can Deploy Lure as a Single action. Fighters may Interact within 1″ to move the lure, and all Helamites controlled by that lure activate together.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/#ashwing-helamite-beast-flying-pet'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Ghosts of the Wastes',
      text: 'Before the first Priority roll, two Nomad fighters may swap battlefield positions. Nomad fighters ignore both difficult and dangerous terrain.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/'
    },
    {
      section: 'Gang rules',
      title: 'Natives of the Wastes',
      text: 'The gang cannot include a Vehicle or Mount unless that model appears in the Ash Waste Nomad Equipment List.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/'
    },
    {
      section: 'Skills & tactics',
      title: 'Starting skills and access',
      text: 'Leaders and Champions select one skill from a Primary set when added. Chieftain, Watcher, Stormcaller, Warrior, Hunter, Dust Runner and the creatures each have the Agility, Brawn, Combat, Cunning, Savant and Shooting access shown on the source list. The guide records each fighter’s Primary and Secondary sets.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/'
    },
    {
      section: 'Armoury',
      title: 'Nomad equipment',
      text: 'Leaders, Champions, Warriors and Prospects buy weapons and wargear from the Ash Waste Nomad Equipment List at recruitment and may later use that list and the Trading Post. The included Dustback Helamite is part of the Stormcaller’s cost. Brutes and pets have fixed equipment and cannot buy more.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Dustback Helamite mount',
      text: 'A fighter with a Dustback Helamite gains Mounted and Agile, learns Mighty Leap, and has Movement 8″. Its Dash adds 4″ to Movement instead of Initiative. The mount’s Helamite claws gain Additional Attacks (1). This is a paid mount choice in the equipment list and is already included for the Stormcaller.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/equipment-list'
    },
    {
      section: 'Gang rules',
      title: 'Stormcaller and Dust Storm',
      text: 'A Stormcaller equipped with a Stormcaller staff and still Active can take Dust Storm as a Single action. If Visibility is not active, set Visibility to 24″. If it is active, increase or decrease X by 6″, never below 6″. The change lasts for the rest of the battle and later Dust Storm actions can modify it again.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/'
    },
    {
      section: 'Gang rules',
      title: 'Pets and leash ranges',
      text: 'Spinewyrms have a 6″ leash, Unbound Helamites 3″ and Ashwing Helamites 9″. Keep each pet within its leash of its owner when the rules require it. Spinewyrms are -1 to hit with ranged attacks and can burrow under impassable terrain while moving. An Unbound Helamite can take Suppression for a nearby Dustback rider after an Agility test. An Ashwing owner can Deploy Lure, allowing fighters to move the lure with Interact and letting its controlled Helamites activate as one group around that lure.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/ash-waste-nomads/'
    },
    {
      section: 'Campaign',
      title: 'Ash Wastes play',
      text: 'N26’s gang rules emphasise Ghosts of the Wastes, creature support, and restricted native vehicles or mounts. Use the Ash Wastes campaign and Nomad-specific scenarios and tactics only when those campaign materials are selected. This guide keeps those optional campaign additions separate from the N26 gang-list rules.',
      url: 'https://www.warhammer-community.com/en-gb/articles/buki0fri/tribes-of-the-wasteland-notes-from-the-designers/'
    },
    {
      section: 'Lore',
      title: 'People of the Ash',
      text: 'Nomad tribes survive outside the hives in ash storms and radioactive wastes. Their cloaks, rebreathers, domesticated Helamites and Arthromites are part of a culture adapted to a surface most hive dwellers cannot cross.',
      url: 'https://www.warhammer-community.com/en-gb/articles/jom125hp/rule-the-dunes-playing-as-the-ash-waste-nomads-in-necromunda/'
    }
  ]
} satisfies GangGuide;
