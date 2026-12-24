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
      'Anti-tank shots hit on a 4+ regardless of the target’s Armour value or cover. The number before the term shows how many shots are available.',
      'The shooter specifies whether the shots target infantry or vehicles, then allocates casualties using the Anti-tank procedure. Anti-tank can target infantry or war engines as well as vehicles.'
    ]
  },
  '2 x Anti-tank': {
    summary: 'Two anti-tank shots.',
    details: ['Resolve two Anti-tank shots. Each shot hits on a 4+ regardless of the target’s Armour or cover, and the shooter specifies whether the shots target infantry or vehicles.']
  },
  'D3 x Anti-tank': {
    summary: 'A random number of anti-tank shots.',
    details: ['Roll a D3 to determine the number of Anti-tank shots, then resolve each shot. Anti-tank shots hit on a 4+ regardless of Armour or cover.']
  },
  Barrage: {
    summary: 'An area attack that places a template over the target.',
    details: [
      'Place the Barrage template over the target detachment and fit as many units as possible beneath it. Each infantry unit needs at least three troopers covered, while any part of a vehicle or war engine counts.',
      'The number of covered units becomes the barrage Firepower. Add it to the attack’s firepower; the template determines the value, not which casualties are removed.'
    ]
  },
  'Heavy Barrage': {
    summary: 'A larger, more powerful barrage attack.',
    details: [
      'Count the units under the Barrage template as for Barrage, then double that number for the Heavy Barrage Firepower.',
      'A vehicle must spend its next turn reloading after firing. A war engine carries enough ammunition to fire every turn.'
    ]
  },
  Disrupt: {
    summary: 'A weapon that is particularly effective at disrupting formations.',
    details: [
      'Roll a D6 for each Disrupt weapon fired. Each result of 4, 5 or 6 places one Blast marker on the target detachment.',
      'Disrupt inflicts no other damage. The extra marker is in addition to markers caused by the rest of the attack.'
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
      'Treat a Deathstrike Missile as a Vortex Missile that inflicts D6 Anti-tank shots instead of Death Ray shots.',
      'It is a one-shot missile. Anti-tank shots hit on 4+ regardless of Armour or cover, and the firing player chooses infantry or vehicles as the target type.'
    ]
  },
  Flak: {
    summary: 'Anti-aircraft fire against Flyers.',
    details: [
      'When flyer missions are declared, a detachment with Flak may go on alert with special orders. A Flak unit on alert cannot move or fire in the Shooting phase.',
      'It fires in the Movement phase at an enemy flight path within range, rolling one D6 per point of Firepower. After those dice, it has completed its firing for the turn.'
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
      'Heavy Weapons is a specialist configuration. A unit with Heavy Weapons cannot use Rapid Fire.',
      'The army list supplies the changed profile for the specialist. This glossary entry does not add a separate attack.'
    ]
  },
  Stubborn: {
    summary: 'A unit that refuses to give way.',
    details: ['A Stubborn unit may re-roll a failed Leadership test. The second result stands.']
  },
  'Supreme Commander': {
    summary: 'A senior commander who can coordinate the army.',
    details: [
      'Any detachment whose HQ is within 30cm of the Supreme Commander becomes Stubborn and may re-roll Leadership tests.',
      'If the Supreme Commander unit itself fights in close combat or contributes Firepower to a firefight, you may re-roll that combat’s dice. You must keep the second result.'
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
      'The number in parentheses gives the number of infantry units it can carry. Picking up or setting down costs 5cm of movement for both transport and passenger; a unit can mount and dismount in one turn for 10cm each.',
      'Transported units cannot act while aboard. If the transport is destroyed, roll for each passenger: 4–6 survives and deploys in contact, while 1–3 is destroyed.'
    ]
  },
  'Open Top': {
    summary: 'A transport without a fully enclosed fighting compartment.',
    details: [
      'Open Top is a transport note for a vehicle whose passengers are exposed. It does not change the listed capacity.',
      'Resolve carrying, movement costs and destruction with the normal Transport procedure unless the army entry gives an additional exception.'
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
      'Roll a number of dice equal to the unit’s Firepower. Discard any 6s, then discard misses and allocate the remaining hits as for a normal Firepower attack.',
      'Do not use the ordinary Firepower table for this attack. It is an experimental vehicle variant rule in the Compendium.'
    ]
  },
  Infiltrators: {
    summary: 'A unit trained to operate ahead of the main force.',
    details: [
      'An Infiltrators unit counts as within command distance while within 60cm of its HQ.',
      'It may deploy up to 30cm outside the normal deployment zone, or add 30cm to its first move if held back. If more than 30cm from its HQ, it is still destroyed when broken in close combat or a firefight.'
    ]
  },
  'Jump Packs': {
    summary: 'Jump troops that trade terrain freedom for a long leap.',
    details: [
      'Double normal Speed. In the Assault phase, triple normal Speed when charging into close combat.',
      'Jump Packs ignore terrain while moving, but cannot end their move in that terrain.'
    ]
  },
  Flyer: {
    summary: 'An aircraft that operates above the battlefield.',
    details: [
      'Flyers remain off the table until their mission is declared. Each detachment flies one Ground Attack, Intercept or Transport mission per turn, then misses its next turn to rearm and refuel.',
      'On a Ground Attack they enter from a table edge, move straight ahead with unlimited movement, attack within their forward 90° arc, then leave the table. In an Intercept, the two Dogfight numbers are Intercept and Gunnery values.'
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
  },
  Fast: {
    summary: 'A lighter vehicle variant with more movement.',
    details: [
      'Fast increases Speed by 5cm and reduces Firepower by 1.',
      'If that would reduce Firepower to 0, reduce Armour by 1 instead.'
    ]
  },
  'Tank Destroyer': {
    summary: 'A vehicle variant built to kill armoured targets.',
    details: [
      'Ignore the original Firepower value. A Tank Destroyer counts as armed with an Anti-tank super-heavy weapon.',
      'Its range comes from the unit profile and its Anti-tank shots hit on 4+ regardless of Armour or cover.'
    ]
  },
  Siege: {
    summary: 'A close-support vehicle variant for assaults on fortifications.',
    details: [
      'Siege units count as having Close Support.',
      'Their Range is reduced to 15cm.'
    ]
  },
  Ravenwing: {
    summary: 'A Dark Angels bike or skimmer formation using Dodge orders.',
    details: [
      'On Dodge orders, Ravenwing may move normally in the Movement phase.',
      'All units add +1 to Armour up to 6+, but halve Firepower, rounding up.'
    ]
  },
  'Space Wolves': {
    summary: 'A Space Wolves unit with extra close-combat ferocity.',
    details: [
      'A Space Wolves unit adds +1 to Assault after applying Hero doubling or Heavy Weapons halving.',
      'This ability applies to Space Wolves infantry, Bikes, Attack Bikes and Land Speeders. Their armoured vehicles and Dreadnoughts do not gain it.'
    ]
  }
};
