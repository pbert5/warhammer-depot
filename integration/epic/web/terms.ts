export type EpicTerm = {
  summary: string;
  details: string[];
};

// Explanations are written for the in-app reference. They describe the
// third-edition profile language without sending the reader to another site.
export const terms: Record<string, EpicTerm> = {
  Speed: {
    summary: 'How far a unit can move while still firing effectively.',
    details: [
      'The value is measured in centimetres. A unit may move farther, but its shooting is less effective after doing so.',
      'Special abilities such as Skimmer, Cavalry and Tunneller can change how movement interacts with terrain or an assault.'
    ]
  },
  Range: {
    summary: 'The maximum distance of the unit’s ordinary weapons.',
    details: [
      'Ranges are measured in centimetres from the firing unit to its target.',
      'A dash means the unit has no ordinary ranged attack. Unlimited means the listed weapon is not limited by distance, subject to line of fire and the weapon rules.'
    ]
  },
  Firepower: {
    summary: 'The unit’s effectiveness when it shoots.',
    details: [
      'A number is the unit’s normal shooting firepower. Special weapon words replace that number when the attack uses a different procedure.',
      'Firepower is also used by Close Support units when they lend support in close combat.'
    ]
  },
  Assault: {
    summary: 'The unit’s effectiveness in close combat.',
    details: [
      'It is used when the unit charges or is charged. Assault values are separate from shooting firepower.',
      'Hero and Rampage can modify how many dice a unit rolls in an assault.'
    ]
  },
  Armour: {
    summary: 'The target number needed to hit the unit with shooting.',
    details: [
      'Roll a D6 for each applicable hit. A result equal to or higher than the armour value scores the hit.',
      'A Save is an additional protection that can discount a hit after it is inflicted.'
    ]
  },
  Save: {
    summary: 'A special saving throw against every hit.',
    details: [
      'After a hit is inflicted, a unit with Save may roll a D6. A result of 4, 5 or 6 discounts that hit completely.',
      'Blast markers are still placed when a unit makes a successful Save.'
    ]
  },
  'Anti-tank': {
    summary: 'A weapon intended to penetrate armoured targets.',
    details: [
      'Anti-tank attacks use the anti-tank procedure instead of ordinary firepower. The number before the term shows how many anti-tank shots are available.',
      'The target’s armour still matters. Follow the anti-tank weapon procedure for modifiers and special cases.'
    ]
  },
  '2 x Anti-tank': {
    summary: 'Two anti-tank shots.',
    details: ['Each shot uses the Anti-tank weapon procedure. The two shots may be resolved against eligible targets according to the attack rules.']
  },
  'D3 x Anti-tank': {
    summary: 'A random number of anti-tank shots.',
    details: ['Roll a D3 to determine how many anti-tank shots the weapon makes, then resolve each shot with the Anti-tank procedure.']
  },
  Barrage: {
    summary: 'An area attack that places a template over the target.',
    details: [
      'A Barrage uses the barrage template and can affect several units in a packed formation.',
      'Barrage fire is especially useful for disrupting groups. Resolve the template and blast markers using the shooting rules.'
    ]
  },
  'Heavy Barrage': {
    summary: 'A larger, more powerful barrage attack.',
    details: [
      'Heavy Barrage uses the larger barrage template and is resolved as a super-heavy weapon.',
      'It can affect a wider area than ordinary Barrage. Use the template and blast-marker rules for the attack.'
    ]
  },
  Disrupt: {
    summary: 'A weapon that is particularly effective at disrupting formations.',
    details: [
      'Disrupt fire places an additional blast marker when it scores a hit, making it useful for breaking up formations.',
      'Resolve the attack using the Disrupt weapon procedure and then apply ordinary hit and blast-marker effects.'
    ]
  },
  Artillery: {
    summary: 'A unit operating a long-range indirect-fire weapon.',
    details: [
      'Artillery can fire over intervening terrain when the shooting rules permit, but it is not built for direct close combat.',
      'Protect artillery from assaults and use its range to support the rest of the detachment.'
    ]
  },
  'Close Support': {
    summary: 'A short-ranged unit whose firepower helps an assault.',
    details: [
      'When supporting a close combat, a Close Support unit contributes its Firepower value instead of the normal +1 support bonus.',
      'If the enemy attacks that unit directly, it uses its Assault value as usual.'
    ]
  },
  'Deathstrike Missile': {
    summary: 'A one-use strategic missile attack.',
    details: [
      'The Deathstrike launcher uses the Deathstrike Missile procedure instead of ordinary firepower.',
      'It is a high-impact, limited-use weapon. Check the launch and blast-marker procedure before resolving it.'
    ]
  },
  Flak: {
    summary: 'Anti-aircraft fire against Flyers.',
    details: [
      'Flak units can fire at Flyers. Roll one die for each point of Firepower and score hits using the Flyer’s armour value.',
      'Flak is specialist anti-aircraft fire and does not replace the unit’s ordinary ground-targeting procedure.'
    ]
  },
  Hero: {
    summary: 'An exceptional fighter or commander.',
    details: [
      'A Hero doubles its Assault value when fighting in close combat.',
      'Apply the doubling after other applicable halving or doubling effects in the order specified by the rules.'
    ]
  },
  Cavalry: {
    summary: 'Fast assault troops that count as vehicles.',
    details: [
      'Cavalry double their Speed and triple it when charging into close combat.',
      'They count as vehicles for terrain and cover, and add +1 to Armour up to a maximum of 6+.'
    ]
  },
  'Rapid Fire': {
    summary: 'A disciplined unit can pour fire into an enemy on Overwatch.',
    details: [
      'A unit with Rapid Fire doubles its Firepower while it is on Overwatch.',
      'A unit with the Heavy Weapons specialisation cannot use Rapid Fire.'
    ]
  },
  'Heavy Weapons': {
    summary: 'A weapon specialisation that prevents Rapid Fire.',
    details: [
      'A unit with Heavy Weapons cannot use Rapid Fire, even if Rapid Fire appears elsewhere in its profile.',
      'Resolve the unit’s listed weapon using its normal shooting procedure.'
    ]
  },
  Stubborn: {
    summary: 'A unit that refuses to give way.',
    details: ['A Stubborn unit may re-roll a failed Leadership test. The second result stands.']
  },
  'Supreme Commander': {
    summary: 'A senior commander who can coordinate the army.',
    details: [
      'Supreme Commander is a command ability used by the army’s senior leader.',
      'Apply the command and initiative benefits described in the army and command rules. It is not an extra shooting attack.'
    ]
  },
  Rampage: {
    summary: 'A berserk close-combat unit.',
    details: [
      'A Rampage unit rolls two dice to score hits in close combat instead of one.',
      'It may not retreat from combat. If it loses the close combat, it is caught and destroyed.'
    ]
  },
  Skimmer: {
    summary: 'A low-flying unit that can cross terrain and pop up to shoot.',
    details: [
      'A Skimmer may ignore terrain while moving, but it still tests if it starts or ends its move in dangerous terrain.',
      'During shooting it may pop up above blocking terrain to trace fire. A popped-up Skimmer can also be shot at over intervening terrain, then returns to ground level at the end of the phase.'
    ]
  },
  'Transport (1)': {
    summary: 'Carries one eligible unit.',
    details: ['The number in parentheses is the transport capacity. Transport procedures determine what happens if the carrier is destroyed.']
  },
  'Transport (2)': {
    summary: 'Carries two eligible units.',
    details: ['The number in parentheses is the transport capacity. Transported units must meet the army’s eligibility and embarkation rules.']
  },
  'Transport (4)': {
    summary: 'Carries four eligible units.',
    details: ['The number in parentheses is the transport capacity. Transport procedures determine losses if the carrier is destroyed.']
  },
  'Transport (6)': {
    summary: 'Carries six eligible units.',
    details: ['The number in parentheses is the transport capacity. Use the transport rules for embarking, disembarking and destruction.']
  },
  Transport: {
    summary: 'A vehicle that carries other units.',
    details: [
      'The number in parentheses gives the transport capacity. Only eligible units may be carried.',
      'If a transport is destroyed, resolve the transported units using the transport procedure rather than treating them as ordinary hits.'
    ]
  },
  'Open Top': {
    summary: 'A transport without a fully enclosed fighting compartment.',
    details: [
      'Open-top transports expose their passengers to greater danger when the carrier is attacked.',
      'Use the Open Top transport procedure when resolving hits against transported units.'
    ]
  },
  Tunneller: {
    summary: 'A unit that can travel beneath the battlefield.',
    details: [
      'Tunnellers use the tunnelling rules to enter or cross the table rather than relying on ordinary movement.',
      'Resolve emergence, placement and any dangerous-terrain effects using the Tunneller procedure.'
    ]
  },
  Psyker: {
    summary: 'A unit with psychic abilities.',
    details: [
      'A Psyker can use its psychic power during the phase and at the range specified by the army rules.',
      'Psychic powers are resolved with the Psyker procedure. The profile marker alone does not specify which power is available.'
    ]
  },
  'Anti-personnel': {
    summary: 'A weapon designed to attack infantry and lightly protected targets.',
    details: [
      'Anti-personnel attacks use the anti-personnel weapon procedure rather than ordinary firepower.',
      'Check the weapon entry for its target restrictions and any effect on blast markers.'
    ]
  },
  Infiltrators: {
    summary: 'A unit trained to operate ahead of the main force.',
    details: [
      'Infiltrators can deploy and move into positions that ordinary units cannot reach before the battle begins.',
      'Use the Infiltrators deployment and movement restrictions when setting up the force.'
    ]
  },
  Flyer: {
    summary: 'An aircraft that operates above the battlefield.',
    details: [
      'Flyers use their own movement and attack procedures. Their Speed is shown as Flyer rather than a ground distance.',
      'Flak weapons are designed to engage Flyers. Apply the Flyer and interception rules for the phase.'
    ]
  },
  Special: {
    summary: 'A profile entry that refers to a named weapon or ability.',
    details: ['Read the named weapon or ability beside the profile. This label does not itself grant a universal rule.']
  },
  'Weapon options': {
    summary: 'A profile note describing an optional weapon configuration.',
    details: [
      'Weapon options indicate that the unit can be equipped in more than one way.',
      'Use the detachment list and the unit’s full entry to determine which options are available and how they change the profile.'
    ]
  }
};
