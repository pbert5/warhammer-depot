import { guideDamageThreshold } from '../damaged';
import { prose, term, type RuleContent } from '../roster-rules-text';
import { ask, check, choose, number, type Flow, type GuideContext, type Turn } from './steps';
import { reminders } from './abilities';

const phase = 'Defense';
const loss = 'Destroyed';

function threshold(raw?: string) {
  const match = raw?.trim().match(/^([2-7])\+{0,2}\s*\*?$/);
  return match ? Number(match[1]) : undefined;
}

function ability(ctx: GuideContext, name: string) {
  return ctx.abilities.find(entry => entry.name.toLowerCase() === name.toLowerCase());
}

// One roll can meet either threshold. AP affects armour only. In 11th edition
// cover was accounted for at the attacker's BS step (Core Rules 13.08).
function* saves(ctx: GuideContext, turn: Turn, group: boolean): Flow<boolean> {
  if (group) {
    yield* check(phase, 'Set the allocation order',
      'Make a separate group for each Character. Group other models by matching Wounds, armour and invulnerable saves.',
      'Put non-Characters first, starting with an injured group if possible.',
      'Then order Characters, injured ones first. Apply any Precision selection.');
  }
  const armour = threshold(ctx.model?.sv);
  let inv = threshold(ctx.model?.invSv);
  if (ctx.model?.invSvDescr || ctx.model?.invSv?.includes('*')) {
    const selected = yield* choose(phase, 'Which invulnerable save applies?',
      ['None', '2+', '3+', '4+', '5+', '6+'],
      ctx.model?.invSvDescr?.trim() || 'Check the condition on the model’s datasheet for this attack.');
    inv = threshold(selected);
  }
  if (turn.riled && ctx.waaagh) inv = Math.min(5, inv ?? 5);

  let target = '';
  let unsaveable = false;
  let explanation: RuleContent;
  if (armour === undefined && !/^[-–—]$/.test(ctx.model?.sv?.trim() ?? '')) {
    explanation = prose`Check the missing armour value on the ${term('datasheet', 'datasheet')}. Apply
      ${term('armour-penetration', 'AP')} to the armour roll. The same die can also pass an applicable
      ${term('invulnerable-save', 'invulnerable save')}. An unmodified 1 fails.`;
  } else {
    const ap = armour && armour < (inv ?? 7)
      ? yield* number(phase, 'Enter the incoming AP', 0, 10,
        prose`Leave off the minus sign. For ${term('armour-penetration', 'AP −2')}, enter 2.
          ${term('benefit-of-cover', 'Cover')} affects the attacker’s Ballistic Skill, so it adds nothing here.`)
      : 0;
    const needed = Math.min((armour ?? 7) + ap, inv ?? 7);
    unsaveable = needed > 6;
    target = needed <= 6 ? ` · ${needed}+ saves` : ' · no successful result';
    if (inv && (!armour || inv <= armour + ap)) {
      explanation = prose`The ${term('invulnerable-save', `${inv}+ invulnerable save`)} ignores AP.
        Check the same die against both applicable saves. An unmodified 1 fails.`;
    } else if (needed > 6) {
      explanation = group
        ? 'Still roll. Later results may reach another group with a better save.'
        : 'The attack defeats this model’s available saves. Roll the dice as usual, then apply damage.';
    } else {
      explanation = prose`Your ${term('armour-save', `${armour}+ armour save`)} against
        ${term('armour-penetration', ap ? `AP −${ap}` : 'AP 0')} needs a ${String(needed)} or higher.
        An unmodified 1 fails.`;
    }
  }

  yield* check(phase, `Roll saving throws${target}`, explanation,
    prose`Roll one ${term('dice', 'D6')} per wound from identical attacks. Sort lowest first.`);
  if (group) {
    const selected = yield* ask(phase, `Is ${ctx.name} taking the next result?`,
      'Take the lowest remaining die. Use the first surviving group and select an injured model there if possible.');
    if (!selected) {
      yield* check(phase, 'Resolve the current model first',
        'Use that model’s saves and wounds. Keep the remaining dice in order and switch models when required.');
      return false;
    }
  }
  if (unsaveable) return true;
  return yield* ask(phase, group ? 'Did this save fail?' : 'Did any saves fail?',
    group ? 'Check the current die. If it passes, higher results against the same save also pass.'
      : 'Keep only failed results for damage.');
}

/** Resolve one attack pool for the selected model. The roster remains read-only. */
export function* defend(ctx: GuideContext, turn: Turn): Flow {
  yield* reminders(ctx, 'Defense', turn.opponent);
  const group = ctx.alive > 1 || Boolean(ctx.attached);
  const kind = yield* choose(phase, 'Identify the damage', ['Normal wound', 'Mortal wound(s)'],
    'Handle normal damage first. Then resolve any mortal wounds.');
  const mortals = kind === 'Mortal wound(s)';
  if (mortals) {
    if (group && !(yield* ask(phase, `Is ${ctx.name} next to lose a wound?`,
      'Choose a non-Character first, then a Character. In either group choose a wounded model first if possible.'))) {
      yield* check(phase, 'Switch to the affected model',
        'Allocate mortal wounds one by one. Continue with this model only when it is next in order.');
      return;
    }
    yield* check(phase, 'Skip the saving throw',
      prose`Each ${term('mortal-wound', 'mortal wound')} costs one wound. Apply them one at a time.
        Ordinary mortal wounds can carry over. Each Devastating Wounds critical can harm only one model.`);
  } else if (!(yield* saves(ctx, turn, group))) return;

  const fnp = ability(ctx, 'Feel No Pain');
  if (fnp) {
    const value = threshold(fnp.parameter);
    yield* check(phase, 'Roll Feel No Pain',
      `Resolve damage modifiers first. Roll one D6 per wound this model would lose. Each ${value ? `${value}+` : 'success at the printed threshold'} prevents one lost wound.`);
  }
  const before = turn.wounds ?? ctx.wounds ?? (yield* number(phase, 'How many wounds does this model have left?', 1, 500,
    'Use the current wound tracker. The selected profile has no reliable remaining wound count.'));
  const damage = yield* number(phase, 'How many wounds get through?', 0, before,
    mortals || fnp
      ? `Count only the wounds this model actually loses, up to ${before}.${mortals ? ' Keep any remaining mortal wounds separate.' : ''}`
      : prose`Use the weapon’s ${term('damage', 'Damage')} ${group ? 'for this failed save' : 'for each failed save, rolling variable damage separately'}.
        Apply reductions and ignore excess once this model loses its last wound. Enter at most ${String(before)}.`);
  if (!damage) return;
  const remaining = before - damage;
  turn.wounds = remaining;
  if (!remaining) {
    turn.move = 'destroyed';
    yield* destroyed(ctx, turn.opponent);
    return;
  }
  const damagedAt = guideDamageThreshold(ctx);
  const checks: RuleContent[] = [`Mark ${before} − ${damage} = ${remaining} wounds on your tracker.`];
  if (damagedAt && remaining <= damagedAt) {
    checks.push(prose`Damaged ${String(damagedAt)} now applies. Subtract 1 from this model’s ${term('hit-roll', 'hit rolls')} while at or below this threshold.`);
  }
  if (ctx.starting === 1 && !ctx.attached && remaining * 2 <= Number(ctx.model?.w)) {
    checks.push(prose`At or below ${term('half-strength', 'half strength')}. Test for ${term('battle-shock', 'Battle-shock')} in your Command phase if still at this level.`);
  }
  yield* check(phase, `${ctx.name} · ${remaining} ${remaining === 1 ? 'wound' : 'wounds'} left`,
    group ? 'Use the next die in order. Keep allocating to the injured model while it survives.'
      : 'The walkthrough leaves roster wounds unchanged. Record the new value after closing.', ...checks);
}

function* evacuate(ctx: GuideContext): Flow<boolean> {
  const aboard = yield* ask(loss, 'Are any units embarked?', ctx.passengers.length
    ? `The roster lists ${ctx.passengers.join(', ')}. Confirm who is still aboard before removing the Transport.`
    : 'Leave the Transport in place and check who is still aboard.');
  if (!aboard) return false;
  yield* check(loss, 'Emergency disembark · hazards',
    prose`For each passenger unit, roll one ${term('hazard-roll', 'hazard die (D6)')} per model. Roll them together.
      Each 1–2 inflicts one ${term('mortal-wound', 'mortal wound')} on the unit${ctx.stompa ? '.' : ', or three if every passenger in that unit is a Monster or Vehicle.'}`,
    'Resolve passenger casualties before setting up survivors.');
  yield* check(loss, 'Place the survivors',
    prose`Keep ${term('coherency', 'coherency')}. Place each model wholly within 6″ of the Transport and within 3″ if possible.`,
    prose`Stay ${term('unengaged', 'unengaged')} where possible. Only if necessary, place a model engaged using the same distances.`,
    'Destroy models you cannot place.');
  yield* check(loss, 'Mark the passengers',
    prose`Each evacuated unit is ${term('battle-shock', 'Battle-shocked')} and cannot declare a charge this turn.`,
    'Finish these steps for every embarked unit before continuing.');
  return true;
}

export function* destroyed(ctx: GuideContext, opponent = false): Flow {
  yield* reminders(ctx, 'Destroyed', opponent);
  const evacuated = (ctx.has('Transport') || ctx.sheet.transport?.trim()) && (yield* evacuate(ctx));
  const demise = ability(ctx, 'Deadly Demise');
  if (demise && (!demise.parameter?.includes('only') ||
    (yield* ask(loss, 'Does Deadly Demise apply to this model?', demise.parameter)))) {
    const roll = yield* number(loss, 'Roll Deadly Demise', 1, 6,
      'Roll one D6 before removing the model. Only a 6 triggers an explosion.');
    if (roll === 6) {
      const amount = demise.parameter?.split('(')[0].trim() || 'the printed Deadly Demise value';
      yield* check(loss, 'Resolve the explosion',
        prose`Check every friendly and enemy unit within 6″${evacuated ? ', including any survivors just placed.' : '.'}
          ${/D[36]/i.test(amount) ? `Roll ${amount} separately for each unit.` : `Each suffers ${amount} mortal wounds.`}`,
        prose`Apply ${term('mortal-wound', 'mortal wounds')} one at a time to each affected unit.`);
    }
  }
  yield* check(loss, 'Remove the model',
    `Resolve any other destruction triggers, then remove ${ctx.name}. Recheck objective control.`,
    'Record the casualty on your tracker. The guide does not change the roster.');
}
