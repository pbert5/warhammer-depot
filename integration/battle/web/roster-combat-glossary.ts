import type { RuleDefinition } from './roster-rules-glossary';

const core = (section: string, anchor: string) => ({
  label: `11th edition Core Rules ${section}`,
  href: `https://wahapedia.ru/wh40k11ed/the-rules/core-rules/#${anchor}`
});

const attacks = core('05 Attack Sequence', '05-Attack-Sequence');
const shooting = core('15.09', 'SNAP-SHOOTING');

/** Additional 11th-edition terms used by the model walkthrough. Existing core
 * and faction glossary entries stay in roster-rules-glossary.ts. */
export const combatGlossary = {
  'rapid-fire': {
    title: 'Rapid Fire',
    kind: 'ability',
    description: 'Check the range when you declare the target. At half range or closer, add the Rapid Fire value to the attacks from each copy of this weapon.',
    source: core('24', 'Core-Abilities')
  },
  'sustained-hits': {
    title: 'Sustained Hits',
    kind: 'ability',
    description: 'Each critical hit scores the listed number of extra ordinary hits. Roll to wound for those extra hits.',
    source: core('24', 'Core-Abilities')
  },
  cleave: {
    title: 'Cleave',
    kind: 'ability',
    description: 'If this weapon directs all its attacks at one target, add the printed number of attack dice per full five models in that unit when you selected it. Splitting the attacks forfeits this bonus.',
    source: core('24.06', 'Core-Abilities')
  },
  melta: {
    title: 'Melta',
    kind: 'ability',
    description: 'Check the range when you select the target. If it was within half range, add the printed Melta value to this weapon’s Damage.',
    source: core('24.25', 'Core-Abilities')
  },
  'critical-hit': {
    title: 'Critical Hit',
    kind: 'rule',
    description: 'A hit roll of an unmodified 6 is a Critical Hit. Weapon and ability rules can give Critical Hits an extra effect.',
    source: attacks
  },
  'critical-wound': {
    title: 'Critical Wound',
    kind: 'rule',
    description: 'A wound roll of an unmodified 6 is a Critical Wound. Weapon and ability rules can give Critical Wounds an extra effect.',
    source: attacks
  },
  'automatic-hit': {
    title: 'Automatic Hit',
    kind: 'rule',
    description: 'An automatic hit skips the hit roll and counts as a successful hit. It is not a Critical Hit because no unmodified hit roll of 6 was made.',
    source: attacks
  },
  'automatic-wound': {
    title: 'Automatic Wound',
    kind: 'rule',
    description: 'An automatic wound skips the wound roll and counts as a successful wound. It is not a Critical Wound because no unmodified wound roll of 6 was made.',
    source: attacks
  },
  'allocation-order': {
    title: 'Allocation Groups and Order',
    kind: 'action',
    description: 'At the Allocation Order step, the target player divides models into groups by Character status and matching Wounds, Save and Invulnerable Save characteristics, then declares the order. Groups containing wounded non-Characters go first, Character groups come after non-Characters, and wounded Character groups go before unwounded Character groups. Resolve saves and damage against the current group in that order.',
    source: core('05.03', '3.-Save-Rolls')
  },
  'casualty': {
    title: 'Casualty',
    kind: 'rule',
    description: 'A model reduced to zero wounds is destroyed and removed from the battlefield. Remove its attacks and other model-specific contributions from later steps.',
    source: core('05.04.04', 'Destroyed')
  },
  'cover-exception': {
    title: 'Cover Exceptions',
    kind: 'rule',
    description: 'Cover worsens the attacker’s Ballistic Skill by 1. Ignores Cover normally removes this effect. If the target has Stealth, Ignores Cover has no effect.',
    source: core('13.08 and 24.18', 'Benefit-of-Cover')
  },
  'plunging-fire': {
    title: 'Plunging Fire',
    kind: 'ability',
    description: 'Each ranged attack against a visible unit containing one or more models on ground level improves its Ballistic Skill by 1 if the attacking model is on a terrain section at least 3 inches high, or has TOWERING and the target is within 12 inches.',
    source: core('22.05', 'Plunging-Fire')
  },
  'snap-shots': {
    title: 'Snap Shots',
    kind: 'action',
    description: 'When a rule allows Snap Shooting, the unit can target only one visible enemy unit within 24 inches. Every attack hits only on an unmodified 6, those hits are not Critical Hits, hit rolls cannot be re-rolled, and the unit cannot start an action for the rest of the phase.',
    source: shooting
  },
  'fire-overwatch': {
    title: 'Fire Overwatch',
    kind: 'action',
    description: 'At the end of the opponent’s Movement phase, spend 1 CP to shoot with one unengaged unit. Titanic units cannot use this. Resolve Snap Shots against a single visible, eligible target within 24″.',
    source: core('15.08', 'FIRE-OVERWATCH'),
    related: ['snap-shots']
  },
  'crushing-impact': {
    title: 'Crushing Impact',
    kind: 'ability',
    description: 'Just after your Monster or Vehicle unit charges, spend 1 CP. Pick one enemy it engaged and one of your models engaged with that enemy. Roll one D6 per point of that model’s Toughness. Each 5+ inflicts one mortal wound on the enemy and each 1 inflicts one on your unit. Cap each unit’s losses at six mortal wounds.',
    source: core('15.06', 'CRUSHING-IMPACT')
  },
  'insane-bravery': {
    title: 'Insane Bravery',
    kind: 'ability',
    description: 'During your Command phase Battle-shock step, just before making a Battle-shock roll for a friendly unit, spend 1 Command Point to make that roll automatically successful. You cannot use this more than once per battle.',
    source: core('15.04', 'INSANE-BRAVERY')
  },
  'epic-challenge': {
    title: 'Epic Challenge',
    kind: 'ability',
    description: 'In the Fight phase, just after a friendly CHARACTER unit is selected to fight, spend 1 Command Point and select one CHARACTER model in that unit. Until the end of the phase, that model’s melee weapons have [PRECISION].',
    source: core('15.03', 'EPIC-CHALLENGE')
  },
  counteroffensive: {
    title: 'Counter-Offensive',
    kind: 'ability',
    description: 'In the opponent’s Fight step, just after an enemy resolves its attacks, spend 2 CP. One friendly unit eligible to fight gains Fights First for the rest of the phase. You must choose it next when you select a unit to fight.',
    source: core('15.12', 'COUNTER-OFFENSIVE')
  },
  'command-re-roll': {
    title: 'Command Re-roll',
    kind: 'ability',
    description: 'Use this 1 Command Point Stratagem after a permitted roll or test to re-roll that single roll. Check the Stratagem list for which roll types are eligible and the timing window.',
    source: core('15.02', 'COMMAND-RE-ROLL')
  },
  'heroic-intervention': {
    title: 'Heroic Intervention',
    kind: 'ability',
    description: 'At the end of the opponent’s Charge phase, spend 1 Command Point on one friendly unengaged unit within 12 inches of an enemy. Resolve a charge, choosing Leap to Defend so only enemy units that charged this phase can be targets, or Into the Fray for +1 Command Point, which caps the charge roll at 6 and allows enemy targets within 6 inches. VEHICLE units must also be CHARACTER/WALKER units.',
    source: core('15.11', 'HEROIC-INTERVENTION')
  },
  'tactical-disembark': {
    title: 'Tactical Disembark',
    kind: 'action',
    description: 'Use Tactical Disembark when the Transport remained stationary or has not yet been selected to move this phase and the unit can be set up legally. Set up each model wholly within 3 inches, then select the unit to make a Normal or Advance Move.',
    source: core('18.04', 'Disembarking')
  },
  'rapid-disembark': {
    title: 'Rapid Disembark',
    kind: 'action',
    description: 'If the Transport made a Normal or Ingress Move this phase, Rapid Disembark is required. Set up each model wholly within 3 inches. Afterward, the unit cannot declare a charge until the end of the turn. After an Ingress Move, it follows that Transport’s arrival restrictions.',
    source: core('18.04', 'Disembarking')
  },
  'combat-disembark': {
    title: 'Combat Disembark',
    kind: 'action',
    description: 'When neither Rapid nor Tactical Disembark is possible, roll one hazard die per model. Place survivors wholly within 6″ of the Transport. They may engage enemies already engaged with the Transport. The unit becomes Battle-shocked and cannot charge this turn.',
    source: core('18.04', 'Disembarking')
  },
  'emergency-disembark': {
    title: 'Emergency Disembark',
    kind: 'action',
    description: 'When a Transport is destroyed, roll one hazard die per passenger before removing it. Set survivors up wholly within 6″ and within 3″ if possible. Keep them unengaged where possible. Destroy models that cannot be placed. The unit becomes Battle-shocked and cannot charge this turn.',
    source: core('18.05', 'Emergency-Disembark')
  },
  'ingress-move': {
    title: 'Ingress Move',
    kind: 'action',
    description: 'A Strategic Reserves unit arrives with an Ingress Move. Set it up wholly within 6 inches of one or more battlefield edges and more than 8 inches from every enemy, with additional deployment-zone restrictions before the third Battle round. Until the next Charge phase it cannot make another type of move.',
    source: core('20.04', 'Ingress-Move')
  }
} as const satisfies Record<string, RuleDefinition>;
