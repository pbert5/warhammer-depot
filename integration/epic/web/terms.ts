export type EpicTerm = {
  summary: string;
  details: string[];
};

// Explanations are written for the in-app reference. They describe the
// third-edition profile language without sending the reader to another site.
export const terms: Record<string, EpicTerm> = {
  Speed: {
    summary: 'The distance the unit can move under normal orders.',
    details: [
      'On Overwatch, move up to 5cm and re-roll missed shooting dice. On March orders you can cover three times the normal distance, but give up shooting and cannot move in the Assault phase.',
      'Assault orders allow a normal move and another move towards the enemy in the Assault phase. Halve Firepower in the Shooting phase.'
    ]
  },
  Range: {
    summary: 'Measure from the firing unit to its target in centimetres.',
    details: [
      'A single number gives maximum range. Two distances mark the inner and outer limits of the weapon’s reach.',
      'Only units in range with a line of fire contribute to a normal attack. Artillery can shoot over an obstruction.'
    ]
  },
  Firepower: {
    summary: 'How much this unit contributes when its detachment shoots.',
    details: [
      'Add the Firepower of the units able to shoot at the target. Apply the effects of orders and blast markers, then use the Firepower table to find how many dice to roll.',
      'The same total can give different numbers of dice against targets in the open, in cover or on the march. Each die must meet the target’s Armour.'
    ]
  },
  Assault: {
    summary: 'The unit’s strength when it charges or is drawn into close combat.',
    details: [
      'Add the Assault values of the units in contact, then include support. Compare the two sides’ totals to determine the close combat bonus.',
      'An eligible supporting unit normally adds one. Close Support lets it contribute its Firepower instead.'
    ]
  },
  Armour: {
    summary: 'The minimum score on a D6 that an attacker needs for an ordinary shooting hit.',
    details: [
      'The attacker rolls to hit. Higher Armour makes a unit harder to damage. Anti-tank attacks use a fixed 4+ instead.',
      'A unit with the Save ability can make a separate roll to cancel a hit.'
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
    details: [
      'Resolve two Anti-tank shots. Each shot hits on a 4+ regardless of the target’s Armour or cover, and the shooter specifies whether the shots target infantry or vehicles.'
    ]
  },
  'D3 x Anti-tank': {
    summary: 'A random number of anti-tank shots.',
    details: [
      'Roll a D3 to determine the number of Anti-tank shots, then resolve each shot. Anti-tank shots hit on a 4+ regardless of Armour or cover.'
    ]
  },
  Barrage: {
    summary: 'An area attack that places a template over the target.',
    details: [
      'Place the Barrage template over the target detachment and fit as many units as possible beneath it. Each infantry unit needs at least three troopers covered, while any part of a vehicle or war engine counts.',
      'The number of covered units becomes the barrage Firepower. Add it to the attack’s firepower. Ordinary casualty allocation still applies.'
    ]
  },
  'Heavy Barrage': {
    summary: 'A barrage that doubles the Firepower from its template.',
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
  'Mega Cannon': {
    summary: 'Roll to hit each unit beneath the barrage template.',
    details: [
      'Ignore the Armour bonus for cover. Each Mega Cannon fired places an additional blast marker on the target detachment, even if no hits are scored.'
    ]
  },
  Artillery: {
    summary: 'Fire over intervening terrain without a direct line of fire.',
    details: [
      'Choose an enemy detachment within range. Obstructions do not block the shot, but the printed range limits still apply.',
      'Artillery describes how the unit can aim. Its Firepower entry tells you whether to count normal fire, use a barrage template or resolve another weapon effect.'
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
    summary: 'Double this unit’s Assault and give it a Save.',
    details: [
      'When the unit takes a hit, a roll of 4+ on a D6 cancels it. A successful Save still leaves the detachment’s blast markers in place.'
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
    summary: 'Add 1 to Firepower and set Range to 45cm.',
    details: ['Halve Assault, rounding up. Space Marines with Heavy Weapons lose Rapid Fire.']
  },
  'Assault (specialist)': {
    summary: 'An assault specialist gains 1 Assault and has a 15cm weapon range.',
    details: [
      'If the unit also has Heavy Weapons, keep the 45cm range. Add 1 to Assault before halving and rounding up.'
    ]
  },
  'no Rapid Fire': {
    summary: 'This variant loses the Rapid Fire ability of its base profile.',
    details: [
      'Heavy Weapons troops use their improved Firepower on Overwatch without the Rapid Fire multiplier.'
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
    details: [
      'The number in parentheses is the transport capacity. Transport procedures determine what happens if the carrier is destroyed.'
    ]
  },
  'Transport (2)': {
    summary: 'Carries two eligible units.',
    details: [
      'The number in parentheses is the transport capacity. Transported units must meet the army’s eligibility and embarkation rules.'
    ]
  },
  'Transport (4)': {
    summary: 'Carries four eligible units.',
    details: [
      'The number in parentheses is the transport capacity. Transport procedures determine losses if the carrier is destroyed.'
    ]
  },
  'Transport (6)': {
    summary: 'Carries six eligible units.',
    details: [
      'The number in parentheses is the transport capacity. Use the transport rules for embarking, disembarking and destruction.'
    ]
  },
  Transport: {
    summary: 'A vehicle that carries other units.',
    details: [
      'The number in parentheses gives the number of infantry units it can carry. Picking up or setting down costs 5cm of movement for both transport and passenger. A unit can mount and dismount in one turn for 10cm each.',
      'Passengers normally cannot act on board. Open Top is an exception. If the transport is destroyed, roll for each passenger. On 4–6 it survives and deploys in contact. On 1–3 it is destroyed.'
    ]
  },
  'Open Top': {
    summary: 'Up to half the carrier’s infantry capacity can shoot or fight from on board.',
    details: [
      'If a Barrage or Heavy Barrage hits the vehicle, it also hits the passengers automatically.'
    ]
  },
  Tunneller: {
    summary: 'A tunnelling vehicle delivers its passengers from underground.',
    details: [
      'Assign passengers to vehicles before deployment. Use the Drop Pod landing procedure and replace the counter with the tunneller.',
      'The vehicle stays on the table and continues to act. In a Planetary Assault it does not count as a Drop Pod.'
    ]
  },
  Psyker: {
    summary: 'The side with more Psykers in a close combat or firefight gets a +1 modifier.',
    details: [
      'Count supporting Psykers too. Fate cards allow Psykers to launch psychic blasts or counter an enemy blast.'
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
    summary: 'Jump troops can pass over terrain during a move.',
    details: [
      'Double normal Speed. In the Assault phase, triple normal Speed when charging into close combat.',
      'Jump Packs ignore terrain while moving, unless they end their move in it.'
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
    summary: 'The Daemon Prince takes its abilities from its army list.',
    details: [
      'In the Chaos Black Crusade list, the 45-point Prince is a Supreme Commander. Choose up to two upgrades.',
      'Assault costs 2 points, Psyker 10, Rampage 2 and Skimmer 3. The Special label alone does not grant a Save.'
    ]
  },
  'Weapon options': {
    summary: 'A Mekboy Speedsta can swap its standard armament for a specialised weapon.',
    details: [
      'In the Kult of Speed, the basic Speedsta costs 16 points. A Death Ray or a Lifta-Droppa adds 22 points. Pick one weapon for a total of 38 points.',
      'The priced weapon choices in the detachment already include the Speedsta.'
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
    details: ['Siege units count as having Close Support.', 'Their Range is reduced to 15cm.']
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
