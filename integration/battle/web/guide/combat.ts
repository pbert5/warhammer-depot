import { prose, term } from '../roster-rules-text';
import { ask, check, choose, number, type Flow, type GuideContext, type Turn } from './steps';
import { melee } from './weapons';
import { reminders } from './abilities';
import { permits } from './permissions';

function unavailable(ctx: GuideContext, turn: Turn) {
  return ctx.destroyed || (ctx.starting > 0 && ctx.alive === 0) ||
    ['absent', 'embarked', 'destroyed'].includes(turn.move);
}

function* crushingImpact(ctx: GuideContext, turn: Turn): Flow {
  if (!(yield* ask('Charge', 'Use Crushing Impact for 1 CP?',
    'Decide now, just after moving. This can hurt both sides. Skip if you already used it or targeted this unit with a Stratagem this phase.'))) return;
  const toughness = ctx.model?.t;
  yield* check('Charge', 'Choose an impact target',
    prose`Spend ${term('command-points', '1 CP')}. Choose an enemy unit you just engaged and one of your models engaged with it.`,
    `${ctx.name} is engaged with that enemy.`);
  yield* check('Charge', toughness ? `Roll ${toughness}D6` : 'Roll one D6 per point of Toughness',
    prose`Use this model’s current ${term('toughness', 'Toughness')}. Each 5+ deals one ${term('mortal-wound', 'mortal wound')} to the enemy. Each 1 deals one to your own unit. Cap each unit at six mortal wounds.`,
    'Apply the enemy’s wounds, including any effects triggered by casualties.');
  const lost = yield* number('Charge', `How many wounds did ${ctx.name} lose?`, 0, 6,
    'Enter only the losses allocated to this model after any prevention rolls. Enter 0 if unharmed.');
  if (lost > 0) {
    const before = turn.wounds ?? ctx.wounds;
    if (before !== undefined) turn.wounds = Math.max(0, before - lost);
    if (turn.wounds === 0 || (before === undefined && (yield* ask('Charge', 'Was this model destroyed?')))) {
      turn.move = 'destroyed';
      return;
    }
    yield* check('Charge', 'Record the damage', turn.wounds === undefined
      ? `Record the loss of ${lost} wounds on this model.`
      : `${ctx.name} has ${turn.wounds} wounds left. Update its wound tracker separately.${ctx.stompa && turn.wounds <= 10 ? ' Damaged now applies −1 to hit.' : ''}`);
  }
  turn.engaged = yield* ask('Charge', 'Is your unit still engaged?',
    'Check after removing casualties. Even if every target fell, you still charged and have Fights First.');
}

type Intervention = 'Leap to Defend' | 'Into the Fray';

// Core 11.02, 11.04 and 15.11. Both charge paths choose targets only after rolling.
function* chargeMove(ctx: GuideContext, turn: Turn, intervention?: Intervention): Flow<boolean> {
  const flying = ctx.has('Fly') && (yield* ask('Charge', 'Take to the skies?',
    ctx.ability('Hover')
      ? 'Declare before rolling. Flying models can cross models and terrain and ignore vertical distance. Hover avoids the usual 2″ penalty.'
      : 'Declare before rolling. Lose 2″ of distance so flying models can cross models and terrain and ignore vertical distance.'));
  const penalty = flying && !ctx.ability('Hover') ? 2 : 0;
  let roll = yield* number('Charge', 'Roll the charge distance', 2, 12,
    prose`Roll ${term('charge-roll', '2D6')}. Enter the sum before modifiers. Choose targets next.`);
  let rerolled = false;
  let adjusted = false;
  let distance: number;
  while (true) {
    distance = Math.max(0, Math.min(roll - penalty, intervention === 'Into the Fray' ? 6 : Infinity));
    const limit = Math.min(12, distance);
    const targetRule = intervention === 'Leap to Defend'
      ? `Only enemies that completed charge moves this phase and are within ${limit}″ qualify.`
      : `Select one or more enemies within ${limit}″. Do not add Engagement Range to that distance.`;
    const path = ctx.ability('Super-heavy Walker')
      ? 'Super-heavy Walker gives no shortcuts on a charge.'
      : 'Check the route around terrain and enemy models.';
    const reroll = 'Command Re-roll · 1 CP';
    const adjust = 'Apply another modifier';
    const move = yield* choose('Charge', distance > 2 ? 'Make the charge move?' : 'No target in reach', [
      ...(distance > 2 ? ['Yes'] : []), 'No',
      ...(!rerolled && !adjusted && !turn.shocked && !intervention ? [reroll] : []),
      ...(!adjusted ? [adjust] : [])
    ], distance > 2
      ? `${targetRule} ${path} Moving up to ${distance}″ must engage every chosen unit and no others.`
      : `With a ${distance}″ maximum, an unengaged unit cannot select a target. Choose No to stay in place.`);
    if (move === 'Yes') break;
    if (move === reroll) {
      rerolled = true;
      roll = yield* number('Charge', 'Re-roll both dice', 2, 12,
        'Only if the Stratagem is unused and no Stratagem targeted this unit this phase. Spend 1 CP, re-roll both dice and keep the new sum.');
    } else if (move === adjust) {
      adjusted = true;
      roll = yield* number('Charge', 'Enter the modified charge distance', 0, 99,
        `Apply the rule to your roll of ${roll}.${penalty ? ' The guide subtracts 2″ for flying next.' : ''}`);
    } else return false;
  }
  yield* check('Charge', `Move up to ${distance}″`,
    prose`Move closer to a chosen target. Each model must end within 1″ of a target if possible, and within ${term('engagement-range', 'Engagement Range')} if possible.`,
    'Engaged every chosen target and no other enemy.',
    ...(ctx.alive > 1 || ctx.attached ? [prose`The unit is in ${term('coherency', 'coherency')}.`] : []));
  turn.charged = true;
  turn.engaged = true;
  if (!rerolled && !intervention && !turn.shocked && (ctx.has('Monster') || ctx.has('Vehicle'))) {
    yield* crushingImpact(ctx, turn);
  }
  return true;
}

export function* charge(ctx: GuideContext, turn: Turn): Flow<boolean> {
  if (unavailable(ctx, turn) || turn.engaged || ctx.has('Aircraft')) return false;
  const restrictedMove = turn.move === 'fall-back' || turn.move === 'advance' && !turn.riled;
  if (turn.action || (turn.noCharge && turn.move !== 'fall-back') || restrictedMove && !(yield* permits(ctx, turn, 'charge'))) {
    const reason = turn.action ? 'Starting an action prevents a charge this turn.'
      : turn.move === 'fall-back' ? 'Falling Back normally prevents a charge.'
      : turn.noCharge ? 'A restriction from an earlier step still blocks this charge.'
      : 'Advancing normally prevents a charge. Assault alone only allows shooting.';
    yield* check('Charge', 'Skip the charge', reason);
    return false;
  }
  const measure = ctx.has('Frame') ? ' Measure from the nearest point on the model.' : '';
  if (!(yield* ask('Charge', 'Declare a charge?',
    prose`You need an enemy within 12″ and must not have declared a charge this phase.${measure} ${turn.move === 'advance' && turn.riled ? 'Being riled up lets you charge after Advancing.' : 'Choose targets after rolling.'}`))) return false;
  return yield* chargeMove(ctx, turn);
}

export function* heroicIntervention(ctx: GuideContext, turn: Turn): Flow<boolean> {
  if (unavailable(ctx, turn) || turn.engaged || turn.shocked || turn.noCharge || ctx.has('Aircraft')) return false;
  if (ctx.has('Vehicle') && !ctx.has('Character') && !ctx.has('Walker')) return false;
  if (!(yield* ask('Charge', 'Use Heroic Intervention?',
    'At the end of the enemy Charge phase you need an enemy within 12″ and at least 1 CP. Skip after a Rapid Disembark or if you used this Stratagem or targeted this unit with another one this phase.'))) return false;
  const mode = yield* choose('Charge', 'How will you intervene?', ['Leap to Defend', 'Into the Fray'],
    'Choose and spend CP before rolling. Leap to Defend costs 1 CP and only targets enemies that charged. Into the Fray costs 2 CP, allows any enemy within 6″ and caps the charge at 6″.');
  return yield* chargeMove(ctx, turn, mode);
}

function* pileIn(turn: Turn, overrun = false): Flow {
  const prompt = turn.engaged
    ? 'Use every enemy unit you are engaged with as a target. Models in base contact stay put.'
    : 'Choose one or more enemies within 5″. Skip if you cannot end engaged.';
  if (!(yield* ask('Fight', overrun ? 'Make the extra Overrun pile-in?' : 'Pile in?', prompt))) return;
  yield* check('Fight', 'Move up to 3″',
    prose`Each model you move must finish closer to its closest ${term('pile-in', 'pile-in target')} and engaged with it if possible. Keep coherency.`,
    turn.engaged ? 'Each model kept every existing engagement.' : 'The unit is now engaged.');
  turn.engaged = true;
}

export function* consolidate(turn: Turn, opponent: boolean): Flow {
  if (!(yield* ask('Fight', 'Consolidate?',
    prose`Wait until the Fight step ends. ${opponent ? 'Your opponent consolidates first.' : 'Your army consolidates first.'} Each eligible unit can ${term('consolidate', 'consolidate')} once, up to 3″.`))) return;
  turn.engaged = yield* ask('Fight', 'Is your unit engaged after the fights?',
    'Measure again after casualties and any enemy moves.');
  if (!turn.engaged && !(yield* ask('Fight', 'Is an enemy unit within 3″?'))) {
    if (!(yield* ask('Fight', 'Is an objective within 3″?', 'Without one, stay in place.'))) return;
    yield* check('Fight', 'Objective Consolidation',
      prose`Choose one ${term('objective', 'objective')} within 3″. Move up to 3″. Each moving model must finish in range if possible, otherwise closer.`,
      'The unit is in range, coherent and unengaged.');
    return;
  }
  yield* check('Fight', turn.engaged ? 'Ongoing Consolidation' : 'Engaging Consolidation',
    turn.engaged
      ? 'Select all engaged enemies. Leave models in base contact still. Move others up to 3″ closer to the closest selected unit and engage it if possible.'
      : 'Select one or more enemies within 3″. Move up to 3″ closer to the closest selected unit and engage it if possible.',
    turn.engaged ? 'Each model kept its existing engagements.' : 'The unit engaged every selected enemy.',
    'The unit kept coherency.');
  turn.engaged = true;
  yield* check('Fight', 'Check for a fight back',
    'Your opponent must now fight with each engaged enemy unit that has not yet been selected to fight this phase, one at a time.');
}

export function* fight(ctx: GuideContext, turn: Turn, charged: boolean, opponent: boolean): Flow {
  if (unavailable(ctx, turn)) return;
  turn.charged = charged;
  const aircraft = ctx.has('Aircraft');
  if (turn.engaged || charged) yield* reminders(ctx, 'Fight', opponent);
  if (!aircraft && (turn.engaged || charged)) {
    yield* check('Fight', 'Resolve pile-ins before anyone fights',
      opponent ? 'Your opponent makes all their pile-ins first. Then your army can pile in.' :
        'Your army makes all its pile-ins first. Then your opponent can pile in.');
    yield* pileIn(turn);
  }

  // Eligibility survives losing a target between the start of the Fight step
  // and selection. Becoming engaged later can also grant an Overrun Fight.
  let pulledInLate = false;
  let duringConsolidation = false;
  if (!turn.engaged && !charged) {
    const when = yield* choose('Fight', 'Did an enemy move into engagement?',
      ['No', 'During pile-ins', 'During the Fight step', 'During consolidation'],
      'Check enemy moves before leaving this phase. An enemy pile-in, overrun or consolidation can bring you into the fight.');
    if (when === 'No') return;
    yield* reminders(ctx, 'Fight', opponent);
    turn.engaged = true;
    pulledInLate = when !== 'During pile-ins';
    duringConsolidation = when === 'During consolidation';
    if (opponent && when === 'During pile-ins' && !aircraft) yield* pileIn(turn);
  }
  if (duringConsolidation) {
    yield* check('Fight', 'Fight back now',
      'Because you have not fought yet, the enemy consolidation brings you into the fight immediately.');
  } else {
    const first = charged || (ctx.ability('Fights First') && (!ctx.attached ||
      (yield* ask('Fight', 'Does every attached model have Fights First?'))));
    const starter = opponent ? 'Your opponent picks' : 'You pick';
    yield* check('Fight', first ? 'Fight in the first group' : 'Wait for your pick',
      prose`${starter} first. Alternate eligible ${term('fights-first', 'Fights First')} units, passing if needed. Whoever is due when none remain starts the other fights. Return to Fights First if one becomes eligible.`);
    if (opponent && !turn.shocked && !first) {
      yield* check('Fight', 'Check Counteroffensive',
        'Just after an enemy finishes attacking, you can spend 2 CP if eligible. This unit gains Fights First for this phase and must be your next pick.');
    }
  }
  if (turn.engaged && !pulledInLate) {
    turn.engaged = yield* ask('Fight', 'Still engaged when selected?',
      'Other units may have removed your target. Check for enemies within 2″ horizontally and 5″ vertically now.');
  }
  if (!aircraft && (!turn.engaged || pulledInLate)) {
    yield* check('Fight', 'Overrun Fight',
      prose`An ${term('overrun-fight', 'Overrun Fight')} lets you pile in again before attacking. Engaging a fresh enemy can let it fight this phase.`);
    yield* pileIn(turn, true);
  }
  const canAttack = turn.engaged && (!(ctx.alive > 1 || ctx.attached) ||
    (yield* ask('Fight', `Is ${ctx.name} itself engaged?`,
      'Only models engaged with an enemy can make melee attacks. Other eligible models in this unit must still fight.')));
  if (canAttack) {
    if (aircraft) yield* check('Fight', 'Check melee targets', 'An Aircraft can attack only Flying units in melee.');
    if (ctx.has('Character') && !turn.shocked && !duringConsolidation) {
      yield* check('Fight', 'Consider Epic Challenge',
        'When selected, you may spend 1 CP to give one Character’s melee weapons Precision for this phase. Skip if a Stratagem already targeted this unit this phase.');
    }
    yield* check('Fight', 'Resolve this unit’s attacks',
      'Every eligible unit must fight once. Choose all melee profiles and targets before rolling any attacks.',
      'This unit is selected and has not fought yet.');
    const threshold = Number(ctx.abilities.find(entry => entry.name === 'Damaged')?.parameter || ctx.sheet.damagedW);
    const model = turn.wounds !== undefined ? {
      ...ctx, wounds: turn.wounds, damaged: threshold > 0 && turn.wounds <= threshold
    } : ctx;
    yield* melee(model, turn);
  }
  if (!aircraft && turn.move !== 'destroyed' && (!duringConsolidation || opponent)) {
    yield* consolidate(turn, opponent);
  }
}
