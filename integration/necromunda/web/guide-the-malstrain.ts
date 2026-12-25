import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'the-malstrain',
  house: 'The Malstrain',
  book: 'Gangs of the Outlands (2026)',
  overview:
    'The Malstrain are altered survivors of Hive Secundus. Their small roster is built around infiltration, frightening melee threats and a parasite-like control web. Leaders and Champions are powerful, but their Xenos Abomination rule removes post-cycle actions, so the gang pays for its strength with a campaign economy that needs careful planning.',
  sources: [
    {
      title: 'NecroRAW N26 · The Malstrain Gang List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/'
    },
    {
      title: 'NecroRAW N26 · Malstrain Equipment List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/equipment-list'
    },
    {
      title: 'NecroRAW N26 · Malstrain Wyrd Powers',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/malstrain-wyrd-powers'
    },
    {
      title: 'Games Workshop · Necromunda setting',
      url: 'https://necromunda.com/setting/'
    },
    {
      title: 'Warhammer Community · Sunday Preview: the new edition',
      url: 'https://www.warhammer-community.com/en-gb/articles/ek1kn9kh/sunday-preview-the-new-edition-of-necromunda-emerges-from-the-underhive/'
    }
  ],
  lists: [
    {
      name: 'Malstrain Gang',
      description:
        'The complete Malstrain list. The Alpha is the only Leader, the Genestealer and Coalescence are Champions, Brood Scum fill the line, and Tyrmites are the gang’s leash-bound pets.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/',
      limits: {
        'Malstrain Alpha': '',
        'Malstrain Genestealer': '',
        'Malstrain Coalescence': '',
        'Malstrain Brood Scum': '',
        'Malstrain Tyramite': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Malstrain Alpha',
      role: 'Leader',
      cost: 285,
      xp: 61,
      stats: [6, 3, 6, 5, 4, 3, 4, 4, 8, 9, 9, 5],
      save: 5,
      primary: ['Agility', 'Combat'],
      secondary: ['Brawn', 'Cunning'],
      skills: ['Clamber', 'Dodge', 'Infiltrate', 'Juggernaut', 'Nerves of Steel', 'Rain of Blows'],
      equipment: ['Razor-sharp claws', 'Venomous bite'],
      rules: ['Ambush Predator', 'Xenos Abomination'],
      freeSkill: true,
      guidance:
        'The Alpha is armed with razor-sharp claws and a venomous bite. It can Fade as a Double action while Active, leaving the battlefield and redeploying before Priority next round as if using Infiltrate. It cannot buy weapons or wargear. It may buy Malstrain Tyramites as Pets, including additional pets during a campaign.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#malstrain-alpha-leader'
    },
    {
      name: 'Malstrain Genestealer',
      role: 'Champion',
      cost: 245,
      xp: 49,
      stats: [6, 3, 6, 4, 4, 3, 5, 3, 7, 9, 8, 5],
      save: 5,
      primary: ['Agility', 'Combat'],
      secondary: ['Brawn'],
      skills: ['Clamber', 'Dodge', 'Juggernaut', 'Nerves of Steel', 'Rain of Blows'],
      equipment: ['Razor-sharp claws', 'Venomous bite'],
      rules: ['Xenos Abomination'],
      freeSkill: true,
      guidance:
        'The Genestealer is a fast melee Champion with the same fixed natural attacks as the Alpha. It cannot buy weapons or wargear, but can buy Malstrain Tyramites as Pets. Xenos Abomination prevents all post-cycle actions.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#malstrain-genestealer-champion'
    },
    {
      name: 'Malstrain Coalescence',
      role: 'Champion, Flying, Wyrd',
      cost: 140,
      xp: 49,
      stats: [5, 4, 5, 3, 4, 2, 4, 3, 7, 8, 8, 7],
      save: 5,
      primary: ['Cunning', 'Malstrain Wyrd Powers'],
      secondary: ['Brawn'],
      skills: [],
      equipment: ['Feeder tendrils'],
      rules: ['Shadow of the Malstrain', 'Xenos Abomination'],
      freeSkill: true,
      guidance:
        'The Coalescence is a Flying Wyrd Champion armed with feeder tendrils. Shadow of the Malstrain makes Malstrain Wyrd Powers a Primary Skill Set, so it can develop its psychic list. It may buy only Malstrain-list Pets, and Xenos Abomination blocks post-cycle actions.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#malstrain-coalescence-champion-flying-wyrd'
    },
    {
      name: 'Malstrain Brood Scum',
      role: 'Ganger, Specialist',
      cost: 45,
      xp: 13,
      stats: [5, 4, 4, 3, 3, 1, 3, 1, 6, 6, 6, 6],
      save: 6,
      primary: ['Cunning'],
      secondary: ['Agility'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'Brood Scum are the gang’s flexible bodies. At recruitment they may buy weapons and wargear from the Malstrain Equipment List. During a campaign they may add Malstrain-list or Trading Post equipment, which gives the line fighters the only ordinary access to guns and gear in this list.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#malstrain-brood-scum-ganger-specialist'
    },
    {
      name: 'Malstrain Tyramite',
      role: 'Beast, Flying, Pet',
      cost: 70,
      xp: 13,
      stats: [7, 4, 6, 3, 2, 1, 5, 1, 6, 6, 8, 4],
      save: 6,
      primary: ['Agility'],
      secondary: ['Cunning'],
      skills: ['Dodge'],
      equipment: ['Stinger'],
      rules: ['Leash Range'],
      freeSkill: false,
      guidance:
        'A Tyramite is a Flying Pet armed with a stinger and cannot buy further equipment. Its 6-inch Leash range requires it to remain near the Leader or Champion that controls it. Use its speed and flight to threaten lanes while respecting that leash.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#malstrain-tyramite-beast-flying-pet'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Madness of the Malstrain',
      text: 'A Malstrain gang may not recruit any model outside this list unless a rule explicitly says it can join Malstrain gangs. This also makes the gang’s own equipment and Tyramite pet options especially important.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Starting skills',
      text: 'Every Malstrain Leader and Champion chooses one skill from one of its Primary Skill Sets when added to the roster. The Coalescence may choose Malstrain Wyrd Powers as a Primary set because of Shadow of the Malstrain.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Xenos Abomination',
      text: 'The Malstrain Alpha, Malstrain Genestealer and Malstrain Coalescence cannot perform Post-cycle Actions. They cannot keep pace with ordinary campaign leaders, so protect credits and plan income around the Brood Scum.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#malstrain-alpha-leader'
    },
    {
      section: 'Gang rules',
      title: 'Ambush Predator',
      text: 'While Active, the Malstrain Alpha may use Fade as a Double action. Remove it from the battlefield and deploy it at the start of the next round before Priority, following Infiltrate’s placement restrictions.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#malstrain-alpha-leader'
    },
    {
      section: 'Gang rules',
      title: 'Shadow of the Malstrain',
      text: 'The Coalescence treats Malstrain Wyrd Powers as a Primary Skill Set. This is a list-specific psychic route rather than a generic skill choice.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#malstrain-coalescence-champion-flying-wyrd'
    },
    {
      section: 'Gang rules',
      title: 'Leash Range',
      text: 'A Malstrain Tyramite has a 6-inch Leash range. Keep the pet within that distance of its controlling Leader or Champion when applying the leash rule, and use its Flying movement to work around terrain.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#malstrain-tyramite-beast-flying-pet'
    },
    {
      section: 'Armoury',
      title: 'Natural attacks',
      text: 'The Alpha and Genestealer use razor-sharp claws and venomous bite. The Coalescence uses feeder tendrils. A Tyramite uses a stinger. These are fixed attacks, so the gang’s weapon-buying decisions are concentrated in Brood Scum and Pets.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Malstrain equipment list',
      text: 'Brood Scum can buy autoguns, lasguns, shotguns, flamers, grenade launchers, chain weapons, primitive weapons, grenades, hazard suits, drop rigs, medicae kits, photo-goggles, respirators, telescopic sights and dirt bikes from the list. Check the linked N26 table for exact credits and availability.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/equipment-list'
    },
    {
      section: 'Skills & tactics',
      title: 'Skill access',
      text: 'Alpha and Genestealer use Agility and Combat as Primary, with Brawn and Cunning Secondary. Coalescence uses Cunning as Primary and Brawn as Secondary, plus Malstrain Wyrd Powers. Brood Scum use Cunning Primary and Agility Secondary. Tyrmites use Agility Primary and Cunning Secondary.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#gang-special-rules'
    },
    {
      section: 'Skills & tactics',
      title: 'Malstrain Wyrd Powers',
      text: 'The Coalescence can select from the dedicated Malstrain Wyrd Powers list. Treat each power as a separate psychic option and check its action, range, target and failure consequence in the linked reference before use.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/malstrain-wyrd-powers'
    },
    {
      section: 'Campaign',
      title: 'Campaign constraint',
      text: 'Because the Alpha, Genestealer and Coalescence cannot perform Post-cycle Actions, the gang’s key characters cannot handle the ordinary cycle economy. Brood Scum provide the practical campaign workforce, while the fixed-attack monsters remain battle-focused.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/#gang-special-rules'
    },
    {
      section: 'Lore',
      title: 'Hive Secundus survivors',
      text: 'The Malstrain are a distinct, altered threat associated with Hive Secundus. The list represents a concentrated infestation rather than a conventional House gang, which explains the fixed natural weapons, psychic Coalescence and restricted recruitment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/the-malstrain/'
    },
    {
      section: 'Gang rules',
      title: 'Will of the Patriarch',
      text: 'At gang creation, a Cawdor, Delaque, Escher, Goliath, Orlock, Van Saar or Palanite Enforcer gang may become Malstrain Corrupted. It loses its gang special rules except Starting Skills and Skill Access. The overlay adds Malstrain fighters and removes the original gang’s Brute, Hanger-on and Pet access.',
      url: 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-variants/malstrain-corrupted-gangs'
    },
    {
      section: 'Gang rules',
      title: 'Leader Wyrd upgrade',
      text: 'The Leader may become a Wyrd for +35 credits on recruitment, or during a Post-cycle Sequence by forgoing that action while not in Recovery. The upgraded Leader chooses one Malstrain Wyrd Power and counts Malstrain Wyrd Powers as one of their Primary Skill Sets thereafter.',
      url: 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-variants/malstrain-corrupted-gangs#effects-of-malstrain-corruption'
    },
    {
      section: 'Gang rules',
      title: 'Malstrain additions',
      text: 'A Malstrain Corrupted gang may add up to 3 Malstrain Genestealers, up to 1 Malstrain Coalescence and any number of Malstrain Brood Scum. These fighters use the Malstrain fighter entries and rules from the Malstrain gang list.',
      url: 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-variants/malstrain-corrupted-gangs#effects-of-malstrain-corruption'
    },
    {
      section: 'Gang rules',
      title: 'Tyramites and exclusions',
      text: 'Each Leader or Champion may take up to two Malstrain Tyramites. The corrupted gang may not recruit Brutes or Hangers-on from its original gang list and may not purchase Pets from that list. Apply those restrictions to later Post-cycle recruitment as well.',
      url: 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-variants/malstrain-corrupted-gangs#effects-of-malstrain-corruption'
    }
  ]
} satisfies GangGuide;
