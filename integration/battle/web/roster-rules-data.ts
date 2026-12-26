import { prose, restriction, term, timing, type RuleContent } from './roster-rules-text';

export type RuleChoice = {
  label: RuleContent;
  text: RuleContent;
};

export const coreRulesSource = {
  label: 'Warhammer 40,000 Core Rules and updates',
  href: 'https://www.warhammer-community.com/en-gb/downloads/warhammer-40000/'
};

export const orkRulesSource = {
  label: 'Codex: Orks army rules',
  href: 'https://www.warhammer-community.com/en-gb/articles/ckwgwgyx/new-codex-orks-army-rules-to-get-you-riled-up/'
};

export const orkLeadersSource = {
  label: 'Orks datasheets',
  href: 'https://wahapedia.ru/wh40k11ed/factions/orks/datasheets/'
};

export const battleSetup: readonly RuleChoice[] = [
  {
    label: 'Before the battle',
    text: prose`Pick a ${term('mission', 'mission')} and check its ${term('deployment', 'deployment map')},
      ${term('terrain', 'terrain')}, ${term('objective', 'objectives')} and scoring. Declare
      ${term('leader', 'leader attachments')}, ${term('embark', 'passengers')} and ${term('reserves', 'reserves')}
      at the ${term('mission', 'mission')}’s required steps, then ${term('deployment', 'deploy')} and determine who goes first.`
  },
  {
    label: term('battle-round', 'Battle round'),
    text: prose`Each player takes one ${term('player-turn', 'turn')} in the same order each ${term('battle-round', 'round')}.
      Resolve ${timing('start-of-round and start-of-turn effects')} before the first phase.
      Both players can fight during either ${term('player-turn', 'turn')}.`
  },
  {
    label: prose`${term('objective', 'Objectives')} and scoring`,
    text: prose`${timing('At the end of each phase and turn')}, total each side’s
      ${term('objective-control', 'Objective Control (OC)')} in ${term('range', 'range')}.
      The higher total controls the ${term('objective', 'objective')}.
      For ${term('terrain-objective', 'terrain objectives')}, count models inside the ${term('terrain', 'terrain')} area.
      Check your ${term('mission', 'mission')} for when to score and when the battle ends.`
  }
];

export const turnPhases = [
  {
    id: 'command',
    title: 'Command',
    summary: prose`Use ${timing('start-of-phase abilities')}, gain ${term('command-points', 'Command Points')}
      and check ${term('battle-shock', 'Battle-shock')}.`,
    choices: [
      {
        label: term('command-points', 'Command Points'),
        text: prose`Each player gains ${term('command-points', '1 CP')} in this phase. Spend ${term('command-points', 'CP')}
          on ${term('stratagem', 'Stratagems')} at their listed timing, including reactions during your opponent’s turn.`
      },
      {
        label: term('battle-shock', 'Battle-shock'),
        text: prose`Test each of your units that is already ${term('battle-shock', 'Battle-shocked')} or at or below
          ${term('half-strength', 'half strength')}. Roll ${term('dice', '2D6')} and meet or beat a
          ${term('leadership', 'Leadership')} value in the unit to pass and clear ${term('battle-shock', 'Battle-shock')}.
          A ${term('battle-shock', 'Battle-shocked')} unit contributes ${restriction('no')} ${term('objective-control', 'OC')},
          ${restriction('cannot perform')} ${term('mission-action', 'mission actions')}
          and ${restriction('cannot be targeted')} by your ${term('stratagem', 'Stratagems')}.`
      },
      {
        label: prose`${term('command-phase', 'Command abilities')} and scoring`,
        text: prose`Resolve other ${term('command-phase', 'Command abilities')} after ${term('battle-shock', 'Battle-shock')}.
          ${timing('At the end of the phase')}, check ${term('command-phase', 'Command-phase effects')}
          and any scoring your ${term('mission', 'mission')} calls for.`
      }
    ]
  },
  {
    id: 'movement',
    title: 'Movement',
    summary: prose`Choose an eligible move for each unit. Check ${term('coherency', 'coherency')},
      ${term('terrain', 'terrain')} and what the move allows later in the turn.`,
    choices: [
      {
        label: term('remain-stationary', 'Remain Stationary'),
        text: prose`Leave the unit in place. Useful when it already holds an ${term('objective', 'objective')},
          is positioned to shoot or wants to stay ${term('engaged', 'engaged')}.`
      },
      {
        label: term('normal-move', 'Normal Move'),
        text: prose`An ${term('unengaged', 'unengaged')} unit can move up to its ${term('move', 'Move (M)')} value in inches
          and ${restriction('must finish')} ${term('unengaged', 'unengaged')}.
          This generally keeps shooting, ${term('charge', 'charging')} and ${term('mission-action', 'mission actions')} available.`
      },
      {
        label: term('advance', 'Advance'),
        text: prose`An ${term('unengaged', 'unengaged')} unit can roll ${term('dice', '1D6')} and add the result to
          its ${term('move', 'Move')}. Finish ${term('unengaged', 'unengaged')}. Shooting normally requires
          ${term('assault', 'Assault')} afterward, and ${term('charge', 'charging')} or starting a
          ${term('mission-action', 'mission action')} ${restriction('needs a specific exception')}.`
      },
      {
        label: term('fall-back', 'Fall Back'),
        text: prose`An ${term('engaged', 'engaged')} unit can move up to its ${term('move', 'Move')} value to get clear.
          Choose ${term('ordered-retreat', 'Ordered Retreat')} or ${term('desperate-escape', 'Desperate Escape')}.
          A ${term('battle-shock', 'Battle-shocked')} unit ${restriction('must use')} ${term('desperate-escape', 'Desperate Escape')}.
          That mode lets you pass through enemies, but first make a ${term('hazard-roll', 'hazard roll')} of
          ${term('dice', '1D6')} per model. Each ${term('hazard-roll', '1–2')} inflicts ${term('mortal-wound', 'one mortal wound')},
          or ${term('mortal-wound', 'three')} if every model is a ${term('monster', 'Monster')} or ${term('vehicle', 'Vehicle')}.
          Test for ${term('battle-shock', 'Battle-shock')} afterward if the unit was unshocked.
          ${term('fall-back', 'Falling Back')} normally prevents shooting, ${term('charge', 'charging')}
          and starting ${term('mission-action', 'mission actions')} this turn.`
      },
      {
        label: prose`${term('disembark', 'Disembark')} or bring in ${term('reserves', 'reserves')}`,
        text: prose`${term('embark', 'Passengers')} can usually ${term('disembark', 'disembark')}
          before their ${term('transport', 'transport')} moves and then make a ${term('normal-move', 'Normal Move')}
          or ${term('advance', 'Advance')}. ${term('disembark', 'Disembarking')} after the
          ${term('transport', 'transport')}’s ${term('normal-move', 'Normal Move')} normally rules out ${term('charge', 'charging')}.
          To bring in ${term('reserves', 'reserves')}, check the arrival round, board edge and enemy distance
          allowed by the unit’s arrival rule and the ${term('mission', 'mission')}.`
      }
    ]
  },
  {
    id: 'shooting',
    title: 'Shooting',
    summary: prose`Take one eligible unit at a time. Pick its shooting type, ${term('weapon', 'weapons')}
      and ${term('target', 'targets')} before rolling.`,
    choices: [
      {
        label: 'Choose how to shoot',
        text: prose`Use ${term('normal-shooting', 'Normal Shooting')} when ${term('unengaged', 'unengaged')}
          and you did not ${term('advance', 'Advance')} or ${term('fall-back', 'Fall Back')}.
          After ${term('advance', 'Advancing')}, use ${term('assault-shooting', 'Assault Shooting')}
          with ${term('assault', 'Assault')} ${term('weapon', 'weapons')}.
          ${term('close-quarters-shooting', 'Close-quarters Shooting')} uses ${term('close-quarters', 'Close-quarters')}
          ${term('weapon', 'weapons')}, with added options for eligible ${term('monster', 'Monsters')} or ${term('vehicle', 'Vehicles')}.
          ${term('indirect-shooting', 'Indirect Shooting')} lets ${term('weapon', 'weapons')} with
          ${term('indirect-fire', 'Indirect Fire')} attack some ${term('target', 'targets')} they cannot see.
          If a unit needs to start a ${term('mission-action', 'mission action')}, check that action’s timing before shooting.`
      },
      {
        label: term('target', 'Declare targets'),
        text: prose`Pick one enemy unit per ${term('weapon', 'ranged weapon')}. You can split different
          ${term('weapon', 'weapons')} between enemy units. Normally each ${term('target', 'target')}
          must be ${term('visibility', 'visible')}, in ${term('range', 'range')} and ${term('unengaged', 'unengaged')}.
          Finish resolving the unit’s attacks against one ${term('target', 'target')}
          before moving on to its next ${term('target', 'target')}.`
      },
      {
        label: term('attack-sequence', 'Resolve attacks'),
        text: prose`Roll the ${term('weapon', 'weapon')}’s ${term('attacks', 'Attacks (A)')} in dice and use
          ${term('ballistic-skill', 'Ballistic Skill (BS)')} for the ${term('hit-roll', 'hit rolls')}. Make
          ${term('wound-roll', 'wound rolls')} for hits by comparing ${term('strength', 'Strength')} to ${term('toughness', 'Toughness')}.
          Your opponent makes a ${term('save', 'save roll')} for each wound. It succeeds if it meets the
          ${term('armour-save', 'armour save')} after ${term('armour-penetration', 'armour penetration (AP)')},
          or meets an available ${term('invulnerable-save', 'invulnerable save')}. Apply the
          ${term('weapon', 'weapon')}’s ${term('damage', 'Damage')} for each failed ${term('save', 'save')}.`
      }
    ]
  },
  {
    id: 'charge',
    title: 'Charge',
    summary: prose`Declare a ${term('charge', 'charge')} with an eligible unit, roll
      ${term('charge-roll', '2D6')} for distance, then choose your ${term('target', 'targets')}.`,
    choices: [
      {
        label: prose`Choose a ${term('charge', 'charging')} unit`,
        text: prose`Normally the unit must be ${term('unengaged', 'unengaged')}, within ${term('charge', '12″')} of an enemy,
          and have neither ${term('advance', 'Advanced')} nor ${term('fall-back', 'Fallen Back')} this turn.
          Resolve each unit’s ${term('charge', 'charge')} separately.`
      },
      {
        label: prose`Choose reachable ${term('target', 'targets')}`,
        text: prose`After seeing the ${term('charge-roll', 'charge roll')}, you can choose enemy units within
          both ${term('charge', '12″')} and the ${term('charge-roll', 'rolled distance')}.
          Finish ${term('engaged', 'engaged')} with every chosen ${term('target', 'target')} and clear of other enemies.
          ${term('engagement-range', 'Engagement Range')} is ${term('engagement-range', '2″ horizontally and 5″ vertically')}.
          If you cannot reach a legal ${term('target', 'target')} or choose to pass, leave the unit in place.`
      }
    ]
  },
  {
    id: 'fight',
    title: 'Fight',
    summary: prose`Both armies ${term('pile-in', 'pile in')} first, then fight, then ${term('consolidate', 'consolidate')}.`,
    choices: [
      {
        label: term('pile-in', 'Pile in'),
        text: prose`The ${term('active-player', 'active player')} can make eligible ${term('pile-in', 'pile-in moves up to 3″')},
          then the opponent can do the same. Move legal models toward their ${term('pile-in', 'pile-in targets')}
          to bring more fighters into ${term('engagement-range', 'Engagement Range')}.`
      },
      {
        label: 'Choose who fights next',
        text: prose`Start with the ${term('active-player', 'active player')} and alternate eligible ${term('fights-first', 'Fights First')}
          units, including units that successfully ${term('charge', 'charged')}. When no eligible
          ${term('fights-first', 'Fights First')} units remain, the player whose pick is due starts the remaining fights.
          ${restriction('Every unit that can fight must do so')}. Pick ${term('melee', 'melee profiles')}
          and ${term('engaged', 'engaged')} ${term('target', 'targets')}, then use ${term('weapon-skill', 'Weapon Skill (WS)')}
          for ${term('hit-roll', 'hit rolls')}.`
      },
      {
        label: prose`${term('overrun-fight', 'Overrun')} and ${term('consolidate', 'consolidate')}`,
        text: prose`An eligible unit that lost its opponent can sometimes ${term('pile-in', 'pile in')} again
          with an ${term('overrun-fight', 'Overrun Fight')}. After fighting is resolved, eligible units can
          ${term('consolidate', 'consolidate up to 3″')}, ${term('active-player', 'active player')} first.
          Check the mode for ongoing combat, a nearby enemy or an ${term('objective', 'objective')}.
          Moving into a new enemy may let it fight back.`
      }
    ]
  }
] as const satisfies ReadonlyArray<{
  id: string;
  title: string;
  summary: RuleContent;
  choices: readonly RuleChoice[];
}>;

export const waaagh: { intro: RuleContent; choices: readonly RuleChoice[]; example: RuleContent } = {
  intro: prose`Check for ${term('waaagh', 'Waaagh!')} under a unit’s army rules. Friendly Orks with it can
    ${term('re-roll', 're-roll')} their ${term('advance', 'Advance')} dice ${timing('throughout the battle')}.
    ${term('war-cry', 'War Cry')} and certain unit abilities are how they become ${term('riled-up', 'riled up')}.`,
  choices: [
    {
      label: prose`${term('war-cry', 'War Cry')} · ${term('once-per-battle', 'once per battle')} for the army`,
      text: prose`Choose to use it ${timing('at the start of either player’s')} ${term('command-phase', 'Command phase')}.
        All friendly Orks with ${term('waaagh', 'Waaagh!')} become ${term('riled-up', 'riled up')}
        ${timing('until the end of the next')} ${term('player-turn', 'player turn')}. Mark ${term('war-cry', 'War Cry')} used.
        A unit ${term('riled-up', 'riled up')} by another source follows that source’s timing too.`
    },
    {
      label: prose`While ${term('riled-up', 'riled up')}`,
      text: prose`The unit gets a ${term('invulnerable-save', '5+ invulnerable save')} that ignores
        ${term('armour-penetration', 'armour penetration (AP)')}, and its ranged attacks gain ${term('assault', 'Assault')}.
        It can ${term('advance', 'Advance')}, fire with ${term('assault-shooting', 'Assault Shooting')}
        and still declare a legal ${term('charge', 'charge')}. ${term('fall-back', 'Falling Back')},
        ${term('disembark', 'disembarking')} and ${term('mission-action', 'mission actions')} still have their usual restrictions.`
    },
    {
      label: 'When to use it',
      text: prose`Save the army-wide ${term('war-cry', 'War Cry')} for when several mobs can reach a fight or need the
        ${term('invulnerable-save', 'invulnerable save')}. Calling it in your opponent’s ${term('command-phase', 'Command phase')}
        can protect exposed Orks through their attacks and set up your own turn.
        Check unit abilities for ways to ${term('riled-up', 'rile up')} a smaller group on a different turn.`
    }
  ],
  example: prose`Your ${term('move', '6″ Move')} Boyz are ${term('riled-up', 'riled up')}.
    They roll a ${term('dice', '2')} to ${term('advance', 'Advance')} and ${term('re-roll', 're-roll it to a 4')},
    giving them up to ${term('advance', '10″ of movement')}. They can use ${term('assault-shooting', 'Assault Shooting')},
    then roll ${term('charge-roll', '2D6')} to try a legal ${term('charge', 'charge')}.
    If a ${term('target', 'target')} ${term('charge', '7″ away')} is still there and they roll an
    ${term('charge-roll', '8')}, choose it and check that the path and final positions are legal.`
};

export const orkPhaseTips: Record<(typeof turnPhases)[number]['id'], RuleContent> = {
  command: prose`Decide on ${term('war-cry', 'War Cry')} before gaining ${term('command-points', 'CP')}
    or testing ${term('battle-shock', 'Battle-shock')}. Check which mobs can reach a useful fight and
    which ${term('objective', 'objective')} holders need their ${term('objective-control', 'OC')} this turn.`,
  movement: prose`${term('re-roll', 'Re-roll')} a low ${term('advance', 'Advance')} die when extra distance matters
    and keep the new result. ${term('riled-up', 'Rile up')} a mob before its ${term('advance', 'Advance')}
    if it needs to ${term('charge', 'charge')} afterward. A ${term('normal-move', 'Normal Move')}
    often suits a mob assigned to a ${term('mission-action', 'mission action')}.`,
  shooting: prose`Use ${term('assault-shooting', 'Assault Shooting')} with a ${term('riled-up', 'riled-up')}
    mob that ${term('advance', 'Advanced')}. If you want to ${term('charge', 'charge')} a particular unit,
    consider shooting a different ${term('target', 'target')} so casualties leave your intended ${term('charge', 'charge')} within reach.`,
  charge: prose`Position ${term('riled-up', 'riled-up')} mobs during the ${term('movement-phase', 'Movement phase')}
    for a short ${term('charge', 'charge')}. Pick which mobs go in first so a successful ${term('charge', 'charge')}
    leaves room for the rest.`,
  fight: prose`Use ${term('fights-first', 'Fights First')} to put your most exposed ${term('charge', 'charging')}
    mob into combat before it loses models. Check ${term('datasheet', 'datasheet')} and ${term('detachment', 'detachment')}
    bonuses. For example, Meganobz’ ${term('krumpin-time', 'Krumpin’ Time')} gives ${term('hit-roll', '+1 to hit')}
    in the ${term('fight-phase', 'Fight phase')} while ${term('riled-up', 'riled up')}.`
};

const intimidatingMotivation: RuleChoice = {
  label: term('intimidating-motivation', 'Intimidating Motivation'),
  text: prose`${term('once-per-battle-round', 'Once per battle round')} for the army,
    ${timing('at the start or end of this unit’s move')} in your ${term('movement-phase', 'Movement phase')},
    pick one friendly Orks unit ${term('intimidating-motivation', 'within 6″')}.
    That unit clears ${term('battle-shock', 'Battle-shock')} and is ${term('riled-up', 'riled up')}
    ${timing('until your next turn starts')}. Move the boss before a mob that needs this to
    ${term('advance', 'Advance')} and ${term('charge', 'charge')}.`
};

export const orkRileUpUnits: Readonly<Record<string, readonly RuleChoice[]>> = {
  'ghazghkull-thraka': [
    {
      label: term('makari-banner', 'Makari, Hoist Dat Banner!'),
      text: prose`${term('once-per-battle', 'Once per battle')} for the army, use this in your
        ${term('movement-phase', 'Movement phase')} to ${term('riled-up', 'rile up')} a number of friendly Orks units
        up to the current ${term('battle-round', 'battle round')} number. In ${term('battle-round', 'round 3')},
        pick ${term('makari-banner', 'up to three')}. Pick mobs before their ${term('advance', 'Advances')} if they plan to
        ${term('charge', 'charge')}, remove the ${term('makari-banner', 'Makari token')},
        and clear their status ${timing('when your next turn starts')}.`
    }
  ],
  stompa: [
    {
      label: term('waaagh-effigy', 'Waaagh! Effigy'),
      text: prose`The Stompa is ${timing('always')} ${term('riled-up', 'riled up')}, so it can
        ${term('advance', 'Advance')}, shoot and ${term('charge', 'charge')} when otherwise eligible.
        Save the army’s ${term('war-cry', 'War Cry')} for other mobs.`
    },
    {
      label: term('idol-of-belligerence', 'Idol of Belligerence'),
      text: prose`When ${term('embark', 'passengers')} are selected to ${term('disembark', 'disembark')}
        from the Stompa in your ${term('movement-phase', 'Movement phase')}, they become ${term('riled-up', 'riled up')}
        ${timing('until your next turn starts')}. If they need to ${term('charge', 'charge')}, get them out
        before the Stompa moves and check the ${term('disembark', 'disembark restrictions')}.`
    }
  ],
  warboss: [intimidatingMotivation],
  nazdreg: [intimidatingMotivation]
};
