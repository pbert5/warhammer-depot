import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'genestealer-cults',
  house: 'Genestealer Cults',
  book: 'Gangs of the Outlands (2026)',
  overview:
    'Genestealer Cults hide a growing brood inside the hive. Early-generation hybrids add a third arm and reliable melee options, while Neophytes and Aberrants fill the board with bodies and a Familiar protects the psychic leader. The list rewards infiltration, coup de grâce actions and careful use of the Adept’s mind powers.',
  sources: [
    {
      title: 'NecroRAW N26 · Genestealer Cult Gang List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/'
    },
    {
      title: 'NecroRAW N26 · Genestealer Cult Equipment List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/equipment-list'
    },
    {
      title: 'NecroRAW N26 · Genestealer Cult Wyrd Powers',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/genestealer-cult-wyrd-powers'
    },
    {
      title: 'Warhammer Community · New edition gang books',
      url: 'https://www.warhammer-community.com/en-gb/articles/ek1kn9kh/sunday-preview-the-new-edition-of-necromunda-emerges-from-the-underhive/'
    }
  ],
  lists: [
    {
      name: 'Genestealer Cult Gang',
      description:
        'The standard cult list. Choose either the Wyrd Adept or the Extra Arm Alpha as the Leader, then build around Acolytes, Neophytes and Aberrants. A single Abominant and a Psychic Familiar add specialist threats.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/',
      limits: {
        'Genestealer Cult Adept': '',
        'Genestealer Cult Alpha': '',
        'Genestealer Cult Hybrid Acolyte': '',
        'Genestealer Cult Neophyte Hybrid': '',
        'Genestealer Cult Aberrant': '',
        'Genestealer Cult Hybrid Initiate': '',
        'Genestealer Cult Abominant': '',
        'Psychic Familiar': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Genestealer Cult Adept',
      role: 'Leader, Wyrd',
      cost: 120,
      xp: 61,
      stats: [4, 3, 3, 3, 3, 3, 4, 3, 8, 8, 9, 7],
      save: 5,
      primary: ['Savant', 'Genestealer Cult Wyrd Powers'],
      secondary: ['Agility', 'Cunning'],
      skills: [],
      equipment: [],
      rules: ['Adept of the Cult'],
      freeSkill: true,
      guidance:
        'The Adept is a Wyrd Leader and treats Genestealer Cult Wyrd Powers as a Primary skill set. They may buy cult weapons and wargear at recruitment and add Trading Post items later. Leaders and Champions select one skill from a Primary set when recruited.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/#genestealer-cult-adept-leader-wyrd'
    },
    {
      name: 'Genestealer Cult Alpha',
      role: 'Leader',
      cost: 150,
      xp: 61,
      stats: [5, 3, 3, 4, 3, 3, 4, 2, 9, 8, 8, 7],
      save: 5,
      primary: ['Cunning', 'Savant'],
      secondary: ['Brawn', 'Combat'],
      skills: [],
      equipment: [],
      rules: ['Early Generation Hybrid', 'Extra Arm'],
      freeSkill: true,
      guidance:
        'The Alpha is the martial Leader. Early Generation Hybrid grants Extra Arm, so Braced Shot is a Single action and the Alpha can carry four weapons plus the free clawed arm. A Braced Shot activation cannot also include Move or Shoot.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/#genestealer-cult-alpha-leader'
    },
    {
      name: 'Genestealer Cult Hybrid Acolyte',
      role: 'Champion',
      cost: 85,
      xp: 37,
      stats: [4, 3, 3, 3, 3, 2, 4, 1, 7, 7, 6, 7],
      save: 5,
      primary: ['Cunning', 'Shooting'],
      secondary: ['Combat'],
      skills: [],
      equipment: [],
      rules: ['Mixed Generations'],
      freeSkill: true,
      guidance:
        'An Acolyte is a flexible Champion. It is a later generation by default. Pay 20 credits at recruitment to make it early generation and gain Extra Arm. Leaders and Champions choose one Primary skill when added.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/#genestealer-cult-hybrid-acolyte-champion'
    },
    {
      name: 'Genestealer Cult Neophyte Hybrid',
      role: 'Ganger, Specialist',
      cost: 40,
      xp: 13,
      stats: [4, 4, 4, 3, 3, 1, 3, 1, 6, 6, 6, 5],
      save: 6,
      primary: ['Cunning'],
      secondary: ['Combat', 'Shooting'],
      skills: [],
      equipment: [],
      rules: ['Mixed Generations'],
      freeSkill: false,
      guidance:
        'Neophytes are the main ranged and objective body. They are later generation unless upgraded to early generation for +20 credits, which grants Extra Arm and the four-weapon limit.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/#genestealer-cult-neophyte-hybrid-ganger-specialist'
    },
    {
      name: 'Genestealer Cult Aberrant',
      role: 'Ganger',
      cost: 85,
      xp: 13,
      stats: [5, 3, 6, 4, 4, 2, 2, 2, 5, 8, 7, 4],
      save: 6,
      primary: ['Brawn'],
      secondary: ['Combat', 'Cunning'],
      skills: ['Unstoppable'],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The Aberrant is a tough melee body with Unstoppable. It may buy cult-list or Trading Post gear but can never be equipped with a ranged weapon.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/#genestealer-cult-aberrant-ganger'
    },
    {
      name: 'Genestealer Cult Hybrid Initiate',
      role: 'Prospect',
      cost: 20,
      xp: 1,
      stats: [5, 5, 5, 3, 3, 1, 4, 1, 5, 6, 5, 5],
      save: 6,
      primary: ['Cunning'],
      secondary: ['Agility'],
      skills: [],
      equipment: [],
      rules: ['Mixed Generations'],
      freeSkill: false,
      guidance:
        'An Initiate starts as a later generation. Pay 20 credits at recruitment for early generation and Extra Arm. It is the inexpensive route into the cult’s Cunning skill access and can grow into a broader fighter.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/#genestealer-cult-hybrid-initiate-prospect'
    },
    {
      name: 'Genestealer Cult Abominant',
      role: 'Brute',
      cost: 240,
      xp: 25,
      stats: [5, 3, 6, 5, 5, 4, 2, 3, 5, 7, 6, 4],
      save: 5,
      primary: ['Brawn'],
      secondary: ['Combat'],
      skills: ['Unstoppable'],
      equipment: ['Power sledgehammer'],
      rules: [],
      freeSkill: false,
      guidance:
        'The Abominant is a fixed-loadout Brute. It begins with a power sledgehammer and cannot buy or receive other weapons or wargear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/#genestealer-cult-abominant-brute'
    },
    {
      name: 'Psychic Familiar',
      role: 'Beast, Pet',
      cost: 110,
      xp: 13,
      stats: [5, 4, 6, 2, 2, 1, 5, 1, 5, 6, 6, 6],
      save: 6,
      primary: ['Agility'],
      secondary: ['Cunning'],
      skills: ['Catfall', 'Clamber'],
      equipment: [],
      rules: ['Leash Range', 'Omen of Fortune', 'Precognition'],
      freeSkill: false,
      guidance:
        'The Familiar has a 3-inch Leash range. Within that range its owner gains a 4+ Invulnerable save. The Familiar also has a 4+ Invulnerable save itself, and cannot buy equipment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/#psychic-familiar-beast-pet'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Cult Uprising',
      text: 'Genestealer Cult fighters apply +1 to the dice roll when attempting a Coup de Grâce action.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Extra Arm',
      text: 'An Extra Arm makes Braced Shot a Single action. The fighter cannot Move or Shoot in the same activation as that Braced Shot. They may carry four weapons instead of three and always have a free clawed arm with Additional Attacks (1), Melee and Rending (6+).',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Mixed generations',
      text: 'Acolytes, Neophytes and Initiates are later generation by default. At recruitment, pay +20 credits to designate one as early generation and grant Extra Arm.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/#genestealer-cult-hybrid-acolyte-champion'
    },
    {
      section: 'Armoury',
      title: 'Mining and rock weapons',
      text: 'The exclusive list includes mining laser, heavy rock cutter, heavy rock drill and heavy rock saw. These are heavy or unwieldy tools with high Strength and Armour Penetration, so assign them to a fighter that can reach the target and carry their action cost.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Seismic cannon',
      text: 'The seismic cannon has 12-inch short and 24-inch long range, Strength 4, AP −1 and Lethality 2. It has Breaching (5+), Concussive (6+), Heavy, Knockback (6+) and Rapid Fire (1).',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Cult icon',
      text: 'Only one Cult icon may be bought per gang and it must be carried by a Leader or Champion. When its bearer performs Group Activation, reroll the Leadership check.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/equipment-list'
    },
    {
      section: 'Skills & tactics',
      title: 'Cult Wyrd Powers',
      text: 'An Adept, and a Genestealer Corrupted Leader upgraded to Wyrd, treats these powers as a Primary set. Hypnosis forces a Ready enemy within 9 inches to end closer or suffer an automatic hit. Unbreakable Will shares the Adept’s Cool or Willpower within 9 inches. Zealot grants Hatred (Everything) within 9 inches. Mind Control makes an enemy Shoot a friendly target. Assail pushes and Suppresses a target within 12 inches. Force Wave pushes enemies within 3 inches.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/genestealer-cult-wyrd-powers'
    },
    {
      section: 'Campaign',
      title: 'Cult leadership',
      text: 'Leaders and Champions choose one skill from a Primary set when recruited. Keep the Adept close to key fighters for Unbreakable Will and Zealot, while the Alpha’s Extra Arm favors a stationary firing activation.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/#gang-special-rules'
    },
    {
      section: 'Lore',
      title: 'A hidden brood',
      text: 'A Genestealer Cult begins as a secret infection and develops through generations of hybrids. The three-armed early generation is a visible tactical upgrade, while Neophytes and Aberrants represent the wider uprising.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/genestealer-cults/'
    },
    {
      section: 'Gang rules',
      title: 'Genestealer Infestation',
      text: 'At gang creation, a Clan House gang or Palanite Enforcer gang may choose this overlay. The corrupted gang loses its normal special rules except Starting Skills and Skill Access. It may add up to 2 Genestealer Cult Aberrants, up to 2 Genestealer Cult Abominants, and Psychic Familiars for Leaders and Champions. Prospects may buy Extra Arm for +20 credits when recruited.',
      url: 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-variants/genestealer-cult-corupting-gangs'
    },
    {
      section: 'Gang rules',
      title: 'Leader Wyrd upgrade',
      text: 'The gang Leader can become a Wyrd for +35 credits when recruited, or during a Post-cycle Sequence when they are not in Recovery and forgo that cycle’s Post-cycle Action. The upgraded Leader chooses one Genestealer Cult Wyrd Power and thereafter counts that power list as a Primary Skill Set.',
      url: 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-variants/genestealer-cult-corupting-gangs#effects-of-genestealer-cult-corruption'
    },
    {
      section: 'Gang rules',
      title: 'Aberrants and Abominants',
      text: 'The added Aberrants and Abominants use the Genestealer Cult fighter entries from the corruption rules. Across the whole corrupted gang, the maximum is two of each type. Their purchases are made from their listed Genestealer Cult entries, while the original gang’s remaining eligible fighters keep their own list access.',
      url: 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-variants/genestealer-cult-corupting-gangs#effects-of-genestealer-cult-corruption'
    },
    {
      section: 'Gang rules',
      title: 'Familiars and exclusions',
      text: 'Each Leader or Champion may take up to one Psychic Familiar. The corrupted gang may not recruit Brutes or Hangers-on from its original gang list and may not purchase Pets from that list. These limits apply after choosing the overlay and during later recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-variants/genestealer-cult-corupting-gangs#effects-of-genestealer-cult-corruption'
    }
  ]
} satisfies GangGuide;
