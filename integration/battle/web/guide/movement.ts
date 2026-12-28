import { prose, term } from '../roster-rules-text';
import { ask, check, choose, number, type Flow, type GuideContext, type Turn } from './steps';

const phase = 'Movement';
const carrier = (ctx: GuideContext) => ctx.stompa || ctx.has('Transport') || !!ctx.sheet.transport?.trim();
const passenger = (ctx: GuideContext) => !!ctx.transport || ctx.has('Infantry') || ctx.has('Beast') || ctx.has('Beasts');

function* ingress(ctx: GuideContext, turn: Turn): Flow {
  turn.move = 'absent';
  if (!(yield* ask(phase, 'Bring this unit in now?', prose`An ingress move from ${term('reserves', 'Strategic Reserves')} normally requires round 2 or later. Check this mission and any special arrival rule.`))) {
    yield* check(phase, 'Stay in reserve', 'Original reserves normally need to arrive by the end of round 3. Repositioned units are exempt from that deadline.');
    return;
  }
  const deep = ctx.ability('Deep Strike') && (yield* ask(phase, 'Use Deep Strike?', 'Every model in this unit must have it, including any attached models.'));
  const oversized = !deep && !ctx.has('Aircraft') && (ctx.has('Frame') || ctx.has('Monster') || ctx.has('Vehicle'))
    && (yield* ask(phase, 'Too large for the 6″ edge strip?', 'Use this exception only if the model itself cannot physically fit wholly within 6″ of a battlefield edge.'));
  if (!(yield* ask(phase, 'Can every model be placed legally?', prose`${deep
    ? 'Deep Strike anywhere, including the enemy deployment zone.'
    : (oversized ? 'Touch a battlefield edge.' : 'Place the unit wholly within 6″ of battlefield edges.') + ' Before round 3, stay out of the enemy deployment zone.'}
    Keep ${term('coherency', 'coherency')} and leave more than 8″ horizontally to all enemy units.`))) {
    yield* check(phase, 'Return to reserve', 'Return the whole unit. You may try again later in this step or leave it in reserve.');
    return;
  }
  turn.move = 'arrival';
  turn.noCharge = !!oversized || ctx.has('Aircraft');
  turn.noShoot = !!oversized;
  yield* check(phase, 'Place the unit', oversized
    ? 'The large-model exception bars ranged attacks and charge moves this turn.'
    : 'The ingress uses this unit’s move. No further move until the Charge phase unless another rule allows it.',
    'Place all models in the legal position.');
  if (carrier(ctx)) yield* unload(ctx, 'ingress');
}

// 18.04 requires the first applicable mode. The same sequence serves the
// transport player and an individual passenger opening its own walkthrough.
type Timing = 'early' | 'stationary' | 'normal' | 'ingress';
function* disembark(ctx: GuideContext, timing: Timing, rider?: Turn): Flow<'rapid' | 'tactical' | 'combat' | 'failed'> {
  const idol = rider ? ctx.transport === 'Stompa' : ctx.stompa;
  if (idol) {
    if (rider) rider.riled = true;
    yield* check(phase, 'Idol of Belligerence', prose`On selection to ${term('disembark', 'disembark')}, this passenger unit becomes ${term('riled-up', 'riled up')} until the start of your next turn.`,
      'Mark that unit now.');
  }
  const rapid = timing === 'normal' || timing === 'ingress';
  const fits = yield* ask(phase, 'Can the whole unit fit within 3″?',
    prose`Place models wholly within 3″ of the transport, ${term('unengaged', 'unengaged')} and in ${term('coherency', 'coherency')}. ${timing === 'ingress'
      ? 'Apply the transport’s ingress placement rules too.'
      : 'A physically oversized base can instead be within 1″ of the transport, still unengaged.'}`);
  if (rapid || fits) {
    if (!fits) {
      yield* check(phase, 'Keep the unit aboard', 'Rapid Disembark is mandatory here. Return the whole unit to the transport if it cannot fit.');
      return 'failed';
    }
    yield* check(phase, rapid ? 'Rapid Disembark' : 'Tactical Disembark',
      rapid ? 'Place the unit now. It cannot charge this turn, even if riled up.'
        : 'Place the unit now, then immediately make a Normal Move or Advance with it. It cannot embark again this turn.');
    return rapid ? 'rapid' : 'tactical';
  }

  if (rider) {
    if (!(yield* surviveHazards(ctx, rider))) return 'failed';
  } else {
    yield* check(phase, 'Combat Disembark hazards', prose`Roll one ${term('hazard-roll', 'hazard die')} per passenger model before placing it. Each 1–2 deals one mortal wound to the unit, or three if all models are Monsters or Vehicles.`);
  }
  const placed = yield* ask(phase, 'Can the survivors make a Combat Disembark?', 'Place them wholly within 6″ in coherency. They may engage only enemies already engaged with the transport.');
  if (!placed) {
    yield* check(phase, 'Return the survivors', 'Leave the unit embarked if it cannot be placed legally.');
    return 'failed';
  }
  yield* check(phase, 'Finish Combat Disembark', 'Place those models. They cannot charge this turn.',
    prose`Mark the passenger unit ${term('battle-shock', 'Battle-shocked')}.`);
  return 'combat';
}

function* unload(ctx: GuideContext, timing: Timing): Flow<boolean> {
  const prompt = timing === 'early' ? 'Before the transport moves, who is getting out?'
    : timing === 'stationary' ? 'Disembark from the stationary transport?' : 'Disembark after moving?';
  const options = timing === 'early' ? ['No passengers', 'Stay aboard for now', 'Disembark now'] : ['Stay aboard', 'Disembark now'];
  const answer = yield* choose(phase, prompt, options,
    (ctx.passengers.length ? `Roster passengers include ${ctx.passengers.join(', ')}. ` : '') +
    (timing === 'early' ? 'Get out now to move and potentially charge. Advancing or Falling Back locks passengers in.'
      : timing === 'stationary' ? 'Passengers can still make a Tactical Disembark if they fit.'
      : 'Only Rapid Disembark is normally available. It prevents charging.') +
    ' Skip units that embarked this phase.');
  if (answer !== 'Disembark now') return answer === 'Stay aboard for now';
  do {
    yield* disembark(ctx, timing);
  } while (yield* ask(phase, 'Another unit getting out now?'));
  return timing === 'early' && (yield* ask(phase, 'Are other passengers staying aboard for now?'));
}

// Damage is guidance only. Never write through to the battle or mutate a
// context reused when the player backs up and changes their answer.
function* surviveDamage(ctx: GuideContext, turn: Turn, title: string, instruction: string, max: number): Flow<boolean> {
  const loss = yield* number(phase, title, 0, max, `${instruction} Enter wounds lost by ${ctx.name} after any prevention.`);
  if (!loss) return true;
  turn.movementDamage = (turn.movementDamage ?? 0) + loss;
  const before = turn.wounds ?? ctx.wounds;
  const left = before === undefined ? undefined : Math.max(0, before - turn.movementDamage);
  if (left === 0 || (left === undefined && (yield* ask(phase, 'Was this model destroyed?')))) {
    turn.move = 'destroyed';
    return false;
  }
  yield* check(phase, 'Record the wounds', left === undefined
    ? `Subtract ${loss} wound(s) on the battle tracker.`
    : `${left} wounds remain. Update the tracker separately.${ctx.stompa && left <= 10 ? ' Apply −1 to hit rolls while damaged.' : ''}`);
  return true;
}

function* surviveHazards(ctx: GuideContext, turn: Turn): Flow<boolean> {
  const one = ctx.alive === 1 && !ctx.attached;
  const heavy = one && (ctx.has('Vehicle') || ctx.has('Monster'));
  const effect = heavy ? 'Each 1–2 deals 3 mortal wounds.' : 'Each 1–2 deals 1 mortal wound, or 3 if every model is a Monster or Vehicle.';
  if (one) {
    const roll = yield* number(phase, 'Roll one hazard die', 1, 6, `Roll a D6 before moving. ${effect}`);
    if (roll > 2) return true;
  }
  return yield* surviveDamage(ctx, turn, 'Resolve hazard wounds',
    one ? effect : `Roll one D6 per model together. ${effect} Allocate mortal wounds to the unit one at a time.`,
    one ? (heavy ? 3 : 1) : Math.max(ctx.wounds ?? 0, 3 * (ctx.alive || 100)));
}

function* travel(ctx: GuideContext, turn: Turn, tactical: boolean): Flow {
  if (/^[-–—]$/.test(ctx.model?.m?.trim() ?? '')) {
    turn.move = 'stationary';
    turn.noCharge = true;
    yield* check(phase, 'Leave this model in place', 'A dash for Move allows setup, but this model cannot otherwise move.');
    return;
  }
  const options = turn.engaged ? ['Remain Stationary', 'Fall Back'] :
    tactical ? ['Normal Move', 'Advance'] : ['Remain Stationary', 'Normal Move', 'Advance'];
  const move = yield* choose(phase, 'Choose the move', options, turn.engaged
    ? 'Stay engaged or move clear. Falling Back normally prevents shooting, charging and actions.'
    : turn.riled
      ? prose`While ${term('riled-up', 'riled up')}, you can Advance, shoot and still charge if otherwise eligible. Advancing prevents starting an action.`
      : 'Advancing adds a D6 of movement. It normally limits shooting to Assault weapons and bars charging and starting actions.');
  if (move === 'Remain Stationary') {
    turn.move = 'stationary';
    yield* check(phase, 'Remain Stationary', 'Leave the unit in place without rotating it. Start- and end-of-move effects do not trigger.');
    return;
  }
  turn.move = move === 'Advance' ? 'advance' : move === 'Fall Back' ? 'fall-back' : 'normal';
  const fly = ctx.has('Fly') && (yield* ask(phase, 'Take to the skies?',
    'Declare before rolling. Flying models ignore vertical distance and can cross models and terrain.' +
    (ctx.ability('Hover') ? ' Hover removes the distance cost.' : ' Subtract 2″ from the maximum distance.')));
  let bonus = fly && !ctx.ability('Hover') ? -2 : 0;
  let desperate = false;
  if (turn.move === 'advance') {
    let roll = yield* number(phase, 'Roll to Advance', 1, 6, 'Roll one D6 for the unit.');
    if (ctx.waaagh && (yield* ask(phase, `Re-roll the ${roll} with Waaagh!?`, 'You may re-roll the Advance die once. You must keep the second result.'))) {
      roll = yield* number(phase, 'Re-roll the Advance die', 1, 6, 'Enter the new D6 result.');
    }
    bonus += roll;
  }
  if (turn.move === 'fall-back') {
    turn.noCharge = true;
    desperate = turn.shocked || (yield* choose(phase, 'Choose a Fall Back mode', ['Ordered Retreat', 'Desperate Escape'],
      prose`${term('ordered-retreat', 'Ordered Retreat')} avoids a hazard roll. ${term('desperate-escape', 'Desperate Escape')} lets you cross enemies but risks wounds and Battle-shock.`)) === 'Desperate Escape';
    if (turn.shocked) yield* check(phase, 'Desperate Escape is required', 'This unit is Battle-shocked. Resolve hazards before moving.');
    if (desperate && !(yield* surviveHazards(ctx, turn))) return;
  }

  const walker = ctx.ability('Super-heavy Walker') || ctx.stompa;
  const mobile = walker && (yield* ask(phase, 'Use Mobile for this move?',
    'Super-heavy Walker already lets you cross sections up to 4″ high. Mobile lets you pass horizontally through taller dense terrain. On a 1 after moving, suffer D3 mortal wounds (December update).'));
  const raw = ctx.model?.m?.trim().replace(/["″]/g, '');
  const distance = raw && /^\d+$/.test(raw) ? `${Math.max(0, Number(raw) + bonus)}″`
    : [raw || 'your printed Move', bonus > 0 ? `+ ${bonus}″` : bonus < 0 ? `− ${-bonus}″` : ''].join(' ').trim();
  const crossing = fly || desperate ? 'You may cross enemy models.' :
    walker ? 'Super-heavy Walker can cross enemies except Titanic models.' :
    turn.move !== 'fall-back' && (ctx.has('Monster') || ctx.has('Vehicle')) ? 'You may cross enemies except Monsters and Vehicles.' :
    'Plan a path around enemy models.';
  const terrain = fly ? 'Ignore vertical distance. Land in a stable position with no base overhang.' :
    ctx.has('Infantry') || ctx.has('Beasts') || ctx.has('Swarm') ? 'Cross dense terrain freely. Count distance climbed and descended.' :
    mobile || ctx.has('Mobile') ? 'Cross dense terrain horizontally.' + (ctx.has('Monster') || ctx.has('Fly') ? ' Land securely without overhang.' : ' Finish on ground level.') :
    `Count climbs and descents over dense sections taller than ${walker ? 4 : 2}″.${ctx.has('Monster') || ctx.has('Fly') ? '' : ' Finish on ground level.'}`;
  yield* check(phase, `Move ${ctx.name} up to ${distance}`,
    `${crossing} ${ctx.has('Frame') ? 'Measure from the frame. Rotate an unbased model about its central axis.' : 'Measure each straight segment from the same point on the base.'} Rotations are free.`,
    prose`Finish outside ${term('engagement-range', 'Engagement Range')} of all enemies.`,
    terrain,
    'Stay on the board, clear of other models and walls.',
    ...(ctx.alive > 1 || ctx.attached ? [prose`End in ${term('coherency', 'coherency')}.`] : []));
  turn.engaged = false;
  if (desperate && !turn.shocked) {
    turn.shocked = !(yield* ask(phase, 'Did the Battle-shock roll pass?',
      `Roll 2D6 and meet or beat a Leadership value in this unit.${ctx.model?.ld ? ` This model has Ld ${ctx.model.ld}.` : ''}`));
  }
  if (mobile && (yield* number(phase, 'Check Mobile after moving', 1, 6, 'Roll one D6 now. On a 1, the unit suffers D3 mortal wounds.')) === 1) {
    if (!(yield* surviveDamage(ctx, turn, 'Resolve Mobile damage', 'Roll D3 (halve a D6, rounding up).', 3))) return;
  }
  if (!tactical && passenger(ctx) && (yield* ask(phase, 'Embark in a transport?', 'You cannot embark if you were set up this turn.'))) {
    yield* check(phase, 'Board the transport', 'Remove the unit from the battlefield once all conditions are met.',
      'Each model is within 3″ of the transport.',
      'The datasheet allows these models and there is space for all of them.');
    turn.move = 'embarked';
  }
}

export function* movement(ctx: GuideContext, turn: Turn): Flow {
  if (ctx.destroyed || turn.move === 'destroyed') return;
  if (ctx.stompa) turn.riled = true;
  const aircraft = ctx.has('Aircraft');
  const position = aircraft ? 'Strategic Reserves' : yield* choose(phase, 'Where is this unit?',
    ['Unengaged', 'Engaged', ...(ctx.has('Fortification') ? [] : ['Strategic Reserves']), ...(passenger(ctx) ? ['Embarked'] : [])],
    prose`An enemy within 2″ horizontally and 5″ vertically puts the unit in ${term('engagement-range', 'Engagement Range')}.${ctx.transport ? ` The roster lists transport ${ctx.transport}.` : ''}`);
  turn.engaged = position === 'Engaged';
  if (position === 'Strategic Reserves') return yield* ingress(ctx, turn);
  const tactical = position === 'Embarked';
  if (tactical) {
    turn.move = 'embarked';
    const timing = yield* choose(phase, 'Disembark this unit?', ['Stay aboard', 'Before moving or stationary', 'After a Normal Move', 'After ingress'],
      'The transport must be on the battlefield. Stay aboard if you embarked this phase or the transport Advanced or Fell Back.');
    if (timing === 'Stay aboard') return;
    const mode = yield* disembark(ctx, timing === 'After ingress' ? 'ingress' : timing === 'After a Normal Move' ? 'normal' : 'early', turn);
    if (mode === 'failed') return;
    if (mode !== 'tactical') {
      turn.noCharge = true;
      turn.move = 'normal';
      if (mode === 'combat') {
        turn.shocked = true;
        turn.engaged = yield* ask(phase, 'Did the unit end engaged?');
      }
      return;
    }
  }
  const aboard = carrier(ctx) && (yield* unload(ctx, 'early'));
  yield* travel(ctx, turn, tactical);
  if (aboard && turn.move === 'normal') yield* unload(ctx, 'normal');
  if (aboard && turn.move === 'stationary') yield* unload(ctx, 'stationary');
}
