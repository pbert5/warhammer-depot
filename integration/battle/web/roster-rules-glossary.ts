export type RuleTermKind = 'action' | 'ability' | 'stat' | 'restriction' | 'timing' | 'rule';

export type RuleDefinition = {
  title: string;
  kind: RuleTermKind;
  description: string;
  source: { label: string; href: string };
  related?: readonly string[];
};

const coreSource = (section: string, anchor: string) => ({
  label: `11th edition Core Rules ${section}`,
  href: `https://wahapedia.ru/wh40k11ed/the-rules/core-rules/#${anchor}`
});

const profiles = coreSource('02.02', '2.-Profiles');
const engagement = coreSource('03.04', 'Engagement');
const selectingTargets = coreSource('04.02', '2.-Select-Targets');
const inflictingDamage = coreSource('05.04', '4.-Inflict-Damage');
const fallingBack = coreSource('09.07', 'FALL-BACK-MOVE');
const closeQuartersShooting = coreSource('10.06', 'CLOSE-QUARTERS-SHOOTING');
const chargeStep = coreSource('11.02', '2.-Charge-Step');

export const coreGlossary = {
  wounds: {
    title: 'Wounds (W)',
    kind: 'stat',
    description: 'Start with the Wounds value on the model’s profile. Each point of damage that gets through removes one wound. At zero wounds the model is destroyed. A successful wound roll in an attack still allows a save unless a rule says otherwise.',
    source: profiles,
    related: ['wound-roll', 'save', 'damage', 'mortal-wound']
  },
  mission: {
    title: 'Mission',
    kind: 'rule',
    description: 'The scenario for this game. Use its instructions for battlefield setup, deployment, any extra rules, scoring and when the battle ends.',
    source: coreSource('Introduction', 'Introduction'),
    related: ['deployment', 'objective', 'mission-action']
  },
  deployment: {
    title: 'Deployment',
    kind: 'action',
    description: 'Set up your starting units according to the mission map and deployment order. Usually the whole unit sets up in your deployment zone, in coherency and unengaged. Units held in reserve or aboard a Transport are set aside as directed.',
    source: coreSource('03.02', 'Set-Up'),
    related: ['mission', 'coherency', 'reserves']
  },
  terrain: {
    title: 'Terrain',
    kind: 'rule',
    description: 'Features and marked areas of the battlefield. Their terrain category and rules determine how models can cross them and whether they affect visibility or provide cover.',
    source: coreSource('13', 'Terrain'),
    related: ['terrain-objective', 'visibility', 'benefit-of-cover']
  },
  objective: {
    title: 'Objective',
    kind: 'rule',
    description: 'A location the mission asks players to contest. An objective outside a terrain area uses a 40 mm marker. A model can contribute to that marker from up to 3″ horizontally and 5″ vertically. Check the mission for when controlling it scores points.',
    source: coreSource('14', 'Objectives'),
    related: ['objective-control', 'terrain-objective', 'mission']
  },
  'terrain-objective': {
    title: 'Terrain Objective',
    kind: 'rule',
    description: 'When an objective location coincides with a terrain area, the whole area is the objective. Models in the area are in range, including models on an upper floor within its boundary.',
    source: coreSource('14.01', 'Terrain-Objectives'),
    related: ['objective', 'objective-control', 'terrain']
  },
  'objective-control': {
    title: 'Objective Control (OC)',
    kind: 'stat',
    description: 'A model’s contribution toward holding an objective. At the end of each phase and turn, compare each player’s total OC in range. The higher total controls it. A tie normally leaves it uncontrolled. Battle-shocked models add nothing.',
    source: coreSource('14.02', 'Level-of-Control'),
    related: ['objective', 'terrain-objective', 'battle-shock']
  },
  'battle-round': {
    title: 'Battle Round',
    kind: 'timing',
    description: 'A round starts with round-start rules, includes one turn for each player, then ends with round-end rules. Use the mission to determine the number of rounds.',
    source: coreSource('07', 'The-Battle-Round-1'),
    related: ['player-turn', 'once-per-battle-round']
  },
  'player-turn': {
    title: 'Player Turn',
    kind: 'timing',
    description: 'One player’s turn within the battle round. After turn-start rules come Command, Movement, Shooting, Charge and Fight, followed by turn-end rules. Both armies can take part in the Fight phase.',
    source: coreSource('07.02', '2.-Player-Turns'),
    related: ['battle-round', 'active-player']
  },
  'active-player': {
    title: 'Active Player',
    kind: 'timing',
    description: 'The player currently taking their turn. The other player can still react with eligible rules and choose units to fight during either turn.',
    source: coreSource('01.03', 'Active-Player-and-Opposing-Player'),
    related: ['player-turn', 'fight-phase']
  },
  leader: {
    title: 'Leader',
    kind: 'ability',
    description: 'Before battle, a unit with Leader can join an eligible bodyguard listed in the rules for that unit. They act as one attached unit while together. A bodyguard normally takes up to one Leader and one Support unit.',
    source: coreSource('19.01', 'Forming-Attached-Units'),
    related: ['datasheet', 'half-strength', 'deployment']
  },
  transport: {
    title: 'Transport',
    kind: 'ability',
    description: 'A model that can carry other units. Its datasheet lists which models it can carry and how much space it has. Passengers can begin aboard if permitted and count as off the battlefield while embarked.',
    source: coreSource('18.01', 'Transport-Capacity'),
    related: ['embark', 'disembark', 'datasheet']
  },
  embark: {
    title: 'Embark',
    kind: 'action',
    description: 'Board a friendly Transport and set the passengers aside. During battle, every model in a unit must finish an eligible Normal Move, Advance or Fall Back within 3″ of the Transport. The whole unit must fit and normally cannot have been set up this turn.',
    source: coreSource('18.02', 'Embarking'),
    related: ['transport', 'disembark']
  },
  disembark: {
    title: 'Disembark',
    kind: 'action',
    description: 'Set passengers up on the battlefield in your Movement phase. Before the Transport moves, a Tactical Disembark lets them make a Normal Move or Advance. After its Normal Move or arrival from reserves, a Rapid Disembark normally prevents a charge. Other modes cover forced or combat exits.',
    source: coreSource('18.03–18.04', 'Disembarking'),
    related: ['embark', 'transport', 'charge']
  },
  reserves: {
    title: 'Strategic Reserves',
    kind: 'rule',
    description: 'Units held off the battlefield for later arrival. Bring them on during your Movement phase as permitted by the mission and the unit’s rules. Check the turn limits, eligible board edges and distance from enemies before setting a unit up.',
    source: coreSource('20', 'Strategic-Reserves'),
    related: ['deployment', 'movement-phase', 'mission']
  },
  datasheet: {
    title: 'Datasheet',
    kind: 'rule',
    description: 'The reference for a unit’s characteristics, weapon profiles, abilities, keywords, composition and equipment choices. Check it for any rule that changes how the unit normally plays.',
    source: coreSource('02', 'Datasheets'),
    related: ['weapon', 'leader', 'detachment']
  },
  detachment: {
    title: 'Detachment',
    kind: 'rule',
    description: 'A set of army-building rules that can grant abilities, Stratagems and enhancements to eligible units. Your battle size determines the available Detachment Points. Check the roster’s Detachment tab for the selected rules and their restrictions.',
    source: coreSource('25.03–25.04', 'Muster-Armies'),
    related: ['stratagem', 'datasheet']
  },
  weapon: {
    title: 'Weapon Profile',
    kind: 'rule',
    description: 'The line on a datasheet that shows how a weapon attacks. Read its range or Melee designation, attack count, hit threshold, Strength, Armour Penetration, Damage and weapon abilities. Check which models carry it and whether it offers alternate profiles.',
    source: coreSource('02.04', '4.-Weapons'),
    related: ['range', 'attacks', 'attack-sequence']
  },
  melee: {
    title: 'Melee',
    kind: 'rule',
    description: 'Close combat during the Fight phase. A model normally chooses one melee weapon and attacks enemies it is personally engaged with. It uses Weapon Skill to hit. Check for abilities that grant additional attacks.',
    source: coreSource('04.01–04.02', 'Making-Attacks'),
    related: ['engagement-range', 'weapon-skill', 'fight-phase']
  },
  'command-phase': {
    title: 'Command Phase',
    kind: 'timing',
    description: 'The first phase of the turn. Resolve start-of-phase rules, give each player 1 CP, then have the active player test units that are Battle-shocked or at half strength or below. Resolve other Command abilities and end-of-phase rules afterward.',
    source: coreSource('08', 'Command-Phase'),
    related: ['command-points', 'battle-shock', 'movement-phase']
  },
  'movement-phase': {
    title: 'Movement Phase',
    kind: 'timing',
    description: 'The active player picks eligible moves for units. You can leave a unit stationary, move it normally, Advance if it is unengaged or Fall Back if it is engaged. Transports and arriving reserves also use their rules here.',
    source: coreSource('09', 'Movement-Phase'),
    related: ['normal-move', 'advance', 'fall-back', 'reserves']
  },
  'shooting-phase': {
    title: 'Shooting Phase',
    kind: 'timing',
    description: 'The active player chooses one eligible unit at a time. Select a shooting type, pick its weapons and targets, then resolve its ranged attacks before moving on to the next unit.',
    source: coreSource('10', 'Shooting-Phase'),
    related: ['normal-shooting', 'assault-shooting', 'close-quarters-shooting', 'indirect-shooting']
  },
  'charge-phase': {
    title: 'Charge Phase',
    kind: 'timing',
    description: 'The active player can send eligible units into combat. Declare with one unit, roll its charge distance, then decide whether to move into engagement with one or more reachable targets.',
    source: coreSource('11', 'Charge-Phase'),
    related: ['charge', 'charge-roll', 'fight-phase']
  },
  'fight-phase': {
    title: 'Fight Phase',
    kind: 'timing',
    description: 'Both players can act. First both armies can pile in, with the active player moving first. Then players alternate selecting eligible units to fight, giving Fights First units priority. Both armies can consolidate afterward.',
    source: coreSource('12', 'Fight-Phase'),
    related: ['pile-in', 'fights-first', 'consolidate']
  },
  'command-points': {
    title: 'Command Points (CP)',
    kind: 'stat',
    description: 'The resource you spend to use Stratagems. Both players gain 1 core CP in each Command phase, including their opponent’s Command phase.',
    source: coreSource('08.02', '2.-Gain-Core-CP'),
    related: ['stratagem', 'command-phase']
  },
  stratagem: {
    title: 'Stratagem',
    kind: 'ability',
    description: 'A tactical rule you buy with Command Points. Read its timing, legal targets and restrictions before paying. Some Stratagems are reactions you can use during your opponent’s turn.',
    source: coreSource('15.01', 'Using-Stratagems'),
    related: ['command-points', 'battle-shock', 'detachment']
  },
  'battle-shock': {
    title: 'Battle-shock',
    kind: 'restriction',
    description: 'A unit becomes Battle-shocked when it fails a Battle-shock roll. Its models provide no OC, it cannot start or complete actions, and you cannot target it with your Stratagems. In your Command phase, test already shocked units and units at half strength or below. Passing that test clears the condition.',
    source: coreSource('01.07 and 08.03', 'Battle-shock-Rolls'),
    related: ['leadership', 'half-strength', 'desperate-escape', 'objective-control']
  },
  'half-strength': {
    title: 'Half Strength',
    kind: 'stat',
    description: 'Compare the models remaining with the unit’s starting model count, including attached models. A unit that started with one model instead compares its remaining wounds with its Wounds characteristic. Five of ten models is half strength. Four of ten is below half.',
    source: coreSource('01.02.01', 'Units-and-Models'),
    related: ['battle-shock', 'leader']
  },
  leadership: {
    title: 'Leadership (Ld)',
    kind: 'stat',
    description: 'The threshold for a Leadership test. Roll 2D6 for the unit. Meeting or exceeding a Leadership value found in the unit passes. A total of 7 passes if any model has Leadership 7+.',
    source: coreSource('01.06', 'Leadership-Rolls'),
    related: ['dice', 'battle-shock']
  },
  'mission-action': {
    title: 'Mission Action',
    kind: 'action',
    description: 'A mission task a unit can start at a specified time to gain the listed effect when it finishes. Battle-shock, advancing, falling back, lacking OC and other conditions can make a unit ineligible. Starting normally prevents shooting and charging that turn.',
    source: coreSource('16', 'Performing-Actions'),
    related: ['mission', 'battle-shock', 'objective-control']
  },
  coherency: {
    title: 'Coherency',
    kind: 'restriction',
    description: 'A unit with multiple models must form one group when set up and after moving. Each model needs a squadmate within 2″ horizontally and 5″ vertically, and every squadmate must be within 9″ horizontally and 5″ vertically. Units still out of coherency at turn end lose models until they comply.',
    source: coreSource('03.03', 'Coherency'),
    related: ['deployment', 'normal-move', 'engagement-range']
  },
  'remain-stationary': {
    title: 'Remain Stationary',
    kind: 'action',
    description: 'Leave every model in the unit in place, including its facing. Any unit can choose this. Remaining Stationary does not activate rules that require a unit to begin or finish moving.',
    source: coreSource('09.04', 'REMAIN-STATIONARY'),
    related: ['movement-phase', 'normal-move', 'indirect-shooting']
  },
  'normal-move': {
    title: 'Normal Move',
    kind: 'action',
    description: 'An unengaged unit on the battlefield can move each model up to its Move characteristic. Finish in coherency and outside enemy Engagement Range. The move itself does not stop the unit shooting, charging or starting an action later.',
    source: coreSource('09.05', 'NORMAL-MOVE'),
    related: ['move', 'coherency', 'advance']
  },
  move: {
    title: 'Move (M)',
    kind: 'stat',
    description: 'The movement characteristic in inches. A model with Move 6″ can travel up to 6″ on a Normal Move. Other movement types can add distance or use a separate limit.',
    source: profiles,
    related: ['normal-move', 'advance', 'fall-back']
  },
  advance: {
    title: 'Advance',
    kind: 'action',
    description: 'Roll one D6 for an unengaged unit and add it to its Move for this move. Finish unengaged. Assault Shooting can let the unit fire its Assault weapons afterward. Charging or starting an action needs a specific exception.',
    source: coreSource('09.06', 'ADVANCE-MOVE'),
    related: ['move', 'dice', 'assault-shooting', 'charge']
  },
  'fall-back': {
    title: 'Fall Back',
    kind: 'action',
    description: 'Move an engaged unit up to its Move and end unengaged. Decide between Ordered Retreat and Desperate Escape if eligible. Unless a rule grants an exception, the unit cannot shoot, charge or start an action for the rest of the turn.',
    source: fallingBack,
    related: ['ordered-retreat', 'desperate-escape', 'engaged']
  },
  'ordered-retreat': {
    title: 'Ordered Retreat',
    kind: 'action',
    description: 'Choose this Fall Back mode if the unit is not Battle-shocked and has a legal way out. Move up to its Move value without passing through enemy models and finish unengaged. This mode adds no hazard roll or Battle-shock test. The usual Fall Back restrictions still apply.',
    source: fallingBack,
    related: ['desperate-escape', 'fall-back', 'battle-shock']
  },
  'desperate-escape': {
    title: 'Desperate Escape',
    kind: 'action',
    description: 'A Fall Back mode that lets models pass through enemies. You must choose it if the unit is Battle-shocked. An unshocked unit can also choose it, even with a clear retreat. Before moving, make one hazard roll for each model. Finish unengaged. After moving, test for Battle-shock if the unit is not already Battle-shocked.',
    source: fallingBack,
    related: ['ordered-retreat', 'hazard-roll', 'battle-shock', 'fall-back']
  },
  'hazard-roll': {
    title: 'Hazard Roll',
    kind: 'stat',
    description: 'Roll the required D6s together. Each result of 1 or 2 inflicts one mortal wound on the unit, or three if every model in it is a Monster or Vehicle. The rule requesting the hazard roll says how many dice to use.',
    source: coreSource('06.03', 'Hazard-Rolls'),
    related: ['desperate-escape', 'mortal-wound', 'dice']
  },
  'mortal-wound': {
    title: 'Mortal Wound',
    kind: 'stat',
    description: 'A wound that bypasses armour and invulnerable saves. Apply them one wound at a time. Unlike damage from a normal attack, remaining mortal wounds can carry over to another model in the unit.',
    source: coreSource('06.02', 'Mortal-Wounds'),
    related: ['hazard-roll', 'damage', 'save']
  },
  engaged: {
    title: 'Engaged',
    kind: 'restriction',
    description: 'An enemy within Engagement Range engages the nearby model and its unit. Engaged units can fight, but normally have to Fall Back to leave and need a special shooting type to shoot.',
    source: engagement,
    related: ['engagement-range', 'fall-back', 'close-quarters-shooting']
  },
  unengaged: {
    title: 'Unengaged',
    kind: 'rule',
    description: 'None of the unit’s models are within Engagement Range of an enemy model. This is normally required to make a Normal Move, Advance, shoot normally or declare a charge.',
    source: engagement,
    related: ['engagement-range', 'normal-move', 'charge']
  },
  'engagement-range': {
    title: 'Engagement Range',
    kind: 'stat',
    description: 'Within 2″ horizontally and 5″ vertically of an enemy model. When an opposing pair of models is this close, both models and their units are engaged with each other.',
    source: engagement,
    related: ['engaged', 'unengaged', 'charge']
  },
  dice: {
    title: 'Dice (D6 and 2D6)',
    kind: 'stat',
    description: 'D6 means roll one six-sided die. For D3, halve a D6 result and round up. A number in front tells you how many dice to add together. For 2D6, a 3 and a 4 give a total of 7. Add any bonus after the sum.',
    source: coreSource('01.05', 'Dice'),
    related: ['re-roll', 'charge-roll', 'leadership']
  },
  're-roll': {
    title: 'Re-roll',
    kind: 'stat',
    description: 'When a rule allows it, roll the dice again and use the new result. Re-roll all dice that made up a single summed roll, such as 2D6 for a charge. Do this before modifiers, and never re-roll the same die twice.',
    source: coreSource('01.05.02', 'Dice'),
    related: ['dice', 'charge-roll', 'hit-roll']
  },
  'normal-shooting': {
    title: 'Normal Shooting',
    kind: 'action',
    description: 'The standard shooting type for an unengaged unit that did not Advance. Falling Back normally prevents all shooting. Pick eligible ranged weapons and legal targets, then resolve the attacks. Shooting prevents starting an action for the rest of the phase.',
    source: coreSource('10.04', 'NORMAL-SHOOTING'),
    related: ['target', 'assault-shooting', 'indirect-shooting']
  },
  'assault-shooting': {
    title: 'Assault Shooting',
    kind: 'action',
    description: 'Use this shooting type if the unit Advanced this turn, is unengaged and has an Assault weapon. Only its Assault weapons can fire. Using this mode prevents starting an action for the rest of the phase.',
    source: coreSource('10.05', 'ASSAULT-SHOOTING'),
    related: ['assault', 'advance', 'normal-shooting']
  },
  assault: {
    title: 'Assault',
    kind: 'ability',
    description: 'A ranged weapon keyword that allows the weapon to fire in Assault Shooting after the unit Advances. It does not grant a charge after Advancing. That needs a separate permission.',
    source: coreSource('24.04', 'Core-Abilities'),
    related: ['assault-shooting', 'advance', 'charge']
  },
  'close-quarters-shooting': {
    title: 'Close-quarters Shooting',
    kind: 'action',
    description: 'An engaged unit that did not Advance can use this mode if it has Close-quarters weapons or is a Monster or Vehicle unit. Other models can only fire Close-quarters weapons at enemies their unit is engaged with. Monsters and Vehicles take −1 to hit unless they use a Close-quarters weapon against their own engaged target. Blast cannot target enemies engaged with the shooter’s unit.',
    source: closeQuartersShooting,
    related: ['close-quarters', 'engaged', 'monster', 'vehicle']
  },
  'close-quarters': {
    title: 'Close-quarters',
    kind: 'ability',
    description: 'A weapon keyword that allows Close-quarters Shooting. In other shooting types, a model that is not a Monster or Vehicle must choose either its Close-quarters weapons or its other ranged weapons.',
    source: coreSource('24.07', 'Core-Abilities'),
    related: ['close-quarters-shooting', 'weapon']
  },
  'indirect-shooting': {
    title: 'Indirect Shooting',
    kind: 'action',
    description: 'An unengaged unit that did not Advance can use this mode if it has an Indirect Fire weapon. Those weapons can hit unseen targets, but they give the target cover and cannot re-roll hits. They need an unmodified 6 unless the firing unit stayed stationary and a friendly unit can see the target. In that case, rolls of 1–3 still fail.',
    source: coreSource('10.07', 'INDIRECT-SHOOTING'),
    related: ['indirect-fire', 'visibility', 'benefit-of-cover', 'remain-stationary']
  },
  'indirect-fire': {
    title: 'Indirect Fire',
    kind: 'ability',
    description: 'The weapon keyword that unlocks Indirect Shooting. In that mode, only weapons with this keyword can ignore the usual visibility requirement. The unit’s other ranged weapons still need legal visible targets.',
    source: coreSource('24.19', 'Core-Abilities'),
    related: ['indirect-shooting', 'visibility', 'target']
  },
  monster: {
    title: 'Monster',
    kind: 'ability',
    description: 'A datasheet keyword for large creatures. When making a Normal Move or Advance, Monster models can pass through friendly models and most enemies. Enemy Monsters and Vehicles usually block them. Monsters also have extra options for shooting while engaged.',
    source: coreSource('17', 'Monsters-and-Vehicles'),
    related: ['close-quarters-shooting', 'vehicle', 'hazard-roll']
  },
  vehicle: {
    title: 'Vehicle',
    kind: 'ability',
    description: 'A datasheet keyword that grants special movement and Close-quarters Shooting rules. Vehicles with the Frame keyword measure to and from the hull where it is closer than the base. Each failed hazard roll inflicts three mortal wounds on a unit made entirely of Vehicles and/or Monsters.',
    source: coreSource('17', 'Monsters-and-Vehicles'),
    related: ['close-quarters-shooting', 'monster', 'hazard-roll']
  },
  target: {
    title: 'Target',
    kind: 'rule',
    description: 'The enemy unit selected for an attack. A ranged weapon usually needs one visible, unengaged unit within its range. Melee attacks can target units engaged with the attacking model. Declare all targets before resolving attacks.',
    source: selectingTargets,
    related: ['visibility', 'range', 'engaged']
  },
  range: {
    title: 'Range',
    kind: 'stat',
    description: 'The distance within which a weapon or rule can apply. A shooter uses the distance printed on its weapon and checks visibility separately. For objectives, use 3″ horizontally and 5″ vertically of a marker, or be within a terrain objective’s area.',
    source: coreSource('01.04', 'Measuring-Distances'),
    related: ['visibility', 'target', 'objective']
  },
  visibility: {
    title: 'Visibility',
    kind: 'rule',
    description: 'A unit is visible to an observing model if it can see any part of at least one model in that unit. Fully visible means every model is fully visible from that viewpoint. Terrain can override ordinary line of sight.',
    source: coreSource('06.01', 'Visibility'),
    related: ['target', 'terrain', 'indirect-fire']
  },
  'benefit-of-cover': {
    title: 'Benefit of Cover',
    kind: 'restriction',
    description: 'Cover worsens the attacking weapon’s Ballistic Skill by 1 for the affected ranged attack. For example, BS 3+ becomes BS 4+. Check it from the attacking model’s viewpoint, or use a rule that grants cover directly.',
    source: coreSource('13.08', 'Benefit-of-Cover'),
    related: ['terrain', 'ballistic-skill', 'indirect-shooting']
  },
  attacks: {
    title: 'Attacks (A)',
    kind: 'stat',
    description: 'The number of attack dice a selected weapon generates. A weapon with A 3 generates three attacks each time it is used. Roll any random part of A as instructed for that weapon.',
    source: coreSource('04.03', '3.-Resolve-Attacks'),
    related: ['weapon', 'hit-roll', 'attack-sequence']
  },
  'attack-sequence': {
    title: 'Attack Sequence',
    kind: 'rule',
    description: 'After selecting weapons and targets, roll to hit, roll successful hits to wound, have the defender make saves, then inflict damage for failed saves.',
    source: coreSource('05', 'Attack-Sequence'),
    related: ['hit-roll', 'wound-roll', 'save', 'damage']
  },
  'ballistic-skill': {
    title: 'Ballistic Skill (BS)',
    kind: 'stat',
    description: 'The number a ranged attack needs to hit. BS 3+ normally hits on 3 or higher. Cover can worsen the BS, and some shooting types apply additional hit restrictions.',
    source: coreSource('05.01', '1.-Hit-Roll'),
    related: ['hit-roll', 'benefit-of-cover', 'weapon-skill']
  },
  'weapon-skill': {
    title: 'Weapon Skill (WS)',
    kind: 'stat',
    description: 'The number a melee attack needs to hit. WS 3+ normally hits on 3 or higher. Use the value on the chosen melee weapon’s profile.',
    source: coreSource('05.01', '1.-Hit-Roll'),
    related: ['hit-roll', 'melee', 'ballistic-skill']
  },
  strength: {
    title: 'Strength (S)',
    kind: 'stat',
    description: 'How hard the chosen attack hits. Compare its Strength with the target’s Toughness to get the wound threshold. For example, Strength 5 normally wounds Toughness 4 on 3+.',
    source: coreSource('05.02', '2.-Wound-Roll'),
    related: ['toughness', 'wound-roll', 'weapon']
  },
  toughness: {
    title: 'Toughness (T)',
    kind: 'stat',
    description: 'How hard a target is to wound. Compare it with the incoming attack’s Strength. An attack with the same Strength as the target’s Toughness normally wounds on 4+.',
    source: coreSource('05.02', '2.-Wound-Roll'),
    related: ['strength', 'wound-roll', 'damage']
  },
  'hit-roll': {
    title: 'Hit Roll',
    kind: 'stat',
    description: 'Roll one D6 per attack and compare the result with BS for shooting or WS for melee. An unmodified 1 fails and an unmodified 6 is normally a critical hit. Successful hits proceed to the wound roll.',
    source: coreSource('05.01', '1.-Hit-Roll'),
    related: ['ballistic-skill', 'weapon-skill', 'wound-roll']
  },
  'wound-roll': {
    title: 'Wound Roll',
    kind: 'stat',
    description: 'Roll a D6 for each hit. If Strength is at least double Toughness, wound on 2+. Otherwise, higher Strength needs 3+, equal needs 4+, lower needs 5+, and half Toughness or less needs 6+. An unmodified 1 fails and an unmodified 6 is normally a critical wound.',
    source: coreSource('05.02', '2.-Wound-Roll'),
    related: ['strength', 'toughness', 'save']
  },
  save: {
    title: 'Save Roll',
    kind: 'stat',
    description: 'The defender rolls one D6 for each wound from an attack. The attack is stopped if the roll reaches the model’s invulnerable save, or reaches its armour save after applying the attack’s AP. An unmodified 1 fails.',
    source: coreSource('05.03–05.04', '3.-Save-Rolls'),
    related: ['armour-save', 'invulnerable-save', 'armour-penetration']
  },
  'armour-save': {
    title: 'Armour Save (Sv)',
    kind: 'stat',
    description: 'The roll needed to stop a wound with armour. Apply the incoming attack’s AP to the roll first. For example, a model with Sv 3+ normally needs to roll 4 or higher against AP −1.',
    source: inflictingDamage,
    related: ['save', 'armour-penetration', 'invulnerable-save']
  },
  'invulnerable-save': {
    title: 'Invulnerable Save (InSv)',
    kind: 'stat',
    description: 'A save threshold that ignores the attack’s Armour Penetration. An InSv of 5+ stops a wound on a roll of 5 or 6 regardless of AP. The same roll can still pass using armour if that threshold is easier.',
    source: inflictingDamage,
    related: ['save', 'armour-save', 'armour-penetration']
  },
  'armour-penetration': {
    title: 'Armour Penetration (AP)',
    kind: 'stat',
    description: 'The modifier the attack applies to an armour save roll. For example, AP −2 turns a roll of 5 into 3 for comparison with the target’s armour save. AP does not modify invulnerable saves.',
    source: inflictingDamage,
    related: ['armour-save', 'invulnerable-save', 'damage']
  },
  damage: {
    title: 'Damage (D)',
    kind: 'stat',
    description: 'How many wounds a model loses from one unsaved attack. A Damage 2 attack removes two wounds from the allocated model. Excess damage from an ordinary attack does not carry over to another model.',
    source: inflictingDamage,
    related: ['save', 'mortal-wound', 'half-strength']
  },
  charge: {
    title: 'Charge',
    kind: 'action',
    description: 'A move into melee. Declare with an eligible unengaged unit within 12″ of an enemy, then roll its charge distance. Choose reachable targets within that distance and 12″. The move must end engaged with every chosen target and no unchosen enemy. A successful charge grants Fights First for the turn.',
    source: coreSource('11.02–11.04', '2.-Charge-Step'),
    related: ['charge-roll', 'engagement-range', 'fights-first']
  },
  'charge-roll': {
    title: 'Charge Roll',
    kind: 'stat',
    description: 'Roll 2D6 after declaring a charge and before choosing the targets. The total sets the maximum distance a model in that unit can move for the charge. For example, 3 and 4 allow up to 7″ each.',
    source: chargeStep,
    related: ['charge', 'dice', 're-roll']
  },
  'pile-in': {
    title: 'Pile In',
    kind: 'action',
    description: 'A move of up to 3″ to close with enemies in the Fight phase. Both sides can move eligible units before attacks, active player first. Models already in base contact stay put. Move other models toward their assigned enemies while keeping existing engagements.',
    source: coreSource('12.02–12.03', '2.-Pile-In'),
    related: ['engagement-range', 'overrun-fight', 'consolidate']
  },
  'fights-first': {
    title: 'Fights First',
    kind: 'ability',
    description: 'Eligible units with this ability get priority in the Fight step. The active player has the first pick and the players alternate eligible choices. A successful charge grants the ability for this turn.',
    source: coreSource('12.04 and 24.13', '3.-Fight-Step'),
    related: ['fight-phase', 'charge', 'active-player']
  },
  'overrun-fight': {
    title: 'Overrun Fight',
    kind: 'action',
    description: 'A fight type for an eligible unit that is unengaged, or that was unengaged when the Fight step began and became engaged during the phase. It can pile in once more before attacking. Enemies drawn into combat may get to fight back.',
    source: coreSource('12.06', 'OVERRUN-FIGHT'),
    related: ['pile-in', 'fight-phase', 'engaged']
  },
  consolidate: {
    title: 'Consolidate',
    kind: 'action',
    description: 'After attacks, eligible units can move up to 3″, active player first. The mode depends on the unit’s position. It normally closes on its current enemies, otherwise a nearby enemy, otherwise a nearby objective. A new engagement can let the enemy fight.',
    source: coreSource('12.07–12.08', '4.-Consolidate'),
    related: ['fight-phase', 'engaged', 'objective']
  },
  'once-per-battle': {
    title: 'Once per Battle',
    kind: 'timing',
    description: 'Use the rule only once in the entire game. When it says per army, multiple units with the rule share that one use. Mark it used when you activate it.',
    source: coreSource('01.03 and 07', 'Active-Player-and-Opposing-Player'),
    related: ['once-per-battle-round', 'battle-round']
  },
  'once-per-battle-round': {
    title: 'Once per Battle Round',
    kind: 'timing',
    description: 'Use the rule at most once across both players’ turns in each battle round. A per-army limit is shared by your eligible units. The allowance resets at the start of the next round.',
    source: coreSource('07', 'The-Battle-Round-1'),
    related: ['battle-round', 'player-turn', 'once-per-battle']
  }
} satisfies Record<string, RuleDefinition>;
