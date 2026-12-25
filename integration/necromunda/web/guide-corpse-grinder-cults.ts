import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'corpse-grinder-cults',
  house: 'Corpse Grinder Cult',
  book: 'Gangs of the Underhive (2026)',
  overview:
    'The Lord of Skin and Sinew rewards close kills. Butchers, Cutters and Skinners close under cover with cleavers and saws. Initiates can provide covering fire until promoted.',
  sources: [
    {
      title: 'NecroRAW N26 · Corpse Grinder Cult Gang List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/'
    },
    {
      title: 'NecroRAW N26 · Corpse Grinder Cult Equipment List',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/equipment-list'
    },
    {
      title: 'Warhammer Community · Necromunda gangs and the new edition',
      url: 'https://www.warhammer-community.com/en-gb/articles/ek1kn9kh/sunday-preview-the-new-edition-of-necromunda-emerges-from-the-underhive/'
    }
  ],
  lists: [
    {
      name: 'Corpse Grinder Cult Gang',
      description:
        'The standard cult list. Butchers and Cutters lead the charge, Skinners supply bodies, and Initiates grow into the roster. The Chaos Spawn is the optional Brute.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/',
      limits: {
        'Corpse Grinder Cult Butcher': '',
        'Corpse Grinder Cult Cutter': '',
        'Corpse Grinder Cult Skinner': '',
        'Corpse Grinder Cult Initiate': '',
        'Chaos Spawn': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Corpse Grinder Cult Butcher',
      role: 'Leader',
      cost: 135,
      xp: 61,
      stats: [5, 3, 4, 4, 3, 3, 3, 3, 8, 8, 8, 7],
      save: 5,
      primary: ['Brawn', 'Savant'],
      secondary: ['Combat', 'Cunning'],
      skills: [],
      equipment: [],
      rules: ['Rage-Filled Minds'],
      freeSkill: true,
      guidance:
        'The leader can buy from the cult list at recruitment and can later use the Trading Post. They may only be equipped with weapons from the Close Combat sections of those lists. A starting skill may be chosen from either Primary set.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/#corpse-grinder-cult-butcher-leader'
    },
    {
      name: 'Corpse Grinder Cult Cutter',
      role: 'Champion',
      cost: 80,
      xp: 37,
      stats: [5, 3, 5, 3, 3, 2, 3, 2, 7, 7, 8, 6],
      save: 5,
      primary: ['Brawn', 'Combat'],
      secondary: ['Savant'],
      skills: [],
      equipment: [],
      rules: ['Rage-Filled Minds'],
      freeSkill: true,
      guidance:
        'A Cutter is the cult’s second melee threat. They can buy cult-list gear and later Trading Post gear, but weapon choices stay in Close Combat. Select one skill from a Primary set when added.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/#corpse-grinder-cult-cutter-champion'
    },
    {
      name: 'Corpse Grinder Cult Skinner',
      role: 'Ganger, Specialist',
      cost: 35,
      xp: 13,
      stats: [5, 4, 5, 3, 3, 1, 4, 1, 6, 6, 7, 6],
      save: 6,
      primary: ['Combat'],
      secondary: ['Agility', 'Brawn'],
      skills: [],
      equipment: [],
      rules: ['Rage-Filled Minds'],
      freeSkill: false,
      guidance:
        'Skinners are the affordable specialist fighters. They may buy cult-list and later Trading Post gear, and may choose weapons only from Close Combat sections. Their Combat Primary set supports the charge-and-finish plan.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/#corpse-grinder-cult-skinner-ganger-specialist'
    },
    {
      name: 'Corpse Grinder Cult Initiate',
      role: 'Prospect',
      cost: 20,
      xp: 1,
      stats: [5, 5, 5, 3, 3, 1, 3, 1, 5, 5, 6, 7],
      save: 6,
      primary: ['Shooting'],
      secondary: ['Brawn'],
      skills: [],
      equipment: [],
      rules: ['Servant of the Cult', 'Rage-Filled Minds'],
      freeSkill: false,
      guidance:
        'Servant of the Cult changes the normal Prospect promotion. At 13 XP they are not automatically promoted. If promoted, move any ranged weapons into the Stash and equip them only with Melee weapons. This keeps the cult’s melee identity while allowing a ranged weapon during their Prospect career.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/#corpse-grinder-cult-initiate-prospect'
    },
    {
      name: 'Chaos Spawn',
      role: 'Beast, Brute',
      cost: 130,
      xp: 25,
      stats: [null, null, 6, null, null, null, null, null, 4, 8, 7, 5],
      primary: ['Brawn'],
      secondary: ['Agility', 'Cunning'],
      skills: [],
      equipment: ['Warped appendages'],
      rules: [
        'Warped Monstrosity',
        'Erratic Movement',
        'Blessed by the Lord of Skin and Sinew',
        'Out of Control'
      ],
      freeSkill: false,
      guidance:
        'Roll 3+D3″ for Movement each activation. Roll the variable characteristics separately at recruitment and record them on the fighter. Roll D6 for WS, S, T, W, I, A and Sv when the Spawn joins the roster. Results 1, 2–5 and 6 are respectively the low, middle and high profile shown in the rule. Roll Movement (3+D3 inches) each activation. It cannot buy gear. It is always Out Cold instead of rolling Lasting Injury, but may escape after battle unless up to three uninjured fighters restrain it on 4+ rolls. A 1 on those restraint rolls causes an immediate Lasting Injury for that fighter.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/#chaos-spawn-beast-brute'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Rage-Filled Minds',
      text: 'A cult fighter gains +1 XP when they take an enemy Fighter Out of Action during an activation in which they performed a Charge action. This rewards completing the charge, rather than merely reaching combat.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Starting skills',
      text: 'When added to a Gang Roster, every Leader and Champion chooses one skill from one of their Primary Skill Sets. The choice is made on recruitment and is separate from later advancements.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Weapon restriction',
      text: 'Butchers, Cutters and Skinners may only be equipped with weapons from the Close Combat sections of the Corpse Grinder Cult Equipment List and the Trading Post. Initiates have the special promotion rule described in their profile.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Chaos Spawn profile table',
      text: 'On recruitment, roll a D6 for each of WS, S, T, W, I, A and Sv. A result of 1 gives WS 5+, S3, T4, W1, I2, A1, Sv6+. Results 2–5 give WS4+, S4, T5, W2, I3, A2, Sv5+. A result of 6 gives WS3+, S5, T6, W3, I4, A3, Sv4+.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/#chaos-spawn-beast-brute'
    },
    {
      section: 'Gang rules',
      title: 'Spawn escape test',
      text: 'During Wrap-up, nominate up to three fighters who did not go Out of Action. Roll a D6 for each. At least one 4+ restrains the Spawn. With no 4+, it escapes, goes into Recovery and is retrieved by the gang. Each 1 also makes that fighter suffer a Lasting Injury immediately.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/#chaos-spawn-beast-brute'
    },
    {
      section: 'Armoury',
      title: 'Cult close-combat weapons',
      text: "The equipment list includes Butcher's chain cleaver (S+1, AP−1, Lethality 1, Melee, Shred (5+)), paired cleavers (Paired (2)), chain glaive (Lethality 2, Heavy), heavy chain cleaver (Lethality 2), paired heavy cleavers, fighting knife, two-handed axe, boning sword, butcher's cleaver, flensing knife, heavy rock saw and rotary flensing saw. Check the linked list for credits and full traits before purchase.",
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Wargear and protection',
      text: 'The list provides mesh armour, a refractor field, corpse grinder cult icons, drop rigs, medicae kits, photo-goggles, respirators, grenades and a dirt bike. Availability and credits are edition-specific and remain on the equipment reference.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/equipment-list'
    },
    {
      section: 'Skills & tactics',
      title: 'Cult skill access',
      text: 'Butchers use Brawn and Savant as Primary, with Combat and Cunning Secondary. Cutters use Brawn and Combat Primary, with Savant Secondary. Skinners use Combat Primary, with Agility and Brawn Secondary. Initiates use Shooting Primary and Brawn Secondary. Chaos Spawn uses Brawn Primary, with Agility and Cunning Secondary.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/#gang-special-rules'
    },
    {
      section: 'Campaign',
      title: 'Prospect advancement',
      text: 'Initiates do not automatically become Gangers at 13 XP. Roll Advancement as normal if the owner wants to keep them as a Prospect. If promoted, remove any ranged weapons into the Stash and restrict their future equipment to Melee weapons.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/#corpse-grinder-cult-initiate-prospect'
    },
    {
      section: 'Lore',
      title: 'The cult',
      text: 'Corpse Grinders turn corpse-starch and the dead of the hive into a religious economy. Their masks, cleavers and ritual violence make a compact melee gang that depends on positioning and decisive charges.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/corpse-grinder-cults/'
    }
  ]
} satisfies GangGuide;
