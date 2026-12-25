import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'chaos-helot',
  house: 'Chaos Helot Cult',
  book: 'Gangs of the Outlands',
  overview:
    'Chaos Helot cults are small, dangerous congregations built around a leader, a wyrd witch and expendable devotees. Their post-cycle rituals can win a patron god’s favour, but a failed rite can turn its focus into a Chaos Spawn. Chaos Corrupted gangs use the same ritual system while being restricted to the god they have dedicated themselves to.',
  sources: [
    {
      title: 'NecroRAW N26 Chaos Helot Cult list, Gangs of the Outlands pp.43–47',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/'
    },
    {
      title: 'Chaos Helot Wyrd Powers, Gangs of the Outlands p.50',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/chaos-helot-wyrd-powers'
    },
    {
      title: 'Games Workshop · Sunday Preview – the new edition of Necromunda',
      url: 'https://www.warhammer-community.com/en-gb/articles/ek1kn9kh/sunday-preview-the-new-edition-of-necromunda-emerges-from-the-underhive/'
    }
  ],
  lists: [
    {
      name: 'Chaos Helot Cult',
      description:
        'The standard cult list. Leaders and Champions choose one skill from a Primary set when recruited. The Demagogue, Disciple and Cult Witch lead a core of Cultists and Initiates, with a Familiar or Spawn available as a specialist companion.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/',
      limits: {
        'Chaos Helot Cult Demagogue': '',
        'Chaos Helot Cult Disciple': '',
        'Chaos Helot Cult Witch': '',
        'Chaos Helot Cultist': '',
        'Chaos Helot Initiate': '',
        'Chaos Familiar': '',
        'Chaos Spawn': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Chaos Helot Cult Demagogue',
      role: 'Leader',
      cost: 130,
      xp: 61,
      stats: [5, 3, 3, 3, 3, 3, 4, 2, 8, 9, 8, 7],
      save: 5,
      primary: ['Brawn', 'Savant'],
      secondary: ['Combat', 'Cunning'],
      skills: [],
      equipment: [],
      rules: ['Blessed by the Chaos Gods'],
      freeSkill: true,
      guidance:
        'The 3+ WS/BS Demagogue is the mandatory leader and the only fighter who can Lead Ritual. Choose one Primary skill at recruitment, then use their post-cycle action to seek a god’s favour.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/#chaos-helot-cult-demagogue-leader'
    },
    {
      name: 'Chaos Helot Cult Disciple',
      role: 'Champion',
      cost: 95,
      xp: 37,
      stats: [5, 3, 3, 3, 3, 2, 3, 2, 7, 8, 6, 6],
      save: 5,
      primary: ['Cunning', 'Shooting'],
      secondary: ['Brawn', 'Savant'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: true,
      guidance:
        'A flexible 3+ WS/BS Champion with two attacks. A recruited Disciple chooses one skill from Brawn, Cunning, Savant or Shooting Primary access as appropriate to the list.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/#chaos-helot-cult-disciple-champion'
    },
    {
      name: 'Chaos Helot Cult Witch',
      role: 'Champion, Wyrd',
      cost: 80,
      xp: 49,
      stats: [5, 4, 4, 3, 3, 2, 3, 1, 6, 7, 8, 7],
      save: 5,
      primary: ['Cunning', 'Savant', 'Chaos Helot Wyrd Powers'],
      secondary: ['Agility'],
      skills: [],
      equipment: [],
      rules: ['Witch'],
      freeSkill: true,
      guidance:
        'The Witch treats Chaos Helot Wyrd Powers as a Primary Skill Set and may take a power when selecting skills. Witch lets this Champion access Scouring, Levitation, Warp Strength, Warp Shield, Maddening Visions and Assail.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/#chaos-helot-cult-witch-champion-wyrd'
    },
    {
      name: 'Chaos Helot Cultist',
      role: 'Ganger, Specialist',
      cost: 45,
      xp: 13,
      stats: [5, 4, 4, 3, 3, 1, 4, 1, 6, 7, 5, 6],
      save: 6,
      primary: ['Combat'],
      secondary: ['Cunning', 'Shooting'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'The basic specialist has Initiative 4+ and access to Combat Primary, giving the cult a useful close-range body that can also take Cunning or Shooting skills.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/#chaos-helot-cultist-ganger-specialist'
    },
    {
      name: 'Chaos Helot Initiate',
      role: 'Prospect',
      cost: 20,
      xp: 1,
      stats: [5, 5, 5, 3, 3, 1, 4, 1, 5, 5, 5, 5],
      save: 6,
      primary: ['Cunning'],
      secondary: ['Agility'],
      skills: [],
      equipment: [],
      rules: [],
      freeSkill: false,
      guidance:
        'A cheap Prospect with a 5+ profile. Cunning is Primary and Agility is Secondary, making the Initiate a low-cost route into mobility and infiltration skills as they develop.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/#chaos-helot-initiate-prospect'
    },
    {
      name: 'Chaos Familiar',
      role: 'Beast, Pet',
      cost: 135,
      xp: 13,
      stats: [5, 4, 6, 2, 2, 1, 5, 1, 5, 7, 7, 7],
      save: 6,
      primary: ['Agility'],
      secondary: ['Cunning'],
      skills: ['Clamber'],
      equipment: ['Bite'],
      rules: ['Leash Range', 'Omen of Fortune', 'Precognition', 'Psychic Manifestation'],
      freeSkill: false,
      guidance:
        'The Familiar cannot buy gear. Its 3-inch Leash Range gives its owner a 4+ invulnerable save, while the Familiar itself has a 4+ invulnerable save. If its owner is Wyrd, Psychic Manifestation allows one failed Willpower check to manifest a Wyrd Power to be re-rolled each round.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/#chaos-familiar-beast-pet'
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
      equipment: ['Tentacles'],
      rules: [
        'Warped Monstrosity',
        'Random Movement',
        'Blessed by the Chaos Gods',
        'Out of Control'
      ],
      freeSkill: false,
      guidance:
        'Roll 3+D3″ for Movement each activation. Roll the variable characteristics separately at recruitment and record them on the fighter. Warped Monstrosity rolls each of WS, Strength, Toughness, Wounds, Initiative, Attacks and Save on recruitment. The three bands are D6 1: 5+ WS, S3, T4, W1, I2, A1, Sv6+; D6 2–5: 4+, S4, T5, W2, I3, A2, Sv5+; D6 6: 3+, S5, T6, W3, I4, A3, Sv4+. Movement is 3+D3 inches each activation. It is always Out Cold when taken Out of Action. After a battle, nominate up to three surviving fighters and roll for restraint. A 4+ from any one keeps it, while any 1 causes that fighter an immediate Lasting Injury; otherwise the Spawn escapes into Recovery.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/#chaos-spawn-beast-brute'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Blessed by the Chaos Gods',
      text: 'Chaos Helot cults may perform Chaos Rituals. Leaders and Champions select one skill from a Primary set when added to the roster. The Cult Witch treats Chaos Helot Wyrd Powers as a Primary Skill Set.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/#gang-special-rules'
    },
    {
      section: 'Gang rules',
      title: 'Lead Ritual',
      text: 'As a Post-cycle Action, the Leader chooses the Blood God, Plague Lord, Dark Prince or Architect of Fate and rolls 2D6. Add 1 for winning and 1 for gaining Reputation this cycle, add 2 if the same favour is already marked, subtract 2 for a different marked favour, and subtract 1 for losing or losing Reputation. A final 9+ grants the chosen favour and replaces another. A natural double 1, or 2 or less after modifiers, removes favour. If a Ritual Focus fighter was used, success grants them D3+3 XP; failure turns them into a Chaos Spawn.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/#lead-ritual-leader-only'
    },
    {
      section: 'Gang rules',
      title: "The god's favour",
      text: 'Blood God allows one failed Wound roll to be re-rolled each round. Plague Lord allows one failed Recovery roll to be re-rolled each round. Dark Prince lets two Ready fighters activate one after the other once per round, without either using Group Activation. Architect of Fate allows one failed Hit roll to be re-rolled each round. Favour applies in the next battle.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/#the-gods-favour'
    },
    {
      section: 'Armoury',
      title: 'Cult equipment',
      text: 'The cult uses the Chaos Helot Equipment List for recruitment and campaign purchases. Fighters may buy from that list when recruited and later buy from it or the Trading Post. Familiars and Spawn have fixed natural attacks and cannot purchase additional equipment.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/equipment-list'
    },
    {
      section: 'Skills & tactics',
      title: 'Chaos Helot Wyrd Powers',
      text: 'Scouring is a maintained Template attack with Strength 2, Lethality 1 and Blaze (5+). Levitation gives +3 inches Movement and Flying. Warp Strength gives +2 Strength and +1 Lethality to close combat attacks. Warp Shield adds 1 to the Witch and friendly fighters within 3 inches until End phase. Maddening Visions tests enemies ending within 3 inches for Insanity. Assail attacks a visible enemy within 12 inches and, on a hit, pushes it D3 inches, Suppresses it and can cause a Strength 3, Lethality 1 collision hit.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/chaos-helot-wyrd-powers'
    },
    {
      section: 'Campaign',
      title: 'The risk of a living Spawn',
      text: 'A Spawn avoids the Lasting Injury table but is not reliable campaign property. At wrap-up, use up to three fighters who stayed in action to restrain it. Failure sends it to Recovery while it escapes and a roll of 1 makes it lash out at the named fighter.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/#chaos-spawn-beast-brute'
    },
    {
      section: 'Lore',
      title: 'A congregation of the four gods',
      text: 'The list supports cults devoted to the Blood God, Plague Lord, Dark Prince or Architect of Fate. The ritual table makes patron choice a campaign decision, balancing combat, recovery, activation order and accuracy benefits against the risk of losing favour or sacrificing the Ritual Focus.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/chaos-helot/#chaos-rituals'
    },
    {
      section: 'Gang rules',
      title: 'Embracing the Chaos Gods',
      text: 'At gang creation, a Cawdor, Delaque, Escher, Goliath, Orlock, Van Saar or Palanite Enforcer gang may become Chaos Corrupted. It loses its gang special rules except Starting Skills and Skill Access, chooses the Blood God, Plague Lord, Dark Prince or Architect of Fate, and gains access to the Lead Ritual and Ritual Focus Post-cycle Actions.',
      url: 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-variants/chaos-corrupted-gangs'
    },
    {
      section: 'Gang rules',
      title: 'Rituals and dedication',
      text: 'The Leader’s Lead Ritual can invoke only the blessing of the Chaos god chosen when the gang was founded. The gang may use both Lead Ritual and Ritual Focus during the Post-cycle Sequence, so record the dedication with the gang and use the matching Chaos Helot Cult ritual rules.',
      url: 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-variants/chaos-corrupted-gangs#effects-of-chaos-corruption'
    },
    {
      section: 'Gang rules',
      title: 'Witches, Spawn and Familiars',
      text: 'A Chaos Corrupted gang may add any number of Chaos Helot Cult Witches and up to one Chaos Spawn. Leaders and Champions may each buy up to one Chaos Familiar. These models use the Chaos Helot Cult fighter entries and the relevant Chaos Helot equipment and rules.',
      url: 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-variants/chaos-corrupted-gangs#effects-of-chaos-corruption'
    },
    {
      section: 'Gang rules',
      title: 'Chaos Corrupted exclusions',
      text: 'The original gang may not add any Brute or Hanger-on with that gang’s list, and it may not purchase Pets from its original Equipment List. The ordinary gang’s other fighter entries remain subject to their own role and composition limits.',
      url: 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-variants/chaos-corrupted-gangs#effects-of-chaos-corruption'
    }
  ]
} satisfies GangGuide;
