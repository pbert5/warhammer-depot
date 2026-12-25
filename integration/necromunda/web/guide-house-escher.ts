import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'house-escher',
  house: 'House Escher',
  book: 'Gangs of the Underhive · Underhive Journal - Escher: The House of Blades',
  overview:
    'Escher gangs are fast, toxin-minded fighters. Nimble lets every Escher re-roll a natural 1 on Agility tests, while leaders and champions choose one skill from a Primary set when recruited. The House list is a broad all-rounder, Wyld Hunts trade breadth for beasts and mobility, and Chymist Cults turn chem-alchemy into the gang’s central resource.',
  sources: [
    {
      title: 'House Escher gang list (N26)',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/'
    },
    {
      title: 'Underhive Journal - Escher: The House of Blades (2026)',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/wyld-hunts'
    },
    {
      title: 'Official Warhammer Community Escher preview',
      url: 'https://www.warhammer-community.com/en-gb/articles/yv6wvhfx/new-rules-for-house-escher-gangs/'
    }
  ],
  lists: [
    {
      name: 'House Escher',
      description:
        'The standard list. Leaders and champions choose a Primary skill at recruitment, and all fighters use Nimble.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/',
      limits: {
        'Escher Gang Queen': '',
        'Escher Gang Matriarch': '',
        'Escher Death-Maiden': '',
        'Escher Gang Sister': '',
        'Escher Blade Maiden': '',
        'Escher Chem Wytch': '',
        'Escher Gun Maiden': '',
        'Escher Huntress': '',
        'Escher Wyld Runner': '',
        'Escher Little Sister': '',
        Khimerix: '',
        'Phyrr Cat': '',
        Phelynx: ''
      }
    },
    {
      name: 'Wyld Hunts',
      description:
        'A beast-led variant. The Wyld Leader, Big Sister and Alpha Phelynx use the variant list, with Khimerix and animal options supporting a mobile hunting crew.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/wyld-hunts',
      limits: {
        'Escher Wyld Leader': '',
        'Escher Gang Matriarch': '0–1',
        'Escher Death-Maiden': '0–1',
        'Escher Blade Maiden': '0–3',
        'Escher Huntress': '0–3',
        'Escher Big Sister': '',
        'Escher Wyld Runner': '3+',
        Khimerix: '0–1',
        'Alpha Phelynx': '',
        Phelynx: '2+'
      }
    },
    {
      name: 'Chymist Cults',
      description:
        'A chem-alchemy variant. Chem Mother, Clan Chymist and Apprentice Chem Wytch use the variant list, with restricted gear and free elixir access shaping the roster.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/chymist-cults',
      limits: {
        'Escher Chem Mother': '',
        'Escher Clan Chymist': '1+',
        'Escher Gang Matriarch': '0–1',
        'Escher Death-Maiden': '',
        'Escher Blade Maiden': '0–3',
        'Escher Chem Wytch': '2+',
        'Escher Gun Maiden': '0–3',
        'Escher Apprentice Chem Wytch': '',
        Khimerix: '',
        'Phyrr Cat': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Escher Gang Queen',
      role: 'Leader',
      cost: 135,
      xp: 61,
      stats: [5, 3, 3, 3, 3, 3, 5, 3, 8, 8, 7, 7],
      save: 5,
      primary: ['Agility', 'Savant', 'Finesse'],
      secondary: ['Combat', 'Shooting'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'The standard leader. Choose one skill from a Primary set when recruited, then buy from the House Escher list and Trading Post.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#escher-gang-queen-leader'
    },
    {
      name: 'Escher Gang Matriarch',
      role: 'Champion',
      cost: 100,
      xp: 37,
      stats: [5, 3, 3, 3, 3, 2, 5, 2, 7, 7, 6, 7],
      save: 5,
      primary: ['Agility', 'Combat', 'Finesse'],
      secondary: ['Savant'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'A flexible champion with strong melee and Finesse access. Choose one skill from a Primary set at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#escher-gang-matriarch-champion'
    },
    {
      name: 'Escher Death-Maiden',
      role: 'Champion, Loner',
      cost: 130,
      xp: 49,
      stats: [6, 3, 3, 3, 4, 2, 5, 3, 6, 8, 7, 7],
      save: 5,
      primary: ['Agility', 'Combat', 'Finesse'],
      secondary: ['Brawn'],
      skills: [],
      equipment: [],
      rules: ['Poison Blood'],
      freeSkill: true,
      guidance:
        'Poison Blood lets this fighter re-roll a natural 1 to Wound when using a Toxin weapon. They are a Loner, so plan activations around the rest of the gang.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#escher-death-maiden-champion-loner'
    },
    {
      name: 'Escher Gang Sister',
      role: 'Ganger, Specialist',
      cost: 40,
      xp: 13,
      stats: [5, 4, 4, 3, 3, 1, 4, 1, 6, 6, 6, 6],
      save: 6,
      primary: ['Agility', 'Finesse'],
      secondary: ['Combat', 'Shooting'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The baseline specialist. She can buy the full House Escher equipment list and Trading Post additions.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#escher-gang-sister-ganger-specialist'
    },
    {
      name: 'Escher Blade Maiden',
      role: 'Ganger',
      cost: 65,
      xp: 19,
      stats: [5, 4, 4, 3, 3, 1, 4, 2, 6, 6, 6, 6],
      save: 6,
      primary: ['Combat', 'Finesse'],
      secondary: ['Agility', 'Brawn'],
      skills: ['Deadly Blows', 'Hit & Run'],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'Starts with Deadly Blows and Hit & Run, making her an aggressive close-combat ganger.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#escher-blade-maiden-ganger'
    },
    {
      name: 'Escher Chem Wytch',
      role: 'Ganger',
      cost: 55,
      xp: 19,
      stats: [5, 4, 4, 3, 3, 1, 4, 1, 6, 6, 6, 7],
      save: 6,
      primary: ['Savant', 'Finesse'],
      secondary: ['Agility', 'Combat'],
      skills: ['Medicate'],
      equipment: [],
      rules: ['Tend Patient'],
      freeSkill: false,
      guidance:
        'Medicate and Tend Patient reduce Medical Escort by 20 credits. This is the gang’s practical post-cycle support option.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#escher-chem-wytch-ganger'
    },
    {
      name: 'Escher Gun Maiden',
      role: 'Ganger',
      cost: 55,
      xp: 19,
      stats: [5, 4, 4, 3, 3, 1, 4, 1, 6, 7, 6, 6],
      save: 6,
      primary: ['Shooting', 'Finesse'],
      secondary: ['Agility', 'Combat'],
      skills: ['Hip-shooting', 'Lightning Reflexes'],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'Starts with Hip-shooting and Lightning Reflexes, supporting mobile pistol and short-range fire.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#escher-gun-maiden-ganger'
    },
    {
      name: 'Escher Huntress',
      role: 'Ganger',
      cost: 55,
      xp: 19,
      stats: [5, 4, 4, 3, 3, 1, 4, 1, 6, 6, 7, 6],
      save: 6,
      primary: ['Agility', 'Finesse'],
      secondary: ['Combat', 'Shooting'],
      skills: ['Gunfighter', 'Hip-shooting'],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'Starts with Gunfighter and Hip-shooting, so paired pistols and movement are her specialty.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#escher-huntress-ganger'
    },
    {
      name: 'Escher Wyld Runner',
      role: 'Prospect',
      cost: 30,
      xp: 4,
      stats: [6, 5, 5, 3, 3, 1, 4, 1, 5, 6, 5, 5],
      save: 6,
      primary: ['Agility', 'Finesse'],
      secondary: ['Cunning'],
      skills: ['Clamber'],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'A fast prospect with Clamber for vertical terrain. Wyld Hunt lists can build around her and animal companions.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#escher-wyld-runner-prospect'
    },
    {
      name: 'Escher Little Sister',
      role: 'Prospect',
      cost: 25,
      xp: 1,
      stats: [6, 5, 5, 3, 3, 1, 4, 1, 5, 6, 5, 5],
      save: 6,
      primary: ['Agility', 'Finesse'],
      secondary: ['Combat'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The inexpensive prospect route into the House list. Her equipment choices are the key customization decision.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#escher-little-sister-prospect'
    },
    {
      name: 'Khimerix',
      role: 'Beast, Brute',
      cost: 220,
      xp: 25,
      stats: [6, 4, 4, 4, 5, 4, 4, 3, 5, 6, 7, 4],
      save: 6,
      primary: ['Brawn', 'Finesse'],
      secondary: ['Agility'],
      skills: [],
      equipment: ['Chemical cloud breath', 'Talons'],
      rules: ['Regeneration'],
      freeSkill: false,
      guidance:
        'Cannot buy extra gear. It has chemical cloud breath and talons, can upgrade either profile by +25 credits, and Regenerate recovers one lost Wound on a natural 4+ after moving.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#khimerix-beast-brute'
    },
    {
      name: 'Phyrr Cat',
      role: 'Beast, Pet',
      cost: 80,
      xp: 13,
      stats: [7, 3, 6, 3, 3, 1, 5, 2, 5, 6, 6, 5],
      save: 6,
      primary: ['Agility', 'Finesse'],
      secondary: ['Combat'],
      skills: [],
      equipment: ['Talons'],
      rules: ['Leash Range', 'Lands on Their Feet'],
      freeSkill: false,
      guidance:
        'A 9-inch Leash Range pet. Lands on Their Feet subtracts 3 inches from falls. It is armed with talons only and cannot buy gear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#phyrr-cat-beast-pet'
    },
    {
      name: 'Phelynx',
      role: 'Beast, Pet',
      cost: 60,
      xp: 13,
      stats: [6, 4, 6, 2, 3, 1, 4, 2, 4, 6, 6, 4],
      save: 6,
      primary: ['Agility', 'Finesse'],
      secondary: ['Combat'],
      skills: [],
      equipment: ['Claws'],
      rules: ['Leash Range'],
      freeSkill: false,
      guidance:
        'A short-range companion with a 3-inch Leash Range. It is armed with claws only and cannot buy gear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#phelynx-beast-pet'
    },
    {
      name: 'Escher Wyld Leader',
      role: 'Leader',
      cost: 145,
      xp: 73,
      stats: [6, 3, 3, 3, 3, 3, 5, 3, 8, 8, 7, 7],
      save: 5,
      primary: ['Agility', 'Savant', 'Finesse'],
      secondary: ['Cunning', 'Shooting'],
      skills: ['Catfall', 'Infiltrate'],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'Wyld Hunt leader. Catfall and Infiltrate make her a fast, vertical ambush leader. She buys from the Wyld Hunt list.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/wyld-hunts#escher-wyld-leader-leader'
    },
    {
      name: 'Escher Big Sister',
      role: 'Ganger, Specialist',
      cost: 55,
      xp: 19,
      stats: [6, 4, 4, 3, 3, 1, 4, 1, 6, 6, 6, 6],
      save: 6,
      primary: ['Cunning', 'Finesse'],
      secondary: ['Agility', 'Combat'],
      skills: ['Clamber'],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'Wyld Hunt specialist with Clamber. She uses the Wyld Hunt equipment list and Trading Post.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/wyld-hunts#escher-big-sister-ganger-specialist'
    },
    {
      name: 'Alpha Phelynx',
      role: 'Beast',
      cost: 70,
      xp: 19,
      stats: [6, 3, 6, 2, 3, 2, 4, 2, 5, 6, 6, 4],
      save: 6,
      primary: ['Agility', 'Finesse'],
      secondary: ['Combat', 'Cunning'],
      skills: ['Clamber'],
      equipment: ['Sharpened claws'],
      rules: [],
      freeSkill: false,
      guidance:
        'Wyld Hunt animal leader. It has sharpened claws, starts with Clamber, and can buy only Pets from the Wyld Hunt list.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/wyld-hunts#alpha-phelynx-beast'
    },
    {
      name: 'Escher Chem Mother',
      role: 'Leader',
      cost: 140,
      xp: 73,
      stats: [5, 3, 3, 3, 3, 3, 5, 3, 8, 7, 7, 8],
      save: 5,
      primary: ['Combat', 'Savant', 'Finesse'],
      secondary: ['Agility', 'Cunning'],
      skills: ['Mentor'],
      equipment: ['Chem-alchemy Elixir'],
      rules: ['Chem-alchemy Adept'],
      freeSkill: true,
      guidance:
        'Chymist Cult leader. Mentor starts her as a tutor and Chem-alchemy Adept adds one Chem-alchemy Elixir for free.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/chymist-cults#escher-chem-mother-leader'
    },
    {
      name: 'Escher Clan Chymist',
      role: 'Champion',
      cost: 110,
      xp: 49,
      stats: [5, 3, 3, 3, 3, 2, 5, 2, 7, 7, 6, 7],
      save: 5,
      primary: ['Agility', 'Savant', 'Finesse'],
      secondary: ['Cunning'],
      skills: ['Backstab', 'Medicate'],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'Chymist Cult champion with Backstab and Medicate. Her restricted equipment list rewards a toxin-focused build.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/chymist-cults#escher-clan-chymist-champion'
    },
    {
      name: 'Escher Apprentice Chem Wytch',
      role: 'Prospect',
      cost: 35,
      xp: 4,
      stats: [6, 4, 5, 3, 3, 1, 4, 1, 5, 6, 5, 6],
      save: 6,
      primary: ['Agility', 'Finesse'],
      secondary: ['Savant'],
      skills: ['Acrobatic'],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance: 'Chymist Cult prospect with Acrobatic. She uses the Chymist Cult equipment list.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/chymist-cults#escher-apprentice-chem-wytch-prospect'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Nimble',
      text: 'Every Escher Fighter may re-roll a natural 1 when making an Agility test. This applies to climbing, jumping and other Agility checks and is the gang’s baseline mobility advantage.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Starting skills and access',
      text: 'Escher Leaders and Champions choose one skill from a Primary set when added to a Gang Roster. The gang has Agility and Finesse across its roster, with Combat, Shooting, Savant and Cunning access varying by fighter. Finesse is the gang-specific primary skill set.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Poison Blood',
      text: 'A Death-Maiden using a Toxin (X+) weapon may re-roll a natural 1 to Wound. This makes toxin weapons materially more reliable on her than on another bearer.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#escher-death-maiden-champion-loner'
    },
    {
      section: 'Gang rules',
      title: 'Tend Patient and post-cycle care',
      text: 'A Chem Wytch can perform Medical Escort for 20 credits less than normal. Chem Wytch and Clan Chymist access to Medicate makes a Chymist Cult better at sustaining injured fighters between battles.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/'
    },
    {
      section: 'Gang rules',
      title: 'Wyld Hunt composition',
      text: 'Wyld Hunts use a restricted roster built around the Escher Wyld Leader, Wyld Runner, Big Sister, animal fighters and the Khimerix. The Alpha Phelynx can purchase additional Pets from the Wyld Hunt Equipment List, but no other extra wargear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/wyld-hunts'
    },
    {
      section: 'Gang rules',
      title: 'Chymist Cult composition',
      text: 'Chymist Cults use a Chem Mother as leader, can recruit a Clan Chymist and add an Apprentice Chem Wytch prospect. Their fighter and equipment restrictions keep the list focused on chem-alchemy.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/chymist-cults'
    },
    {
      section: 'Gang rules',
      title: 'Wyld Hunt Sure-footed',
      text: 'Every Wyld Hunt Fighter may re-roll failed Agility tests. Wyld Hunt Leaders and Champions also choose one skill from a Primary set at recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/wyld-hunts#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Chymist Cult Deadly Poisons',
      text: 'Chymist Cult Fighters give weapons with Toxin (X+) and without Shred (X+) the Shred (6+) trait. This applies to the weapon while wielded by the cult fighter.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/chymist-cults#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Rites of the Moraegan',
      text: 'Chymist Cult Fighters may perform Death Rites as a post-cycle action. The action can turn a surviving eligible fighter, or one with a qualifying Lasting Injury result, into a Death-Maiden at a serious risk and cost.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/chymist-cults#gang-special-rules'
    },
    {
      section: 'Armoury',
      title: 'Khimerix choices',
      text: 'A Khimerix is armed with chemical cloud breath and talons. At recruitment, replace the breath with gaseous eruption breath for +25 credits or the talons with razor-sharp talons for +25 credits. It cannot buy other weapons or wargear.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/#khimerix-beast-brute'
    },
    {
      section: 'Armoury',
      title: 'Chem-alchemy',
      text: 'Chem-alchemy effects are applied during the Pre-battle Sequence to an eligible weapon or fighter and expire during Wrap-up. Stimms affect a fighter, gaseous ammo modifies a Gas weapon and poisons modify a Toxin weapon.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/chem-alchemy'
    },
    {
      section: 'Armoury',
      title: 'Stimms',
      text: 'Blood Rush (15 credits) restores 1 lost Wound. Grace (20) gives +1 Initiative and +1 to Agility tests, but the fighter suffers a Str 2, AP -2, L1 hit if they end their activation within 3 inches of where they started. Hyper (20) gives +2 Movement, or +3 on a Charge, and subtracts 1 from all Hit rolls.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/chem-alchemy'
    },
    {
      section: 'Armoury',
      title: 'Gaseous ammo',
      text: 'Hallucinogen (20 credits) forces a Willpower check after an Injury dice is rolled for a wounded fighter, causing Insanity on failure. Lifting (25) is for Gas and Template weapons and lets the template begin up to 6 inches away with its narrow end pointing at the attacker. Pyrophoric (20) grants Blaze (5+).',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/chem-alchemy'
    },
    {
      section: 'Armoury',
      title: 'Poisons',
      text: 'Exploding (20 credits) places a 3-inch Blast when its bearer is taken Out of Action, dealing a Str -, AP -, L1 Gas and Toxin (3+) hit to models touched. Irradiating (20) grants Rad-phage. Paralysing (15) forces a Toughness check when a fighter is wounded and applies Webbed on failure.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/chem-alchemy'
    },
    {
      section: 'Skills & tactics',
      title: 'Finesse skills',
      text: 'All fighters in an Escher or Escher variant gang treat Finesse as a Primary set. Acrobatic ignores enemy fighters while moving and crosses obstacles up to 2 inches without penalty. Deadly Blows re-rolls one Injury dice in a close combat where the fighter’s Initiative is highest. Let’s Dance replaces Consolidate after Fight with a free Shoot using a Light weapon. Lightning Reflexes grants a 5+ close-combat Invulnerable save and makes Retreat free. Perfect Strike makes one attack with one weapon at WS 2+ instead of normal weapon selection. Somersault is a Double action placing an Active fighter anywhere visible within 6 inches, observing the 1-inch rule.',
      url: 'https://www.necroraw.com.ru/docs/n26/skills/gang-specific-skills#finesse-skills'
    },
    {
      section: 'Skills & tactics',
      title: 'Thrill of the Hunt',
      text: 'After a friendly fighter takes an enemy Out of Action, that fighter may immediately make a free Move even if they already moved this activation.',
      url: 'https://www.necroraw.com.ru/docs/n26/gang-tactics/gang-specific-gang-tactics#house-escher-gang-tactics'
    },
    {
      section: 'Skills & tactics',
      title: 'Long Leash',
      text: 'At the start of round one, before Priority, select a friendly Pet on the battlefield. Its Leash range increases by 6 inches for the battle.',
      url: 'https://www.necroraw.com.ru/docs/n26/gang-tactics/gang-specific-gang-tactics#house-escher-gang-tactics'
    },
    {
      section: 'Skills & tactics',
      title: 'Chem Queen',
      text: 'When a fighter activates, give a friendly fighter on the battlefield one dose of a Chem-alchemy Elixir stimm of your choice for the battle.',
      url: 'https://www.necroraw.com.ru/docs/n26/gang-tactics/gang-specific-gang-tactics#house-escher-gang-tactics'
    },
    {
      section: 'Skills & tactics',
      title: 'Blade Shield',
      text: 'When a fighter with a Parry weapon is targeted by Fight, they make no attacks during that Fight but gain a 4+ Invulnerable save for its duration.',
      url: 'https://www.necroraw.com.ru/docs/n26/gang-tactics/gang-specific-gang-tactics#house-escher-gang-tactics'
    },
    {
      section: 'Skills & tactics',
      title: 'Toxic Blood',
      text: 'When a friendly fighter is taken Out of Action, place a 3-inch Blast over them before removal. Models touched suffer a Str -, AP -1, L1 hit as Toxin (3+).',
      url: 'https://www.necroraw.com.ru/docs/n26/gang-tactics/gang-specific-gang-tactics#house-escher-gang-tactics'
    },
    {
      section: 'Skills & tactics',
      title: 'Three-point Landing',
      text: 'When a friendly fighter falls, they suffer no damage and are not Suppressed by the fall.',
      url: 'https://www.necroraw.com.ru/docs/n26/gang-tactics/gang-specific-gang-tactics#house-escher-gang-tactics'
    },
    {
      section: 'Campaign',
      title: 'Escher Side Jobs',
      text: 'Chemical Reign completes after three Toxin hits each remove a Wound. Maiden, Mother, Matriarch completes when a Prospect, Ganger and Leader or Champion are all within 6 inches of centre and Active or Suppressed at End phase. Hunt Together completes when a fighter and Pet both Charge or Engage the same enemy in a round. Cut Off the Head completes when all enemy Leaders and Champions on the battlefield are Seriously Injured or absent. Experimental Chem gives one fighter three Bolt doses: 1 causes an automatic Str -, AP -, L1 hit ignoring Saves, 2 Suppresses, and 3+ gives +1 Movement; use all three to complete it. Murder Run completes when three different enemy fighters are taken Out of Action or Seriously Injured by friendly models in one round.',
      url: 'https://www.necroraw.com.ru/docs/n26/battlefield-set-up-and-scenarios/gang-specific-side-jobs#house-escher-side-jobs'
    },
    {
      section: 'Campaign',
      title: 'Escher territories',
      text: 'Phelynx Pen gives 20 credits and lets a Pet Train for 3 XP on a 3+ or 1 XP otherwise; its Stake effect tests isolated fighters for a Toxin (3+) hit. Bio-lab gives 15 credits and makes the first Fit Bionics 20 credits cheaper; its Stake effect gives all models -1 Cool. Wyld Den gives 15 credits or a Wyld Runner for 20 fewer credits; its Stake effect makes difficult terrain dangerous. Rogue Las Factoria gives 20 credits or two free lasguns; its Stake effect can Suppress one Active fighter per gang at End phase. Chem Arena gives 15 credits or a free Chem-alchemy Elixir in the Stash; its Stake effect gives the opposing gang 5 credits whenever a model is taken Out of Action. Shiwer Den gives 15 credits and increases Escher Reputation by 1; its Stake effect lets any fighter attempt to disrupt Wyrd Powers.',
      url: 'https://www.necroraw.com.ru/docs/n26/campaigns/the-campaign/territories/gang-specific-territories#house-escher-territories'
    },
    {
      section: 'Campaign',
      title: 'Death Rites',
      text: 'A Chymist Cult fighter may pay 60 credits and make an Intelligence check at the start of Update Roster to convert a Champion, Ganger, Leader or Prospect who is not already a Death-Maiden. Failure deletes the target and puts their gear in Stash. Success removes all Lasting Injuries, increases Toughness by 1, changes Type to Champion, Loner and grants Poison Blood. The converted fighter keeps ineligible equipment but cannot buy more of it.',
      url: 'https://www.necroraw.com.ru/docs/n26/the-rules/gang-specific-post-cycle-actions#house-escher-post-cycle-actions'
    },
    {
      section: 'Campaign',
      title: 'Escher post-cycle play',
      text: 'The Escher gang material includes House-specific post-cycle actions, side jobs, gang tactics and territories. Chem Wytch’s discounted Medical Escort is a concrete economy advantage, while Wyld Hunts add a beast-focused post-cycle identity.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-escher/'
    },
    {
      section: 'Lore',
      title: 'House Escher',
      text: 'Escher’s fighters combine speed, chem-craft and close-range precision. Their variant lists specialize that identity in two directions: Wyld Hunts use animal companions and vertical mobility, while Chymist Cults put alchemy and toxin support at the center of recruitment.',
      url: 'https://www.warhammer-community.com/en-gb/articles/yv6wvhfx/new-rules-for-house-escher-gangs/'
    }
  ]
} satisfies GangGuide;
