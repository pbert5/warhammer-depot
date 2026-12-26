export type RuleChoice = {
  label: string;
  text: string;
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
    text: 'Pick a mission and check its deployment map, terrain, objectives and scoring. Declare leader attachments, passengers and reserves at the mission’s required steps, then deploy and determine who goes first.'
  },
  {
    label: 'Battle round',
    text: 'Each player takes one turn in the same order each round. Resolve start-of-round and start-of-turn effects before the first phase. Both players can fight during either turn.'
  },
  {
    label: 'Objectives and scoring',
    text: 'At the end of each phase and turn, total each side’s Objective Control (OC) in range. The higher total controls the objective. For terrain objectives, count models inside the terrain area. Check your mission for when to score and when the battle ends.'
  }
];

export const turnPhases = [
  {
    id: 'command',
    title: 'Command',
    summary: 'Use start-of-phase abilities, gain Command Points and check Battle-shock.',
    choices: [
      {
        label: 'Command Points',
        text: 'Each player gains 1 CP in this phase. Spend CP on Stratagems at their listed timing, including reactions during your opponent’s turn.'
      },
      {
        label: 'Battle-shock',
        text: 'Test each of your units that is already Battle-shocked or at or below half strength. Roll 2D6 and meet or beat a Leadership value in the unit to pass and clear Battle-shock. A Battle-shocked unit contributes no OC, cannot perform mission actions and cannot be targeted by your Stratagems.'
      },
      {
        label: 'Command abilities and scoring',
        text: 'Resolve other Command abilities after Battle-shock. At the end of the phase, check Command-phase effects and any scoring your mission calls for.'
      }
    ]
  },
  {
    id: 'movement',
    title: 'Movement',
    summary: 'Choose an eligible move for each unit. Check coherency, terrain and what the move allows later in the turn.',
    choices: [
      {
        label: 'Remain Stationary',
        text: 'Leave the unit in place. Useful when it already holds an objective, is positioned to shoot or wants to stay engaged.'
      },
      {
        label: 'Normal Move',
        text: 'An unengaged unit can move up to its Move (M) value in inches and must finish unengaged. This generally keeps shooting, charging and mission actions available.'
      },
      {
        label: 'Advance',
        text: 'An unengaged unit can roll 1D6 and add the result to its Move. Finish unengaged. Shooting normally requires Assault afterward, and charging or starting a mission action needs a specific exception.'
      },
      {
        label: 'Fall Back',
        text: 'An engaged unit can move up to its Move value to get clear. Choose Ordered Retreat or Desperate Escape. A Battle-shocked unit must use Desperate Escape. You can pass through enemies that way, but roll a D6 per model first. Each 1–2 inflicts one mortal wound, or three if every model is a Monster or Vehicle. Test for Battle-shock afterward if the unit is unshocked. Falling Back normally prevents shooting, charging and starting mission actions this turn.'
      },
      {
        label: 'Disembark or bring in reserves',
        text: 'Passengers can usually disembark before their transport moves and then make a Normal Move or Advance. Getting out after the transport’s Normal Move normally rules out charging. To bring in reserves, check the unit’s arrival rule and the mission’s round, board edge and enemy distance limits.'
      }
    ]
  },
  {
    id: 'shooting',
    title: 'Shooting',
    summary: 'Take one eligible unit at a time. Pick its shooting type, weapons and targets before rolling.',
    choices: [
      {
        label: 'Choose how to shoot',
        text: 'Use Normal Shooting when unengaged and you did not Advance or Fall Back. After Advancing, use Assault Shooting with Assault weapons. Close-quarters, Indirect Fire and eligible Monsters or Vehicles have their own conditions. If a unit needs to start a mission action, check that action’s timing before shooting.'
      },
      {
        label: 'Declare targets',
        text: 'Pick one enemy unit per ranged weapon. You can split different weapons between enemy units. Normally each target must be visible, in range and unengaged. Finish resolving the unit’s attacks against one target before moving on to its next target.'
      },
      {
        label: 'Resolve attacks',
        text: 'Roll the weapon’s Attacks (A) in dice and use Ballistic Skill (BS) to hit. Roll hits to wound by comparing Strength to Toughness. Each save roll can pass on the invulnerable save or on the armour save after armour penetration (AP). Apply the weapon’s Damage for failed saves.'
      }
    ]
  },
  {
    id: 'charge',
    title: 'Charge',
    summary: 'Declare with an eligible unit, roll 2D6 for distance, then decide where to charge.',
    choices: [
      {
        label: 'Choose a charging unit',
        text: 'Normally the unit must be unengaged, within 12″ of an enemy and have neither Advanced nor Fallen Back this turn. Resolve each unit’s charge separately.'
      },
      {
        label: 'Choose reachable targets',
        text: 'After seeing the roll, you can choose enemy units within both 12″ and the rolled distance. Finish engaged with every chosen target and clear of other enemies. Engagement Range is 2″ horizontally and 5″ vertically. If you cannot reach a legal target or choose to pass, leave the unit in place.'
      }
    ]
  },
  {
    id: 'fight',
    title: 'Fight',
    summary: 'Both armies pile in first, then fight, then consolidate.',
    choices: [
      {
        label: 'Pile in',
        text: 'The active player can make eligible pile-in moves up to 3″, then the opponent can do the same. Move legal models toward their pile-in targets to bring more fighters into range.'
      },
      {
        label: 'Choose who fights next',
        text: 'Start with the active player and alternate eligible Fights First units, including units that successfully charged. When no eligible Fights First units remain, the player whose pick is due starts the remaining fights. Every unit that can fight must do so. Pick melee profiles and engaged targets, then use Weapon Skill (WS) for hit rolls.'
      },
      {
        label: 'Overrun and consolidate',
        text: 'An eligible unit that lost its opponent can sometimes pile in again with an Overrun Fight. After fighting is resolved, eligible units can consolidate up to 3″, active player first. Check the mode for ongoing combat, a nearby enemy or an objective. Moving into a new enemy may let it fight back.'
      }
    ]
  }
] as const satisfies ReadonlyArray<{
  id: string;
  title: string;
  summary: string;
  choices: readonly RuleChoice[];
}>;

export const waaagh: { intro: string; choices: readonly RuleChoice[]; example: string } = {
  intro: 'Check for Waaagh! under a unit’s army rules. Friendly Orks with it can re-roll their Advance dice throughout the battle. War Cry and certain unit abilities are how they become riled up.',
  choices: [
    {
      label: 'War Cry · once per battle for the army',
      text: 'Choose to use it at the start of either player’s Command phase. All friendly Orks with Waaagh! become riled up until the end of the next player turn. Mark War Cry used. A unit riled up by another source follows that source’s timing too.'
    },
    {
      label: 'While riled up',
      text: 'The unit gets a 5+ invulnerable save that ignores armour penetration (AP), and its ranged attacks gain Assault. It can Advance in Movement, shoot in Shooting and still declare a legal charge in Charge. Falling Back, disembarking and mission actions still have their usual restrictions.'
    },
    {
      label: 'When to use it',
      text: 'Save the army-wide War Cry for when several mobs can reach a fight or need the save. Calling it in your opponent’s Command phase can protect exposed Orks through their attacks and set up your own turn. Check unit abilities for ways to rile up a smaller group on a different turn.'
    }
  ],
  example: 'Your 6″ Move Boyz are riled up. They roll a 2 to Advance and re-roll it to a 4, giving them up to 10″ of movement. They can fire their guns, then roll 2D6 to try a legal charge. If a target 7″ away is still there and they roll an 8, choose it and check that the path and final positions are legal.'
};

export const orkPhaseTips: Record<(typeof turnPhases)[number]['id'], string> = {
  command: 'Decide on War Cry before gaining CP or testing Battle-shock. Check which mobs can reach a useful fight and which objective holders need their OC this turn.',
  movement: 'Re-roll a low Advance die when extra distance matters and keep the new result. Rile up a mob before its Advance if it needs to charge afterward. A Normal Move often suits a mob assigned to a mission action.',
  shooting: 'Use Assault Shooting with a riled-up mob that Advanced. If you want to charge a particular unit, consider shooting a different target so casualties leave your intended charge within reach.',
  charge: 'Position riled-up mobs during Movement for a short charge. Pick which mobs go in first so a successful charge leaves room for the rest.',
  fight: 'Use Fights First to put your most exposed charging mob into combat before it loses models. Check datasheet and detachment bonuses, such as the Meganobz’ +1 to hit in the Fight phase while riled up.'
};

const intimidatingMotivation: RuleChoice = {
  label: 'Intimidating Motivation',
  text: 'Once per battle round for the army, at the start or end of this unit’s move in your Movement phase, pick one friendly Orks unit within 6″. That unit clears Battle-shock and is riled up until your next turn starts. Move the boss before a mob that needs this to Advance and charge.'
};

export const orkRileUpUnits: Readonly<Record<string, readonly RuleChoice[]>> = {
  'ghazghkull-thraka': [
    {
      label: 'Makari, Hoist Dat Banner!',
      text: 'Once per battle for the army, use this in your Movement phase to rile up a number of friendly Orks units up to the current battle round number. In round 3, pick up to three. Pick mobs before their Advances if they plan to charge, remove the Makari token, and clear their status when your next turn starts.'
    }
  ],
  stompa: [
    {
      label: 'Waaagh! Effigy',
      text: 'The Stompa is always riled up, so it can Advance, shoot and charge when otherwise eligible. Save the army’s War Cry for other mobs.'
    },
    {
      label: 'Idol of Belligerence',
      text: 'When passengers are selected to disembark from the Stompa in your Movement phase, they become riled up until your next turn starts. If they need to charge, get them out before the Stompa moves and check the disembark restrictions.'
    }
  ],
  warboss: [intimidatingMotivation],
  nazdreg: [intimidatingMotivation]
};
