import { prose, term } from '../roster-rules-text';
import { ask, check, choose, number, validAnswer, type GuideContext, type Flow, type Step, type Turn } from './steps';
import { charge, consolidate, fight, heroicIntervention } from './combat';
import { defend, destroyed } from './defense';
import { movement } from './movement';
import { shooting } from './weapons';
import { reminders } from './abilities';

function* setup(ctx: GuideContext): Flow {
  yield* check('Setup', 'Prepare the battlefield', 'Use your mission’s setup order.',
    'Agree on the deployment map, terrain boundaries and objective locations.',
    'Check when each side scores and what ends the battle.');
  yield* reminders(ctx, 'Setup');
  if (ctx.attached || ctx.ability('Leader') || ctx.ability('Support')) {
    yield* check('Setup', 'Confirm attachments', ctx.attached ? `Attached to ${ctx.attached}. Count both parts when checking starting strength.` :
      'Declare any eligible bodyguard and check Leader and Support limits before deployment.');
  }
  if (ctx.sheet.transport && (yield* ask('Setup', 'Starting with passengers?',
    ctx.passengers.length ? `Roster assignment · ${ctx.passengers.join(', ')}` : 'Confirm before setting up the transport.'))) {
    yield* check('Setup', 'Count occupied spaces', ctx.sheet.transport.replace(/<[^>]*>/g, ' '),
      'Declare each passenger unit and set its models aside.');
  }
  const reserve = ctx.has('Aircraft') || !ctx.has('Fortification') && (yield* ask('Setup', 'Start in Strategic Reserves?',
    'Check mission limits and include any passengers in the count.'));
  if (reserve) yield* check('Setup', 'Set the unit aside', (ctx.has('Aircraft') ? 'Aircraft must start in Strategic Reserves. ' : '') +
    'Record its arrival window. Use the Strategic Reserves path in Movement.');
  else yield* check('Setup', 'Deploy this unit',
    prose`Follow the mission’s placement order. Set up wholly inside your zone and unengaged unless a special deployment rule applies.`,
    ctx.starting > 1 ? prose`Check ${term('coherency', 'coherency')} for every model.` : 'Check the whole model fits its legal position.');
  yield* check('Setup', 'Who goes first?', 'Use the mission to determine first turn. Resolve pre-battle moves in order before the first round.');
}

function* command(ctx: GuideContext, turn: Turn, opponent: boolean): Flow {
  if (ctx.stompa) {
    yield* check('Command', 'Already riled up',
      prose`${term('waaagh-effigy', 'Waaagh! Effigy')} keeps the Stompa ${term('riled-up', 'riled up')}. It needs no War Cry. Decide now if the rest of your army needs that once-per-battle ability.`,
      'Resolve start-of-phase effects before gaining CP.');
  } else if (ctx.waaagh) {
    turn.riled = yield* ask('Command', 'Is this unit riled up?',
      prose`Decide on ${term('war-cry', 'War Cry')} now. Once per battle it riles up friendly Waaagh! units through the end of the next player turn. Check other active sources too.`);
  }
  yield* reminders(ctx, 'Command', opponent);
  yield* check('Command', 'Gain Command Points',
    prose`Both players gain 1 ${term('command-points', 'CP')}. Do this once for the whole phase, even if you use another model’s guide.`,
    'Both players have updated their totals.');
  yield* battleShock(ctx, turn);
  yield* check('Command', 'Finish the Command phase', 'Wait until all required tests are complete.',
    'Resolve other Command abilities, then end-of-phase effects.', 'Check objective control and any mission scoring due now.');
}

function* action(ctx: GuideContext, turn: Turn, standalone = false): Flow {
  if (turn.shocked || ['advance', 'fall-back'].includes(turn.move) || ctx.has('Aircraft') || ctx.has('Fortification')
    || ['0', '-'].includes(ctx.model?.oc ?? '') || turn.engaged && !ctx.has('Titanic') && !ctx.ability('Never Too Busy to Fight')) {
    if (standalone) yield* check('Shooting', 'Skip the action', turn.shocked ? 'Battle-shock prevents actions.' : 'Check eligibility. This model’s status or movement prevents a normal mission action.');
    return;
  }
  turn.action = yield* ask('Shooting', 'Performing a mission action?',
    prose`Check your ${term('mission-action', 'action')} before shooting. You can only start one this turn.${ctx.has('Titanic') ? ' Titanic can still shoot, even after starting an action.' : ' Starting an action normally prevents shooting.'}`);
  if (turn.action) {
    turn.noCharge = true;
    yield* check('Shooting', 'Mark the action', 'You cannot declare a charge. Leaving play, becoming Battle-shocked or moving other than piling in or consolidating normally prevents completion.',
      'Confirm timing, position and use limit.', 'Mark when the action completes.');
  }
}

function* score(ctx: GuideContext, turn: Turn, opponent: boolean): Flow {
  yield* reminders(ctx, 'End of turn', opponent);
  if (opponent && ctx.has('Aircraft')) {
    yield* check('End of turn', 'Return to Strategic Reserves', 'Remove this Aircraft from the battlefield at the end of your opponent’s turn. It can return by ingress.');
    return;
  }
  if (!turn.shocked && ctx.model?.oc !== '-' && (yield* ask('End of turn', 'In range of an objective?',
    'Measure within 3″ horizontally and 5″ vertically of a marker. For terrain objectives, check the terrain area.'))) {
    yield* check('End of turn', 'Compare control',
      `This model contributes ${ctx.model?.oc || 'its printed'} OC before modifiers. Total eligible models on both sides. The higher total controls it. Check any secured objective rules.`,
      'Mark control and apply effects at the mission’s scoring time.');
  }
  if (turn.action) yield* check('End of turn', 'Check the action', 'Apply its effect if the completion time has arrived and every condition still holds.');
  yield* check('End of turn', 'Close out the turn',
    opponent ? 'Check abilities and mission scoring for both players.' : 'Finish the other units before advancing the turn marker.',
    'Resolve end-of-turn effects, points and expiring bonuses.',
    'If both players have acted, check round-end effects and the mission’s victory conditions.');
}

function updateWounds(ctx: GuideContext, turn: Turn) {
  ctx.wounds = turn.wounds;
  const threshold = Number(ctx.abilities.find(entry => entry.name === 'Damaged')?.parameter || ctx.sheet.damagedW);
  ctx.damaged = threshold > 0 && turn.wounds !== undefined && turn.wounds <= threshold;
}

export const phases = ['Command', 'Movement', 'Shooting', 'Charge', 'Fight', 'End of turn'] as const;
export type Phase = typeof phases[number];
export type Entry = 'setup' | 'turn' | 'opponent' | 'defense' | 'destroyed' | 'battle-shock' | 'action' |
  'consolidate' | 'enemy-consolidate' | `own-${Phase}` | `enemy-${Phase}` | `weapon-${string}`;

function* battleShock(ctx: GuideContext, turn: Turn, standalone = false): Flow {
  turn.shocked = yield* ask('Command', 'Already Battle-shocked?', 'Check the unit’s current status marker.');
  if (!turn.opponent) {
    const w = Number(ctx.model?.w);
    const single = ctx.starting === 1 && !ctx.attached && w && ctx.wounds !== undefined;
    const half = turn.shocked || (single ? ctx.wounds! * 2 <= w :
      ctx.attached || !ctx.starting || ctx.starting === 1 || ctx.reference
        ? yield* ask('Command', 'At or below half strength?', 'Count all models in the attached unit. For a single-model unit compare remaining wounds to starting wounds.')
        : ctx.alive * 2 <= ctx.starting);
    if (half) {
      const bravery = !turn.shocked && (yield* ask('Command', 'Use Insane Bravery?',
        `${single ? `${ctx.wounds}/${w} wounds. ` : ''}Spend 1 CP immediately before testing to pass automatically. Once per battle, if eligible.`));
      turn.shocked = !bravery && !(yield* ask('Command', 'Did the Battle-shock roll pass?',
        prose`Roll ${term('dice', '2D6')} once for the unit. Meet or beat a Leadership value in it.${ctx.model?.ld ? ` This model has Ld ${ctx.model.ld}.` : ''}`));
      yield* check('Command', turn.shocked ? 'Mark Battle-shock' : 'Clear Battle-shock',
        turn.shocked ? 'No objective control, actions or friendly Stratagems targeting this unit. Stop any action in progress.'
          : 'Remove the marker. Resolve any effects triggered by the result.');
    } else if (standalone) {
      yield* check('Command', 'No Battle-shock test', 'This unit is above half strength and is not already Battle-shocked. Check any other rule that requires a test.');
    }
  }
}

export function* play(input: GuideContext, entry?: Entry): Flow {
  let ctx = { ...input };
  if (ctx.withProfile) {
    const choice = yield* choose('Start', 'Which profile is this miniature?',
      [...new Set(ctx.sheet.models.map(model => model.name))],
      'Match this model to its datasheet so the guide uses the right stats and keywords.');
    ctx = ctx.withProfile(choice);
  }
  if (ctx.destroyed || entry === 'destroyed') return yield* destroyed(ctx);
  if (!entry) {
    const selected = yield* choose('Start', 'What are you doing?', [
      'Play my turn', 'Play the opponent’s turn', 'Jump to a phase', 'Take damage', 'Set up the battle'
    ], 'Choose a turn, phase or activity.');
    entry = selected === 'Set up the battle' ? 'setup' : selected === 'Play my turn' ? 'turn' :
      selected === 'Play the opponent’s turn' ? 'opponent' : selected === 'Take damage' ? 'defense' : undefined;
  }
  if (ctx.warning) yield* check('Start', 'Check the model', ctx.warning);
  if (entry === 'setup') return yield* setup(ctx);
  entry ??= `own-${yield* choose('Start', 'Which phase?', phases)}`;
  const opponent = entry === 'opponent' || entry.startsWith('enemy-');
  const turn: Turn = { move: 'normal', shocked: false, engaged: false, riled: ctx.stompa, action: false, noCharge: false, wounds: ctx.wounds, opponent };
  if (entry === 'consolidate' || entry === 'enemy-consolidate') {
    yield* check('Fight', 'Check eligibility to consolidate', 'Wait until your side’s consolidation moves. Keep the unit on the battlefield.',
      'This unit was eligible to fight this phase and has not consolidated yet.');
    return yield* consolidate(turn, opponent);
  }
  const phase = phases.find(name => entry === `own-${name}` || entry === `enemy-${name}`)
    ?? (entry === 'action' || entry.startsWith('weapon-') ? 'Shooting' : '');
  const shortcut = !!phase;
  const needsWounds = entry !== 'action' && phase !== 'End of turn' &&
    !(opponent && (phase === 'Movement' || phase === 'Charge'));
  if (needsWounds && ctx.reference && ctx.wounds && ctx.wounds > 1) {
    turn.wounds = yield* number('Start', 'How many wounds remain?', 1, ctx.wounds, 'Use the model’s current total on the table.');
    updateWounds(ctx, turn);
  }
  if (entry === 'battle-shock') return yield* battleShock(ctx, turn, true);
  if (entry === 'defense') {
    if (ctx.waaagh && !ctx.stompa) turn.riled = yield* ask('Defense', 'Is this unit riled up?', 'While riled up, this model has a 5+ invulnerable save.');
    return yield* defend(ctx, turn);
  }
  if (!shortcut || phase === 'Command') {
    yield* command(ctx, turn, opponent);
    if (shortcut) return;
  } else {
    if (ctx.waaagh && !ctx.stompa && phase !== 'End of turn' && entry !== 'action' &&
        (!opponent || phase === 'Shooting' || phase === 'Fight')) {
      turn.riled = yield* ask(phase, 'Is this unit riled up?');
    }
    if (phase !== 'Shooting' && !(opponent && phase === 'Movement' && ctx.has('Titanic')) || entry === 'action') {
      turn.shocked = yield* ask(phase, 'Is this unit Battle-shocked?');
    }
  }
  if (opponent) {
    let enemyCharged = false;
    if (!shortcut || phase === 'Movement') {
      yield* reminders(ctx, 'Movement', true);
      if (ctx.has('Titanic')) yield* check('Enemy Movement', 'Watch for enemy moves', 'Titanic units cannot use Fire Overwatch. Check the opponent’s final positions and objective control.');
      else if (!turn.shocked && ctx.rows.some(row => row.type === 'Ranged')) yield* check('Enemy Movement', 'Check Fire Overwatch',
        'At the end of their Movement phase an eligible unengaged unit may spend 1 CP. Pick one visible legal target within 24″. Snap shots only hit on natural 6s, with no critical hits or re-rolls.');
      if (shortcut) return;
    }
    if (!shortcut || phase === 'Shooting') {
      yield* reminders(ctx, 'Shooting', true);
      if (yield* ask('Enemy Shooting', 'Did the enemy wound this unit?', `Your model has T${ctx.model?.t ?? '—'}. Stop before saving throws.`)) {
        yield* defend(ctx, turn);
        if (turn.move === 'destroyed') return;
        updateWounds(ctx, turn);
      }
      if (shortcut) return;
    }
    if (!shortcut || phase === 'Charge') {
      yield* reminders(ctx, 'Charge', true);
      turn.engaged = yield* ask('Enemy Charge', 'Engaged after their charges?', 'Check 2″ horizontally and 5″ vertically.');
      enemyCharged = yield* heroicIntervention(ctx, turn);
      if (shortcut) return;
    }
    if (!shortcut || phase === 'Fight') {
      if (shortcut) {
        turn.engaged = yield* ask('Enemy Fight', 'Engaged after their charges?', 'Check 2″ horizontally and 5″ vertically.');
        enemyCharged = yield* ask('Enemy Fight', 'Did this unit make a charge move this turn?', 'A charge move makes it eligible to fight even if no enemy remains engaged.');
      }
      yield* fight(ctx, turn, enemyCharged, true);
      if (shortcut) return;
    }
  } else {
    if (!shortcut || phase === 'Movement') {
      yield* reminders(ctx, 'Movement');
      yield* movement(ctx, turn);
      if (turn.move === 'destroyed') return yield* destroyed(ctx);
      if (turn.move === 'absent' || turn.move === 'embarked') return;
      if (turn.movementDamage && turn.wounds !== undefined) {
        turn.wounds -= turn.movementDamage;
        updateWounds(ctx, turn);
      }
      if (shortcut) return;
      yield* check('Movement', 'Finish moving the army', 'Pause here while the rest of your army moves. Check control and resolve any end-of-phase effects.');
    } else if (phase !== 'End of turn') {
      turn.engaged = yield* ask(phase, 'Is this unit engaged?', prose`Check ${term('engagement-range', 'Engagement Range')} now, after movement.`);
      if (ctx.has('Aircraft')) turn.move = 'arrival';
      else if (!turn.engaged && phase !== 'Fight') {
        const move = yield* choose(phase, 'How did this unit move?', ['Normal Move', 'Remained Stationary', 'Advanced', 'Fell Back', 'Arrived from reserves']);
        turn.move = move === 'Advanced' ? 'advance' : move === 'Fell Back' ? 'fall-back' : move === 'Remained Stationary' ? 'stationary' : move === 'Arrived from reserves' ? 'arrival' : 'normal';
        if (turn.move === 'arrival' && (ctx.has('Monster') || ctx.has('Vehicle') || ctx.has('Frame'))) {
          turn.noShoot = turn.noCharge = yield* ask(phase, 'Used the oversized ingress exception?',
            'Touching the edge because this model could not fit in the 6″ strip prevents shooting and charging this turn.');
        }
      }
    }
    if (!shortcut || phase === 'Shooting') {
      if (!shortcut) yield* action(ctx, turn);
      else if (entry !== 'action' && !ctx.has('Titanic') && !turn.noShoot && !['advance', 'fall-back'].includes(turn.move) &&
        (!turn.engaged || ctx.ability('Never Too Busy to Fight')) && !ctx.has('Aircraft')) {
        turn.action = yield* ask(phase, 'Did this unit start an action this turn?', 'Starting a mission action normally prevents shooting.');
      }
      if (entry === 'action') return yield* action(ctx, turn, true);
      if (shortcut && (!ctx.rows.some(row => row.type === 'Ranged') || turn.noShoot || turn.action)) {
        yield* check('Shooting', 'Skip shooting', turn.noShoot ? 'The oversized ingress restricts shooting this turn.' :
          turn.action ? 'The mission action prevents shooting.' : 'This model has no recorded ranged weapons. Check its equipment.');
        return;
      }
      yield* shooting(ctx, turn, entry.startsWith('weapon-') ? entry.slice(7) : undefined);
      if (turn.move === 'destroyed') return yield* destroyed(ctx);
      if (shortcut) return;
      yield* check('Shooting', 'Finish the Shooting phase', 'Complete any other units’ fire and check control before charging.');
      if (turn.engaged && turn.fired) turn.engaged = yield* ask('Charge', 'Still engaged after shooting?', 'Check again after removing casualties.');
    }
    let charged = false;
    if (!shortcut || phase === 'Charge') {
      yield* reminders(ctx, 'Charge');
      if (shortcut && !turn.engaged && !turn.shocked) turn.action = yield* ask(phase, 'Did this unit start an action this turn?');
      charged = yield* charge(ctx, turn);
      if (turn.move === 'destroyed') return yield* destroyed(ctx);
      if (shortcut) return;
    }
    if (!shortcut || phase === 'Fight') {
      if (shortcut && !ctx.has('Aircraft')) charged = yield* ask('Fight', 'Did you make a charge move this turn?');
      yield* fight(ctx, turn, charged, false);
    }
  }
  if (turn.move === 'destroyed') return yield* destroyed(ctx);
  if (!shortcut || phase === 'End of turn') yield* score(ctx, turn, opponent);
}

// Replay from immutable roster data so Back, changed choices and resume all
// follow exactly the same branches as a fresh run.
export function currentStep(ctx: GuideContext, answers: string[], entry?: Entry): Step {
  const flow = play(ctx, entry);
  let next = flow.next();
  for (const value of answers) {
    if (next.done || !validAnswer(next.value, value)) throw new Error('Walkthrough answers no longer match this model');
    next = flow.next(value);
  }
  return next.done ? { phase: ctx.name, title: 'All steps complete', done: true } : next.value;
}
